// Línea de estado de `kit estado` (P21): tramo, paso, A#, última actividad, intentos y verify en curso.
// Lee el plan, progress.jsonl y state.json; no llama a modelos. Solo escribe changes/<plan>/estado.txt (ignorado por git).
// Nunca imprime comandos ni rutas (D-04): solo conteos, A#, nombre del plan y tiempos.

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { capturar } from "../../memory/progress/captura.mjs";
import { leerEventos, redactar, truncar, LIMITE_COMANDO } from "../../memory/progress/eventos.mjs";
import { calcularEstado, UMBRAL_POR_DEFECTO } from "../../memory/progress/estado.mjs";
import { frontmatter } from "../../tools/run/plan.mjs";

export const MAX_INTENTOS = 2;
export const PISO_POR_DEFECTO = 30;
const HERRAMIENTAS = ["codex", "pi"];
const VENTANA_CAPTURA_MS = 6 * 3600 * 1000;
// D-06: «verify» como palabra del comando (./verify, node … verify …), no tests/verify-niveles/.
const RE_VERIFY = /(^|[\s/])verify(\s|$)/;

// KIT_ESTADO_PISO baja el piso de escritura y de refresco solo en pruebas (D-05).
export function pisoDesdeEnv(env = {}) {
  const n = env.KIT_ESTADO_PISO === undefined || env.KIT_ESTADO_PISO === "" ? NaN : Number(env.KIT_ESTADO_PISO);
  return Number.isFinite(n) && n >= 0 ? n : PISO_POR_DEFECTO;
}

// «14 s», «3 min», «2 h».
function tiempo(seg) {
  if (seg < 60) return `${seg} s`;
  if (seg < 3600) return `${Math.floor(seg / 60)} min`;
  return `${Math.floor(seg / 3600)} h`;
}

