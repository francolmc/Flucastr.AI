import { readdirSync } from "node:fs";
import { join } from "node:path";

// Agregación del informe de kit run: lee changes/<nombre>/runs.jsonl (una línea por intento) y cuenta las devoluciones manuales «Devuelto:».
// Lectura estricta: cada línea no vacía debe ser un objeto JSON válido con campos de tipo esperado; las corruptas se reportan, no se ignoran.

export const FASES = ["builder_ms", "verify_ms", "revisor_ms"];
export const MOTIVOS = ["verify", "revisor", "puerta", "infra"];
export const CATEGORIAS = ["defecto", "omision", "verify", "otro"];
// Valores de motivo_relanzamiento escritos antes del vocabulario (la escalera guardaba la señal): se leen como su equivalente.
// No se reescribe ningún runs.jsonl; cualquier otro valor fuera de MOTIVOS sigue rechazándose.
const LEGADOS = { "motivo=verify": "verify" };
const motivoValido = (m) => MOTIVOS.includes(m) || Object.hasOwn(LEGADOS, m);

const LINEA_DEVUELTO = /^- Devuelto: (defecto|omision|verify|otro)\b/;
const CANDIDATA_DEVUELTO = /^- Devuelto:/;

// Lista los archivos cuyo nombre cumple `acepta` bajo `dir`, en orden estable.
export function recorrer(dir, acepta, salida = []) {
  const entradas = readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const e of entradas) {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) recorrer(ruta, acepta, salida);
    else if (e.isFile() && acepta(e.name)) salida.push(ruta);
  }
  return salida;
}

function esNumeroNoNegativo(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

// Devuelve la causa del problema o null si el objeto es un intento válido.
function validarRegistro(obj) {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) return "la línea no es un objeto JSON";
  for (const f of FASES) {
    if (obj[f] !== null && !esNumeroNoNegativo(obj[f])) return `${f} debe ser un número no negativo o null`;
  }
  if (obj.motivo_relanzamiento !== null && !motivoValido(obj.motivo_relanzamiento)) return "motivo_relanzamiento debe ser verify, revisor, puerta, infra o null";
  if ("ruta" in obj && obj.ruta !== "completa" && obj.ruta !== "corta") return "ruta debe ser completa o corta";
  if ("tipo" in obj && (typeof obj.tipo !== "string" || !obj.tipo.trim())) return "tipo debe ser texto no vacío";
  if ("duracion_ms" in obj && obj.duracion_ms !== null && !esNumeroNoNegativo(obj.duracion_ms)) return "duracion_ms debe ser un número no negativo o null";
  if ("resultado" in obj && obj.resultado !== null && typeof obj.resultado !== "string") return "resultado debe ser texto o null";
  return null;
}

// Lee el texto de un runs.jsonl: devuelve los intentos válidos y las líneas con su causa (número de línea base 1).
export function leerRegistro(texto) {
  const validos = [];
  const errores = [];
  texto.split("\n").forEach((linea, i) => {
    if (!linea.trim()) return;
    let obj;
    try {
      obj = JSON.parse(linea);
    } catch (e) {
      errores.push({ linea: i + 1, causa: `JSON inválido (${e.message})` });
      return;
    }
    const causa = validarRegistro(obj);
    if (causa) errores.push({ linea: i + 1, causa });
    else {
      if (obj.motivo_relanzamiento !== null && Object.hasOwn(LEGADOS, obj.motivo_relanzamiento)) obj.motivo_relanzamiento = LEGADOS[obj.motivo_relanzamiento];
      validos.push(obj);
    }
  });
  return { validos, errores };
}

// Mediana clásica: el promedio de los dos centrales cuando la cantidad es par. Sin datos, null.
export function mediana(valores) {
  if (valores.length === 0) return null;
  const orden = [...valores].sort((a, b) => a - b);
  const m = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[m] : (orden[m - 1] + orden[m]) / 2;
}

