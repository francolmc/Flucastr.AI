// Estado de un plan derivado de runs.jsonl (R03). Solo el harness lo escribe: el builder no toca state.json ni handoff.md.
// state.json = {version, tramos:{"<n>":{estado, intentos, chequeos:{"A#":estado}, ultimo_motivo}}, next}.
// Funciones puras salvo escribirEstado, que escribe state.json, handoff.md y avance.md junto al plan y nunca lanza.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { escribirAvance, totalTramosConocido, tramosDelPlan } from "../../observability/progress/avance.mjs";
import { frontmatter } from "./plan.mjs";

export const VERSION_ESTADO = 1;
export const MAX_LINEAS_HANDOFF = 15;
const ESTADO_DE_RESULTADO = { DONE: "hecho", PAUSED: "pausado", devuelto: "devuelto", puerta: "en_curso", RECTIFICACION: "pendiente" };
const ETIQUETA_ESTADO = { pendiente_revision: "pendiente de revisión" };

// Clave del tramo: sin segment cuenta como 1 (igual que kit run en sus mensajes).
const claveTramo = (r) => String(r.tramo ?? 1);

// Registros JSON-lines; una línea corrupta se ignora y un archivo ausente da lista vacía.
export function leerRuns(dir) {
  let texto;
  try {
    texto = readFileSync(join(dir, "runs.jsonl"), "utf8");
  } catch {
    return [];
  }
  const runs = [];
  for (const linea of texto.split("\n")) {
    if (!linea.trim()) continue;
    try { runs.push(JSON.parse(linea)); } catch { /* línea truncada: no cuenta */ }
  }
  return runs;
}

// Deriva el estado completo desde la lista de registros (en orden de escritura).
export function reconstruir(runs) {
  const tramos = {};
  for (const r of runs) {
    if (!r || typeof r !== "object") continue;
    const k = claveTramo(r);
    const previo = tramos[k] ?? { estado: "pendiente", intentos: 0, chequeos: {}, ultimo_motivo: null };
    const resultado = r.resultado ?? r.terminacion?.resultado;
    const estado = r.resultado == null && resultado === "DONE"
      ? "pendiente_revision"
      : ESTADO_DE_RESULTADO[resultado] ?? "en_curso";
    const intentos = resultado === "RECTIFICACION" ? previo.intentos : previo.intentos + 1;
    const chequeos = Array.isArray(r.puerta_a) && r.puerta_a.length
      ? Object.fromEntries(r.puerta_a.map((f) => [f.id, f.estado]))
      : previo.chequeos;
    let ultimo_motivo = r.terminacion?.motivo ?? r.motivo_relanzamiento ?? r.senal ?? null;
    if (estado === "hecho" || estado === "pendiente_revision") ultimo_motivo = null;
    tramos[k] = { estado, intentos, chequeos, ultimo_motivo };
  }
  const pendientes = Object.keys(tramos).filter((k) => tramos[k].estado !== "hecho");
  const pendiente = pendienteDePersona(runs);
  return { version: VERSION_ESTADO, tramos, next: pendientes.length ? Number(pendientes[0]) : null, ...(pendiente ? { pendiente_persona: pendiente } : {}) };
}

// Pendiente de la persona (R06c): el último intento con causa fuera_sandbox; uno solo aunque haya varios intentos.
// Se quita cuando su tramo llega a DONE después.
function pendienteDePersona(runs) {
  let pendiente = null;
  for (const r of runs) {
    if (!r || typeof r !== "object") continue;
    if (r.causa === "fuera_sandbox") pendiente = { comando: r.comando_pendiente ?? r.comando ?? null, causa: r.causa, tramo: claveTramo(r) };
    else if (pendiente && r.resultado === "DONE" && claveTramo(r) === pendiente.tramo) pendiente = null;
  }
  return pendiente && { comando: pendiente.comando, causa: pendiente.causa };
}

// Hechos y total: combina secciones del plan con archivos tramo-N.md; null expresa total no demostrable.
export function resumenHecho(estado, textoPlan = "", dir = null) {
  const activo = frontmatter(textoPlan).segment ?? 1;
  const secciones = tramosDelPlan(textoPlan, dir);
  const tramosIdentificados = new Set(secciones.map((s) => String(s.tramo)));
  const estadoFueraDelPlan = Object.keys(estado.tramos).some((tramo) => !tramosIdentificados.has(tramo));
  const total = estadoFueraDelPlan ? null : totalTramosConocido(secciones, activo);
  const hechos = Object.values(estado.tramos).filter((t) => t.estado === "hecho").length;
  return { hechos, total };
}

// Texto de handoff.md: ≤ 15 líneas, generado solo desde el estado.
export function handoffTexto(estado) {
  const claves = Object.keys(estado.tramos);
  const lineas = ["# Handoff (generado desde state.json; no editar)", `Próximo tramo: ${estado.next ?? "ninguno"}`];
  const p = estado.pendiente_persona;
  if (p) lineas.push(`Pendiente de la persona: ${p.comando} (causa ${p.causa}); correrlo fuera del sandbox.`);
  if (!claves.length) lineas.push("Sin intentos registrados.");
  const cupo = MAX_LINEAS_HANDOFF - lineas.length;
  const mostrar = claves.length > cupo ? cupo - 1 : claves.length;
  for (const k of claves.slice(0, mostrar)) {
    const t = estado.tramos[k];
    const chequeos = Object.entries(t.chequeos).map(([id, e]) => `${id}=${e}`).join(", ") || "sin chequeos";
    const motivo = t.ultimo_motivo ? `; motivo ${t.ultimo_motivo}` : "";
    lineas.push(`- tramo ${k}: ${ETIQUETA_ESTADO[t.estado] ?? t.estado}; intentos ${t.intentos}; ${chequeos}${motivo}`);
  }
  if (mostrar < claves.length) lineas.push(`- y ${claves.length - mostrar} tramo(s) más en state.json`);
  return `${lineas.join("\n")}\n`;
}

// Reconstruye desde runs.jsonl y escribe state.json y handoff.md junto al plan. Devuelve el estado; nunca lanza.
export function escribirEstado(planPath, textoPlan) {
  const dir = dirname(planPath);
  const estado = reconstruir(leerRuns(dir));
  try {
    writeFileSync(join(dir, "state.json"), `${JSON.stringify(estado, null, 2)}\n`);
    writeFileSync(join(dir, "handoff.md"), handoffTexto(estado));
  } catch (e) {
    console.error(`estado: no se pudo escribir state.json o handoff.md en ${dir} (${e.message})`);
  }
  const texto = textoPlan ?? readPlan(planPath);
  escribirAvance(planPath, texto, estado);
  return { estado, ...resumenHecho(estado, texto) };
}

function readPlan(planPath) {
  try { return readFileSync(planPath, "utf8"); } catch { return ""; }
}
