// Cierre mecánico de un plan (solo lectura): casillas pendientes, evidencia de los pasos `[x]`,
// criterios A# con corrida y coherencia del status con el resultado del builder.
// Puro: recibe textos y no lee ni escribe archivos. Reglas en changes/kit-scope-close/tramo-3.md.
// El conteo de casillas es el del contador canónico de core/skills/execute-plan/SKILL.md (awk '/^- \[ \]/').

import { crearInforme } from "./informe.mjs";
import { analizarCobertura } from "./cobertura.mjs";

const RE_PENDIENTE = /^- \[ \]/;
const RE_HECHA = /^- \[x\]/i;
const RE_EVIDENCIA = /^## (Evidence|Evidencia)\s*$/;
const RE_NOTAS = /^## (Notes|Notas)\s*$/;
const RE_CRITERIO = /^- (A\d+):|^\|\s*(A\d+)\s*\|/;
// Línea de comando de evidencia: `$ cmd` o `etiqueta: $ cmd` (p. ej. `solo-lee: $ node ...`).
const RE_CMD = /^(?:[^$`]{1,60}:\s+)?\$ /;
const ESTADOS_EJECUCION = ["in progress", "done", "partial"];
const ESTADOS_INICIALES = ["draft", "approved"];
const RESULTADOS = ["DONE", "PAUSED"];

// Campos simples de la cabecera YAML (`clave: valor`).
export function frontmatter(texto) {
  const m = texto.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const campos = {};
  for (const linea of m[1].split("\n")) {
    const k = linea.match(/^([a-z_]+):\s*(.*)$/);
    if (k) campos[k[1]] = k[2].trim();
  }
  return campos;
}

// Líneas de las secciones `## ` cuyo encabezado cumple `re`; una sección termina en el siguiente `## `.
function seccion(lineas, re) {
  const out = [];
  let dentro = false;
  for (const l of lineas) {
    if (/^## /.test(l)) {
      dentro = re.test(l);
      continue;
    }
    if (dentro) out.push(l);
  }
  return out;
}

// Líneas que no pertenecen a ninguna de las secciones `res` (encabezados incluidos fuera).
function fueraDe(lineas, res) {
  const out = [];
  let dentro = false;
  for (const l of lineas) {
    if (/^## /.test(l)) dentro = res.some(re => re.test(l));
    if (!dentro) out.push(l);
  }
  return out;
}

// Bloques de evidencia: cada `$ <cmd>` abre un bloque que llega hasta el siguiente `$` o hasta una línea
// en blanco después de su `exit N`. `cabecera` es la última línea con texto antes del `$` (p. ej. «Paso 3 (A2):»).
function bloquesDeEvidencia(lineas) {
  const bloques = [];
  let cabecera = "";
  let actual = null;
  for (const l of lineas) {
    if (RE_CMD.test(l)) {
      // `etiqueta`: cabecera y prefijo `etiqueta: ` de la línea de comando (A9: una etiqueta ajena no cubre el criterio).
      actual = { cmd: l.replace(RE_CMD, "").trim(), texto: `${cabecera}\n${l}`, etiqueta: `${cabecera}\n${l.slice(0, l.indexOf("$"))}`, exit: null };
      bloques.push(actual);
      cabecera = "";
      continue;
    }
    if (actual) {
      if (l.trim() === "" && actual.exit !== null) {
        actual = null;
        continue;
      }
      const e = l.match(/^exit (\d+)/);
      if (e && actual.exit === null) actual.exit = Number(e[1]);
      actual.texto += `\n${l}`;
      continue;
    }
    if (l.trim()) cabecera = l;
  }
  return bloques;
}

// Pasos de checkbox raíz (`- [ ]` o `- [x]`) con su comando de `Check:` (primer span entre acentos graves tras «Check:»).
function pasosDe(lineas) {
  const pasos = [];
  lineas.forEach((linea, i) => {
    const pend = RE_PENDIENTE.test(linea);
    const hecha = RE_HECHA.test(linea);
    if (!pend && !hecha) return;
    let bloque = linea;
    for (let j = i + 1; j < lineas.length && /^\s{2,}\S/.test(lineas[j]); j++) bloque += ` ${lineas[j].trim()}`;
    const tras = bloque.split(/Check:/)[1];
    const m = tras?.match(/`([^`]+)`/);
    pasos.push({ texto: linea, hecha, pendiente: pend, comando: m ? m[1].trim().replace(/^\$\s*/, "") : null });
  });
  return pasos;
}

// A# que cubre un bloque de evidencia: los literales (`A3`) y los rangos (`A1–A5` o `A1-A5`, ambos extremos incluidos).
function idsCubiertos(texto) {
  const ids = new Set();
  for (const m of texto.matchAll(/\bA(\d+)\b/g)) ids.add(`A${m[1]}`);
  for (const m of texto.matchAll(/\bA(\d+)\s*[–-]\s*A(\d+)\b/g)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a <= b && b - a <= 50) for (let i = a; i <= b; i++) ids.add(`A${i}`);
  }
  return ids;
}

// Tramos: con `segment:` se usan los N ≤ segment; sin `segment:`, todos.
export function lineasDeSegmento(lineas, segmento) {
  if (segmento === undefined) return lineas;
  const inicio = lineas.findIndex(l => new RegExp(`^### Segment ${segmento}(?:\\s|—|-)`).test(l));
  if (inicio < 0) return lineas;
  let fin = lineas.findIndex((l, i) => i > inicio && (/^### Segment \d+/.test(l) || /^## \S/.test(l)));
  if (fin < 0) fin = lineas.length;
  return lineas.slice(inicio, fin);
}

// Líneas del plan de los tramos 1..n: las que no están en un bloque «### Segment» (Acceptance global, Coverage…)
// y las de los bloques con N ≤ n; los bloques de tramos posteriores se omiten.
function lineasHasta(lineas, n) {
  const out = [];
  let omitir = false;
  for (const l of lineas) {
    const m = l.match(/^### Segment (\d+)/);
    if (m) omitir = Number(m[1]) > n;
    else if (/^## \S/.test(l)) omitir = false;
    if (!omitir) out.push(l);
  }
  return out;
}

// «segment 4», «segments 2, 3 y 4», «tramos 2 e 3»: la celda entera es una lista de tramos, sin más texto.
const RE_LISTA_TRAMOS = /^(?:segments?|tramos?)\s*\d+(?:\s*(?:,|\by\b|\be\b|\band\b)\s*(?:(?:segments?|tramos?)\s*)?\d+)*$/i;

// Falla cerrado: un ítem pending solo se aparta si todas sus filas pending son claramente de tramos futuros.
function pendientesCoverageActivos(textoPlan, segmento, idsActivos) {
  const { pendientes } = analizarCobertura(textoPlan);
  if (segmento === undefined) return pendientes;
  const filas = seccion(textoPlan.replace(/\r\n/g, "\n").split("\n"), /^## Coverage\s*$/i)
    .map(l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()))
    .filter(([, , status]) => status === "pending");
  const esFutura = ([, scope = "", , donde = ""]) => {
    const referenciasActivas = [...idsCubiertos(`${scope} ${donde}`)].some(id => idsActivos.has(id));
    if (donde === "future-unassigned") return !referenciasActivas;
    return RE_LISTA_TRAMOS.test(donde)
      && donde.match(/\d+/g).every(n => Number(n) > segmento)
      && !referenciasActivas;
  };
  return pendientes.filter(item => {
    const propias = filas.filter(([n]) => Number(n) === item);
    return propias.length === 0 || !propias.every(esFutura);
  });
}

// A# definidos en las fuentes, fuera de Evidence y Notes.
export function idsDeCriterios(fuentes) {
  return [...new Set(
    fuentes
      .flatMap(f => fueraDe(f.lineas, [RE_EVIDENCIA, RE_NOTAS]))
      .map(l => l.match(RE_CRITERIO))
      .filter(Boolean)
      .map(m => m[1] ?? m[2]),
  )];
}

// Comandos que cada criterio declara con `check with `<cmd>`` (A9, solo modo ticket). Las líneas de criterio con la
// marca sin comando entre acentos graves van a `sinComando` y fallan cerrado.
export function comandosDeclarados(fuentes) {
  const comandos = new Map();
  const sinComando = new Set();
  for (const f of fuentes) {
    const lineas = fueraDe(f.lineas, [RE_EVIDENCIA, RE_NOTAS]);
    lineas.forEach((linea, i) => {
      const m = linea.match(RE_CRITERIO);
      if (!m) return;
      const id = m[1] ?? m[2];
      let bloque = linea;
      for (let j = i + 1; j < lineas.length && /^\s{2,}\S/.test(lineas[j]); j++) bloque += ` ${lineas[j].trim()}`;
      const marcas = bloque.match(/check with/gi)?.length ?? 0;
      const cmds = [...bloque.matchAll(/check with `([^`]+)`/gi)].map(x => x[1].trim());
      if (marcas !== cmds.length || cmds.some(c => c === "")) sinComando.add(id);
      if (cmds.length === 0) return;
      if (!comandos.has(id)) comandos.set(id, new Set());
      for (const c of cmds) comandos.get(id).add(c);
    });
  }
  return { comandos, sinComando };
}

// Líneas del plan que no pertenecen a ningún bloque «### Segment N» (Acceptance global).
export function fueraDeSegmentos(lineas) {
  let dentro = false;
  return lineas.filter(l => {
    if (/^### Segment \d+/.test(l)) dentro = true;
    else if (/^## \S/.test(l)) dentro = false;
    return !dentro;
  });
}

function fuentesDe(textoPlan, tramos, segmento) {
  const fuentes = [{ nombre: "plan.md", lineas: textoPlan.split("\n") }];
  for (const t of tramos) {
    if (segmento === undefined || t.n <= segmento) fuentes.push({ nombre: `tramo-${t.n}.md`, lineas: t.texto.split("\n") });
  }
  return fuentes;
}

// Tramos del alcance (N ≤ segment:, o todos) que `estado` (state.json) no da por hechos (D-05).
// Con DONE, el último del alcance es el que ese DONE cierra: no cuenta (D-08; la puerta corre antes de registrar).
function tramosPendientes(estado, textoPlan, segmento, resultado) {
  const total = Math.max(1, (textoPlan.match(/^### Segment \d+/gm) ?? []).length);
  const ultimo = (segmento ?? total) - (resultado === "DONE" ? 1 : 0);
  let n = 0;
  for (let k = 1; k <= ultimo; k++) if (estado.tramos?.[String(k)]?.estado !== "hecho") n++;
  return n;
}

// Revisa el cierre de un plan. `tramos` es [{ n, texto }]; `resultado` es "DONE", "PAUSED" o nada.
// `estado` es el state.json del cambio (o el reconstruido desde runs.jsonl); sin él, cuenta casillas (planes sin runs).
// `modoPuertaTicket` permite validar DONE con status approved, sin cambiar el estado persistido.
// En ese modo, sin `estado` no se cuentan casillas y los tramos anteriores cuentan como no hechos; `evidenciaTicket`
// (texto de tickets/evidencia-<n>.md) es evidencia además de la sección Evidence del plan.
// Devuelve el informe común (tools/check/informe.mjs). Lanza si `resultado` no es válido.
export function revisarCierre(textoPlan, tramos = [], { resultado, estado, modoPuertaTicket = false, modoPuertaTramo = false, tramoActivo, evidenciaTicket = "" } = {}) {
  if (typeof modoPuertaTicket !== "boolean") throw new Error("modoPuertaTicket debe ser booleano");
  if (typeof modoPuertaTramo !== "boolean") throw new Error("modoPuertaTramo debe ser booleano");
  if (modoPuertaTramo && (modoPuertaTicket || !Number.isInteger(tramoActivo) || tramoActivo < 1)) {
    throw new Error("modoPuertaTramo requiere tramoActivo entero ≥ 1 y sin modoPuertaTicket");
  }
  if (resultado !== undefined && !RESULTADOS.includes(resultado)) throw new Error(`resultado no válido: ${resultado}`);
  const fm = frontmatter(textoPlan);
  // Plan con formato v1 (sin `status:`): no hay contrato de estado que comparar; no verificable global.
  if (fm.status === undefined) {
    return crearInforme([{ nivel: "no_verificable", elemento: "status", mensaje: "plan sin `status:` (formato v1): cierre no verificable" }]);
  }
  // Con modoPuertaTramo, el tramo activo es el de la llamada (`--segment N`), no el `segment:` del plan.
  const segmento = modoPuertaTramo ? tramoActivo : (/^\d+$/.test(fm.segment ?? "") ? Number(fm.segment) : undefined);
  const fuentes = fuentesDe(textoPlan, tramos, segmento);
  // Modo tramo: el plan y los tramos se miran hasta el activo (N); lo posterior no bloquea.
  const acotado = modoPuertaTicket || modoPuertaTramo;
  const fuentesDeTrabajo = modoPuertaTicket
    ? [{ ...fuentes[0], lineas: lineasDeSegmento(fuentes[0].lineas, segmento) }, ...fuentes.slice(1)]
    : modoPuertaTramo
      ? [{ ...fuentes[0], lineas: lineasHasta(fuentes[0].lineas, segmento) }, ...fuentes.slice(1)]
      : fuentes;
  let idsExigidos = idsDeCriterios(acotado ? fuentesDeTrabajo : fuentes);
  // Un tramo sin A# propios no queda sin criterios: se exigen los que el plan declara fuera de los tramos.
  if (modoPuertaTicket && idsExigidos.length === 0) {
    idsExigidos = idsDeCriterios([{ ...fuentes[0], lineas: fueraDeSegmentos(fuentes[0].lineas) }]);
  }
  const filas = [];

  // Coverage futuro no bloquea la revisión intermedia; un pending ligado al tramo activo sí.
  const { pendientes: pendientesCobertura } = analizarCobertura(textoPlan);
  const pendientesActivos = acotado
    ? pendientesCoverageActivos(textoPlan, segmento, new Set(idsExigidos))
    : pendientesCobertura;
  if (pendientesActivos.length > 0) {
    filas.push({ nivel: "error", elemento: "cobertura", mensaje: `ítems pending activos en Coverage: ${pendientesActivos.join(", ")}; el plan no cierra` });
  }

  const pendientes = fuentesDeTrabajo.reduce((n, f) => n + f.lineas.filter(l => RE_PENDIENTE.test(l)).length, 0);
  const pasos = fuentesDeTrabajo.flatMap(f => pasosDe(f.lineas));
  const hechas = pasos.filter(p => p.hecha);
  // Modo ticket: sin state.json el estado es «ningún tramo hecho», así que los anteriores al activo bloquean; no hay casillas.
  const estadoUsado = modoPuertaTicket ? (estado ?? { tramos: {} }) : estado;
  if (!estadoUsado && pendientes + hechas.length === 0) {
    filas.push({ nivel: "no_verificable", elemento: "casillas", mensaje: "sin casillas `- [ ]` ni `- [x]` en Steps" });
    return crearInforme(filas);
  }

  if (estadoUsado) {
    const n = tramosPendientes(estadoUsado, textoPlan, segmento, resultado);
    if (n > 0) filas.push({ nivel: "error", elemento: "tramos", mensaje: `${n} tramos pendientes en state.json` });
  }
  // Modo tramo: una casilla sin marcar de los tramos 1..N bloquea aunque state.json dé el tramo por hecho.
  if (pendientes > 0 && (!estadoUsado || modoPuertaTramo)) {
    filas.push({ nivel: "error", elemento: "casillas", mensaje: `${pendientes} casillas pendientes (contador canónico)` });
  }

  const lineasTicket = modoPuertaTicket ? evidenciaTicket.split("\n") : [];
  const hayEvidencia = fuentes.some(f => f.lineas.some(l => RE_EVIDENCIA.test(l))) || lineasTicket.some(l => l.trim() !== "");
  if (!hayEvidencia) {
    filas.push(modoPuertaTicket
      ? { nivel: "error", elemento: "evidencia", mensaje: "sin evidencia: ni sección Evidence ni tickets/evidencia-<n>.md" }
      : { nivel: "no_verificable", elemento: "evidencia", mensaje: "plan sin sección Evidence parseable" });
  } else {
    // Cada fuente (plan, tramo o ticket) se parsea por separado: un bloque abierto no llega a la evidencia de otra.
    const bloques = [
      ...fuentes.flatMap(f => bloquesDeEvidencia(seccion(f.lineas, RE_EVIDENCIA))),
      ...bloquesDeEvidencia(lineasTicket),
    ];

    for (const p of hechas) {
      const etiqueta = `paso: ${p.texto.replace(/^- \[[xX]\]\s*/, "").slice(0, 50)}`;
      if (!p.comando) {
        filas.push({ nivel: "no_verificable", elemento: etiqueta, mensaje: "sin comando entre acentos graves en Check:" });
        continue;
      }
      const coincidencias = bloques.filter(b => b.cmd.includes(p.comando));
      if (coincidencias.length === 0) {
        filas.push({ nivel: "error", elemento: etiqueta, mensaje: `paso marcado sin evidencia: \`${p.comando}\`` });
        continue;
      }
      // Se usa la última corrida que tenga `exit N`; una corrida posterior sin exit (p. ej. `cmd; echo "x exit $?"`) no la oculta.
      const ultima = coincidencias.findLast(b => b.exit !== null) ?? coincidencias.at(-1);
      if (ultima.exit === null) {
        filas.push({ nivel: "error", elemento: etiqueta, mensaje: `paso sin exit N tras \`$ ${p.comando}\`` });
      } else if (ultima.exit === 0) {
        filas.push({ nivel: "ok", elemento: etiqueta, mensaje: "evidencia con exit 0" });
      } else if (modoPuertaTramo) {
        filas.push({ nivel: "error", elemento: etiqueta, mensaje: `exit ${ultima.exit} (la puerta de tramo exige exit 0)` });
      } else {
        filas.push({ nivel: "aviso", elemento: etiqueta, mensaje: `exit ${ultima.exit} (verifica que el paso lo esperaba)` });
      }
    }

    // Modo ticket (A9): un criterio con `check with` solo queda cubierto por su comando exacto con exit 0, con o sin etiqueta.
    const declarados = modoPuertaTicket
      ? comandosDeclarados([...fuentesDeTrabajo, { nombre: "plan.md", lineas: fueraDeSegmentos(fuentes[0].lineas) }])
      : { comandos: new Map(), sinComando: new Set() };
    for (const id of idsExigidos) {
      if (declarados.sinComando.has(id)) {
        filas.push({ nivel: "error", elemento: id, mensaje: `${id} declara check with sin comando entre acentos graves` });
        continue;
      }
      const exigidos = declarados.comandos.get(id);
      if (exigidos) {
        // Un bloque sin etiqueta, o etiquetado con este mismo A#, puede cubrirlo; una etiqueta de otro A# no.
        const propio = b => { const e = idsCubiertos(b.etiqueta); return e.size === 0 || e.has(id); };
        for (const cmd of exigidos) {
          if (!bloques.some(b => b.exit === 0 && b.cmd === cmd && propio(b))) {
            filas.push({ nivel: "error", elemento: id, mensaje: `${id} sin corrida en Evidence: falta \`$ ${cmd}\` con exit 0` });
          }
        }
        continue;
      }
      const cubierto = bloques.some(b => b.exit !== null && idsCubiertos(b.texto).has(id));
      if (!cubierto) filas.push({ nivel: "error", elemento: id, mensaje: `${id} sin corrida en Evidence` });
    }
  }

  const status = fm.status ?? "";
  const reconocido = [...ESTADOS_EJECUCION, ...ESTADOS_INICIALES].includes(status);
  if (!reconocido) {
    filas.push({ nivel: "error", elemento: "status", mensaje: `status no reconocido: ${status || "(vacío)"}` });
  } else if (ESTADOS_INICIALES.includes(status) && hechas.length > 0) {
    filas.push({ nivel: "error", elemento: "status", mensaje: `status: ${status} con ${hechas.length} casillas marcadas` });
  }

  if (resultado === undefined) {
    if (reconocido) filas.push({ nivel: "no_verificable", elemento: "status", mensaje: "sin resultado del builder: coherencia no verificable" });
  } else if (resultado === "DONE") {
    if (status === "done") filas.push({ nivel: "ok", elemento: "status", mensaje: "status: done coherente con DONE" });
    else if (modoPuertaTicket && status === "approved") filas.push({ nivel: "ok", elemento: "status", mensaje: "status: approved válido para DONE en modo puerta ticket" });
    else filas.push({ nivel: "error", elemento: "status", mensaje: `status: ${status || "(vacío)"}; el builder devolvió DONE (se espera done)` });
  } else {
    if (status !== "partial") filas.push({ nivel: "error", elemento: "status", mensaje: `status: ${status || "(vacío)"}; el builder devolvió PAUSED (se espera partial)` });
    const notas = seccion(fuentes[0].lineas, RE_NOTAS).filter(l => l.trim());
    if (notas.length === 0) filas.push({ nivel: "error", elemento: "Notes", mensaje: "PAUSED sin nota de reanudación en Notes" });
    else filas.push({ nivel: "ok", elemento: "Notes", mensaje: "PAUSED con nota de reanudación" });
  }

  return crearInforme(filas);
}