// Percentil por rango más cercano (nearest rank). Sin datos, null.
export function percentil(valores, p) {
  if (valores.length === 0) return null;
  const orden = [...valores].sort((a, b) => a - b);
  const rango = Math.max(1, Math.ceil((p * orden.length) / 100));
  return orden[rango - 1];
}

// Mediana y p90 por fase; solo cuentan los valores no nulos.
export function resumirFases(registros) {
  const resumen = {};
  for (const f of FASES) {
    const valores = registros.map((r) => r[f]).filter((v) => v !== null);
    resumen[f] = { n: valores.length, mediana: mediana(valores), p90: percentil(valores, 90) };
  }
  return resumen;
}

// Tasa de relanzamiento = intentos con motivo / intentos del registro; los motivos se cuentan aparte.
export function resumirRelanzamientos(registros) {
  const relanzados = registros.filter((r) => r.motivo_relanzamiento !== null);
  const motivos = Object.fromEntries(MOTIVOS.map((m) => [m, relanzados.filter((r) => r.motivo_relanzamiento === m).length]));
  return {
    intentos: registros.length,
    relanzados: relanzados.length,
    tasa: registros.length ? relanzados.length / registros.length : null,
    motivos,
  };
}

// Cuenta las líneas «- Devuelto: <categoría> ...» dentro de la sección ## Notes de un plan.
// Las mal formadas no se cuentan y van a avisos con su número de línea.
export function leerDevueltos(texto) {
  const conteos = Object.fromEntries(CATEGORIAS.map((c) => [c, 0]));
  const avisos = [];
  let enNotes = false;
  texto.split("\n").forEach((linea, i) => {
    if (/^## /.test(linea)) {
      enNotes = linea.trim() === "## Notes";
      return;
    }
    if (!enNotes) return;
    const m = linea.match(LINEA_DEVUELTO);
    if (m) conteos[m[1]]++;
    else if (CANDIDATA_DEVUELTO.test(linea)) avisos.push({ linea: i + 1, causa: `categoría no válida, no se cuenta: ${linea.trim()}` });
  });
  return { conteos, avisos };
}

const RESULTADOS_EVENTO = ["devuelto", "PAUSED", "DONE"];
const RESULTADOS_FALLA = ["devuelto", "PAUSED"];

// Señal de un evento de falla: se quita «motivo=»; sin señal registrada es «desconocida», nunca éxito.
function senalDe(r) {
  return r.senal === undefined || r.senal === null || r.senal === "" ? "desconocida" : String(r.senal).replace(/^motivo=/, "");
}

// Fallas por tramo (A9, línea base P15). Tramo = plan y número. Cuenta solo eventos con resultado reconocido
// (devuelto, PAUSED, DONE) de ruta completa o sin ruta; excluye terminaciones (sin resultado), RECTIFICACION y ruta corta.
// Paso ausente no cuenta como 0 ni como éxito: un tramo sin paso numérico va a «sin dato».
export function resumirFallas(registros) {
  const excluidos = { sinResultado: 0, rectificaciones: 0, corta: 0, noReconocidos: 0 };
  const grupos = new Map();
  for (const r of registros) {
    if (r.ruta === "corta") excluidos.corta++;
    else if (r.resultado === undefined || r.resultado === null) excluidos.sinResultado++;
    else if (r.resultado === "RECTIFICACION") excluidos.rectificaciones++;
    else if (!RESULTADOS_EVENTO.includes(r.resultado)) excluidos.noReconocidos++;
    else {
      const clave = `${r.plan ?? "sin plan"}\u0000${r.tramo ?? "sin tramo"}`;
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(r);
    }
  }
  const primera = new Map();
  const pasoMaximo = new Map();
  let conFalla = 0;
  let eventos = 0;
  let eventosFalla = 0;
  let sinSenal = 0;
  let sinPaso = 0;
  let pasoAlto = 0;
  for (const evs of grupos.values()) {
    eventos += evs.length;
    const fallas = evs.filter((r) => RESULTADOS_FALLA.includes(r.resultado));
    eventosFalla += fallas.length;
    sinSenal += fallas.filter((r) => senalDe(r) === "desconocida").length;
    if (fallas.length) {
      conFalla++;
      primera.set(senalDe(fallas[0]), (primera.get(senalDe(fallas[0])) ?? 0) + 1);
    }
    const pasos = evs.map((r) => r.paso).filter((p) => typeof p === "number");
    if (pasos.length === 0) sinPaso++;
    const max = pasos.length ? Math.max(...pasos) : null;
    const clave = max === null ? "sin dato" : String(max);
    pasoMaximo.set(clave, (pasoMaximo.get(clave) ?? 0) + 1);
    if (max !== null && max >= 3) pasoAlto++;
  }
  return { tramos: grupos.size, conFalla, eventos, eventosFalla, sinSenal, sinPaso, pasoAlto, primera, pasoMaximo, excluidos };
}