// Pasos del plan: `### Segment N` abre un tramo; cada `- [ ]` o `- [x]` es un paso con su Check y sus A#.
export function leerPasos(texto) {
  const pasos = [];
  const tramos = new Set();
  let tramo = null;
  for (const linea of texto.split("\n")) {
    const cab = /^(#{2,3}) (.*)$/.exec(linea);
    if (cab) {
      const seg = /^Segment (\d+)\b/.exec(cab[2]);
      if (cab[1] === "###" && seg) {
        tramo = Number(seg[1]);
        tramos.add(tramo);
      } else if (cab[1] === "##") {
        tramo = null;
      }
      continue;
    }
    const paso = /^- \[[ x]\] (.*)$/.exec(linea);
    if (!paso) continue;
    const check = /Check:\s*`([^`]+)`/.exec(paso[1]);
    const refs = [...paso[1].matchAll(/\((A\d+(?:\s*,\s*A\d+)*)\)/g)].pop();
    pasos.push({ tramo, cmd: check ? check[1] : null, as: refs ? refs[1].match(/A\d+/g) : [] });
  }
  return { pasos, tramos: tramos.size };
}

// Planes que el builder puede estar ejecutando: changes/<nombre>/plan.md con status approved o in progress.
export function planesActivos(raiz) {
  const dir = join(raiz, "changes");
  let nombres;
  try {
    nombres = readdirSync(dir).sort();
  } catch {
    return [];
  }
  const activos = [];
  for (const nombre of nombres) {
    const plan = join(dir, nombre, "plan.md");
    try {
      if (!existsSync(plan)) continue;
      const estado = frontmatter(readFileSync(plan, "utf8")).status;
      if (estado === "approved" || estado === "in progress") activos.push(plan);
    } catch {
      // plan ilegible: no es activo para esta línea
    }
  }
  return activos;
}

// Raíz del proyecto: changes/<nombre>/plan.md está dos niveles dentro.
export function raizDe(plan) {
  return resolve(dirname(plan), "..", "..");
}

// Función pura: plan (ruta), texto del plan, eventos, state.json (o null), ahora (ms) → una línea.
export function construirLinea({ plan, texto, eventos = [], state = null, ahora = Date.now(), umbralSeg = UMBRAL_POR_DEFECTO }) {
  const meta = frontmatter(texto);
  const { pasos, tramos } = leerPasos(texto);
  const tramo = meta.segment ? Number(meta.segment) : 1;
  const delTramo = tramos > 0 && meta.segment ? pasos.filter((p) => p.tramo === tramo) : pasos;

  const estado = calcularEstado(eventos, { ahora, umbralSeg });

  // progress.jsonl guarda el comando en comando_iniciado; comando_terminado solo trae el id.
  const cmdPorId = new Map();
  for (const e of eventos) if (e.tipo === "comando_iniciado" && e.id != null) cmdPorId.set(String(e.id), e.cmd);
  const exitosos = new Set();
  for (const e of eventos) {
    if (e.tipo !== "comando_terminado" || e.id == null || e.exit == null || Number(e.exit) !== 0) continue;
    const cmd = cmdPorId.get(String(e.id));
    if (cmd) exitosos.add(cmd);
  }

  const clave = (p) => (p.cmd ? truncar(redactar(p.cmd), LIMITE_COMANDO) : null);
  const hecho = delTramo.map((p) => clave(p) !== null && exitosos.has(clave(p)));
  const hechos = hecho.filter(Boolean).length;
  const total = delTramo.length;
  const enCurso = estado.ultimoComando?.enCurso === true ? estado.ultimoComando : null;
  const idxCurso = enCurso ? delTramo.findIndex((p) => clave(p) === enCurso.cmd) : -1;
  // D-01: hechos más 1 si hay un paso en curso, con tope total.
  const paso = total === 0 ? null : Math.min(total, hechos + (idxCurso >= 0 && !hecho[idxCurso] ? 1 : 0));
  const actual = idxCurso >= 0 ? delTramo[idxCurso] : (delTramo.find((_, i) => !hecho[i]) ?? null);
  const verify = enCurso && RE_VERIFY.test(enCurso.cmd ?? "") ? enCurso : null;

  const partes = [basename(dirname(plan)), `tramo ${tramo} de ${tramos || 1}`];
  partes.push(total ? `paso ${paso} de ${total}` : "paso sin dato");
  partes.push(actual && actual.as.length ? actual.as.join(", ") : "A# sin dato");
  if (eventos.length === 0 || estado.segundosDesdeActividad === null) partes.push("sin eventos");
  else if (estado.senal === "sin actividad") partes.push(`sin actividad desde hace ${tiempo(estado.segundosDesdeActividad)}`);
  else partes.push(`hace ${tiempo(estado.segundosDesdeActividad)}`);
  const intentos = state?.tramos?.[String(tramo)]?.intentos;
  partes.push(`intentos ${Number.isInteger(intentos) ? `${intentos} de ${MAX_INTENTOS}` : "sin dato"}`);
  if (verify) partes.push(verify.ms == null ? "verify corriendo" : `verify corriendo desde hace ${tiempo(Math.round(verify.ms / 1000))}`);
  return partes.join(" · ");
}

function leerState(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  } catch {
    return null;
  }
}

// Escribe si el archivo no existe o su última escritura es anterior al piso (D-05). Nunca lanza.
function escribirSiToca(ruta, texto, piso) {
  try {
    if (Date.now() - statSync(ruta).mtimeMs < piso * 1000) return false;
  } catch {
    // no existe: se escribe
  }
  try {
    writeFileSync(ruta, texto);
    return true;
  } catch {
    return false;
  }
}

// Captura Codex y Pi (ventana de 6 h hasta `ahora`), calcula la línea y la deja en changes/<plan>/estado.txt.
// Claude escribe su progreso con el hook; no hace falta capturarlo.
export async function capturarYEscribir({ plan, ahora = Date.now(), umbralSeg = UMBRAL_POR_DEFECTO, piso = PISO_POR_DEFECTO, raiz = raizDe(plan) }) {
  for (const herramienta of HERRAMIENTAS) {
    await capturar({ herramienta, raiz, plan, desde: ahora - VENTANA_CAPTURA_MS });
  }
  const dir = dirname(plan);
  const texto = readFileSync(plan, "utf8");
  const eventos = leerEventos(join(dir, "progress.jsonl")).eventos;
  const linea = construirLinea({ plan, texto, eventos, state: leerState(dir), ahora, umbralSeg });
  escribirSiToca(join(dir, "estado.txt"), `${linea}\n`, piso);
  return linea;
}