const porcentaje = (parte, todo) => `${Math.round((parte / todo) * 1000) / 10} %`;

function lineasFallas(registros) {
  const f = resumirFallas(registros);
  const lineas = ["Fallas por tramo (ruta completa o sin ruta; tramo = plan y número; denominador: tramos con eventos):"];
  if (f.tramos === 0) {
    lineas.push("Sin eventos de ruta completa o sin ruta que contar.");
  } else {
    lineas.push(`Tramos con eventos: ${f.tramos}; con falla: ${f.conFalla} de ${f.tramos} (${porcentaje(f.conFalla, f.tramos)}); eventos: ${f.eventos}, de falla: ${f.eventosFalla}.`);
    const primera = [...f.primera.entries()].sort(([a, n], [b, m]) => m - n || a.localeCompare(b)).map(([s, n]) => `${s} ${n}`);
    lineas.push(f.conFalla === 0 ? "Primera señal: sin tramos con falla." : `Primera señal (sobre ${f.conFalla} tramos con falla): ${primera.join(", ")}.`);
    const pasos = [...f.pasoMaximo.entries()]
      .filter(([k]) => k !== "sin dato")
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([k, n]) => `${k}: ${n}`);
    const sinDato = f.pasoMaximo.get("sin dato") ?? 0;
    lineas.push(`Paso máximo (sobre ${f.tramos} tramos): ${[...pasos, `sin dato: ${sinDato}`].join(", ")}. Paso ≥3: ${f.pasoAlto} de ${f.tramos} (${porcentaje(f.pasoAlto, f.tramos)}).`);
    lineas.push(`Desconocidos: ${f.primera.get("desconocida") ?? 0} tramo(s) con primera señal desconocida; ${f.sinSenal} evento(s) de falla sin señal; ${f.sinPaso} tramo(s) sin paso numérico.`);
  }
  const e = f.excluidos;
  lineas.push(`Excluidos: ${e.sinResultado} sin resultado (terminaciones), ${e.rectificaciones} RECTIFICACION, ${e.corta} de ruta corta; ${e.noReconocidos} con resultado no reconocido.`);
  return lineas;
}

// Texto del informe. `registros` son los intentos válidos; `devueltos` los conteos manuales ya sumados;
export function formatear({ archivos, registros, devueltos }) {
  const lineas = [];
  const intentos = registros.filter((registro) => registro.ruta !== "corta");
  if (intentos.length === 0) {
    lineas.push("sin registros");
  } else {
    lineas.push(`Corridas de kit run: ${intentos.length} intentos en ${archivos} archivo(s) runs.jsonl.`);
    const fases = resumirFases(intentos);
    lineas.push("Fase        n    mediana  p90");
    for (const f of FASES) {
      const r = fases[f];
      lineas.push(r.n === 0 ? `${f.padEnd(12)}0    sin datos` : `${f.padEnd(12)}${String(r.n).padEnd(5)}${String(r.mediana).padEnd(9)}${r.p90}`);
    }
    const rel = resumirRelanzamientos(intentos);
    const tasa = Math.round(rel.tasa * 1000) / 10;
    lineas.push(`Relanzamiento: ${rel.relanzados} de ${rel.intentos} intentos (${tasa} %); motivos: ${MOTIVOS.map((m) => `${m} ${rel.motivos[m]}`).join(", ")}.`);
  }
  lineas.push(`Devoluciones manuales (origen manual, aparte del registro): ${CATEGORIAS.map((c) => `${c} ${devueltos[c]}`).join(", ")}.`);
  lineas.push("Ruta y tipo (conteos declarados; intentos y tareas no son comparables como tasa de fallo):");
  if (registros.length === 0) {
    lineas.push("(sin registros)");
  } else {
    const grupos = new Map();
    for (const registro of registros) {
      const ruta = registro.ruta ?? "sin especificar";
      const tipo = registro.tipo ?? "sin especificar";
      const clave = `${ruta}\u0000${tipo}`;
      const grupo = grupos.get(clave) ?? { ruta, tipo, resultados: new Map(), duraciones: [] };
      const resultado = registro.resultado ?? "sin especificar";
      grupo.resultados.set(resultado, (grupo.resultados.get(resultado) ?? 0) + 1);
      if (typeof registro.duracion_ms === "number") grupo.duraciones.push(registro.duracion_ms);
      grupos.set(clave, grupo);
    }
    for (const grupo of [...grupos.values()].sort((a, b) => a.ruta.localeCompare(b.ruta) || a.tipo.localeCompare(b.tipo))) {
      const resultados = [...grupo.resultados.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([r, n]) => `${r} ${n}`).join(", ");
      const duracion = grupo.duraciones.length ? mediana(grupo.duraciones) : "sin datos";
      lineas.push(`${grupo.ruta} / ${grupo.tipo}: n=${[...grupo.resultados.values()].reduce((a, b) => a + b, 0)}; resultados ${resultados}; mediana duración=${duracion === "sin datos" ? duracion : `${duracion} ms`}`);
    }
  }
  lineas.push(...lineasFallas(registros));
  const modelos = new Map();
  for (const r of intentos) {
    const modelo = r.modelo ?? (typeof r.builder_modelo === "string" ? r.builder_modelo.split(":")[0] : "sin especificar");
    const grupo = modelos.get(modelo) ?? { valores: [], faltantes: 0 };
    if (esNumeroNoNegativo(r.minutos)) grupo.valores.push(r.minutos);
    else grupo.faltantes++;
    modelos.set(modelo, grupo);
  }
  lineas.push("Minutos por modelo:");
  for (const [modelo, grupo] of [...modelos.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const p50 = mediana(grupo.valores) ?? "no verificado";
    const p90 = percentil(grupo.valores, 90) ?? "no verificado";
    lineas.push(`${modelo}: p50 ${p50}; p90 ${p90}${grupo.faltantes ? `; no verificado ${grupo.faltantes}` : ""}.`);
  }
  return lineas.join("\n");
}

// Línea base por cambio y tramo (D-03, D-04). «Quién devolvió» sale de la señal o del motivo de relanzamiento, en este orden.
export const CLASES_DEVOLUCION = ["revisor", "puerta", "verify", "regla del prompt", "otro"];
const MOTIVOS_REGLA = ["ambiguous", "design", "scope", "access"];
export const DEFINICION_PRIMER_INTENTO = "Primer intento: la primera fila del tramo, en orden de línea, tiene resultado DONE. Minutos: fecha de la última fila menos la de la primera (filas sin fecha no cuentan; un tramo de una fila da 0).";

// Clase de una devolución: revisor (señal RETURNED o motivo de relanzamiento revisor, antes que cualquier otro), puerta o verify;
// PAUSED con motivo de regla del prompt; cualquier otro caso, otro.
export function clasificarDevolucion(r) {
  const senal = senalDe(r);
  if (senal === "RETURNED" || r.motivo_relanzamiento === "revisor") return "revisor";
  const motivo = senal !== "desconocida" ? senal : (r.motivo_relanzamiento ?? "desconocida");
  if (motivo === "revisor" || motivo === "puerta" || motivo === "verify") return motivo;
  if (r.resultado === "PAUSED" && MOTIVOS_REGLA.includes(motivo)) return "regla del prompt";
  return "otro";
}

function contarDevoluciones(filas) {
  const conteo = Object.fromEntries(CLASES_DEVOLUCION.map((c) => [c, 0]));
  for (const r of filas) if (RESULTADOS_FALLA.includes(r.resultado)) conteo[clasificarDevolucion(r)]++;
  return conteo;
}

// Minutos de reloj entre la primera y la última fila con fecha válida, en orden de línea; menos de dos da 0.
function minutosDelTramo(filas) {
  const tiempos = filas.map((r) => (typeof r.fecha === "string" ? Date.parse(r.fecha) : NaN)).filter(Number.isFinite);
  if (tiempos.length < 2) return 0;
  return Math.round((tiempos[tiempos.length - 1] - tiempos[0]) / 60000);
}

// Por tramo (plan y número), con las filas en orden de línea: primer intento, minutos y devoluciones por clase.
export function resumirTramos(registros) {
  const grupos = new Map();
  for (const r of registros) {
    const clave = `${r.plan ?? "sin plan"}\u0000${r.tramo ?? "sin tramo"}`;
    if (!grupos.has(clave)) grupos.set(clave, { tramo: r.tramo ?? "sin tramo", filas: [] });
    grupos.get(clave).filas.push(r);
  }
  return [...grupos.values()].map(({ tramo, filas }) => ({
    tramo,
    filas: filas.length,
    primerIntento: filas[0].resultado === "DONE",
    minutos: minutosDelTramo(filas),
    devueltos: contarDevoluciones(filas),
  }));
}

// Un cambio: intentos de ruta completa o sin ruta (la corta es tarea local y no entra), DONE y resumen por tramo.
export function resumirCambio(registros) {
  const intentos = registros.filter((r) => r.ruta !== "corta");
  const tramos = resumirTramos(intentos);
  return {
    filas: intentos.length,
    done: intentos.filter((r) => r.resultado === "DONE").length,
    tramos,
    primerIntento: tramos.filter((t) => t.primerIntento).length,
    devueltos: contarDevoluciones(intentos),
  };
}

const textoDevueltos = (d) => CLASES_DEVOLUCION.map((c) => `${c} ${d[c]}`).join(", ");

// Texto por cambio. Con `cambio`, solo ese cambio y una línea por tramo; sin él, una línea por cambio.
export function formatearCambios(registros, { cambio = null } = {}) {
  const grupos = new Map();
  for (const r of registros) {
    if (!grupos.has(r.cambio)) grupos.set(r.cambio, []);
    grupos.get(r.cambio).push(r);
  }
  const nombres = cambio ? [cambio] : [...grupos.keys()].sort();
  const lineas = [
    cambio ? `Cambio ${cambio} (carpeta de su runs.jsonl):` : "Por cambio (carpeta de su runs.jsonl; detalle por tramo con --cambio):",
    DEFINICION_PRIMER_INTENTO,
  ];
  for (const nombre of nombres) {
    const c = resumirCambio(grupos.get(nombre) ?? []);
    lineas.push(`${nombre}: DONE ${c.done} en ${c.filas} filas; tramos ${c.tramos.length}; DONE al primer intento ${c.primerIntento} de ${c.tramos.length}; devolvieron: ${textoDevueltos(c.devueltos)}.`);
    if (cambio) {
      for (const t of c.tramos) {
        lineas.push(`  tramo ${t.tramo}: ${t.filas} filas; primer intento ${t.primerIntento ? "sí" : "no"}; minutos ${t.minutos}; devolvieron: ${textoDevueltos(t.devueltos)}.`);
      }
    }
  }
  return lineas.join("\n");
}
