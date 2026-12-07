// Relevo entre tramos: el programa escribe relevo.md desde runs.jsonl (D-03); el modelo no lo redacta.
// Cada tramo deja un bloque con su estado, la nota del retorno, los archivos que cambió y el paso siguiente.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawnSyncSeguro } from "../spawn/sync-seguro.mjs";
import { leerRuns } from "./estado.mjs";

const MAX_NOTA = 300;
const MAX_ARCHIVOS = 10;
const CLAVES_JSON = ["note", "reason", "status", "ticket"];
const ESTADO_TERMINAL = { DONE: "done", PAUSED: "blocked", INTERRUMPIDO: "interrumpido", INVALIDO: "invalido" };

// Huella por archivo del árbol de trabajo (sin changes/): hash del contenido, null si se borró.
// null si no hay git. Solo lee; cada archivo se hashea con su contenido actual.
export function fotoDelArbol(raiz) {
  const top = spawnSyncSeguro("git", ["rev-parse", "--show-toplevel"], { cwd: raiz, encoding: "utf8" });
  if (top.status !== 0) return null;
  const base = top.stdout.trim();
  const st = spawnSyncSeguro("git", ["status", "--porcelain=v1", "-uall", "--", ".", ":(exclude,top)changes/**"], { cwd: raiz, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (st.status !== 0) return null;
  const foto = new Map();
  for (const linea of (st.stdout ?? "").split("\n")) {
    const ruta = linea.slice(3).split(" -> ").pop();
    if (!ruta) continue;
    const huella = huellaDeArchivo(join(base, ruta));
    if (huella !== undefined) foto.set(ruta, huella);
  }
  return foto;
}

// Hash del contenido; null si no existe (borrado); undefined si es un dispositivo (no cuenta).
function huellaDeArchivo(ruta) {
  try {
    const st = lstatSync(ruta);
    if (st.isCharacterDevice() || st.isBlockDevice()) return undefined;
    return createHash("sha256").update(readFileSync(ruta)).digest("hex");
  } catch (e) {
    return e.code === "ENOENT" ? null : `error:${e.code ?? "desconocido"}`;
  }
}

// Archivos que cambiaron entre dos fotos: editados otra vez, borrados o nuevos. Un archivo sin tocar no aparece.
export function archivosCambiados(antes, despues) {
  const rutas = new Set([...antes.keys(), ...despues.keys()]);
  return [...rutas].filter((ruta) => antes.get(ruta) !== despues.get(ruta)).sort();
}

// Nota del retorno JSON de una línea (máx. 300 caracteres); el formato antiguo no tiene nota.
export function notaDelRetorno(salida) {
  const linea = String(salida ?? "").split("\n").find((l) => l.trim() !== "")?.trim() ?? "";
  let valor;
  try {
    valor = JSON.parse(linea);
  } catch {
    return null;
  }
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return null;
  if (Object.keys(valor).sort().join(",") !== CLAVES_JSON.join(",")) return null;
  return typeof valor.note === "string" ? valor.note.slice(0, MAX_NOTA) : null;
}

// Estado del tramo según el último intento: su término manda; sin término, DONE o PAUSED del resultado.
export function estadoDeIntento(intento) {
  const termino = intento.terminacion?.resultado;
  if (termino && ESTADO_TERMINAL[termino]) return ESTADO_TERMINAL[termino];
  if (intento.resultado === "DONE") return "done";
  if (intento.resultado === "PAUSED") return "blocked";
  return null;
}

function listaArchivos(archivos) {
  if (archivos.length === 0) return "ninguno";
  const primeros = archivos.slice(0, MAX_ARCHIVOS).join(", ");
  const mas = archivos.length - MAX_ARCHIVOS;
  return mas > 0 ? `${primeros} y ${mas} más` : primeros;
}

function criteriosDe(intentos) {
  const conPuerta = [...intentos].reverse().find((r) => Array.isArray(r.puerta_a) && r.puerta_a.length > 0);
  return conPuerta ? conPuerta.puerta_a.map((f) => `${f.id}=${f.estado}`).join(", ") : "ninguno";
}

// Un bloque por tramo: estado, motivo, nota, archivos (unión de sus intentos), criterios, decisiones y siguiente.
function bloqueDeTramo(numero, intentos, segmentos) {
  const ultimo = intentos.at(-1);
  const estado = estadoDeIntento(ultimo) ?? "blocked";
  const hecho = estado === "done";
  const nota = ultimo.nota ?? null;
  const archivos = [...new Set(intentos.flatMap((r) => (Array.isArray(r.archivos) ? r.archivos : [])))];
  const decisiones = [...new Set(nota?.match(/D-\d+/g) ?? [])];
  const motivo = hecho ? "ninguno" : (ultimo.terminacion?.motivo ?? ultimo.senal ?? "sin motivo");
  const siguiente = hecho ? (segmentos.has(numero + 1) ? `tramo ${numero + 1}` : "ninguno") : motivo;
  return [
    `Tramo ${numero}: ${estado}`,
    `Motivo: ${motivo}`,
    `Entregado: ${nota ?? "sin nota"}`,
    `Archivos: ${listaArchivos(archivos)}`,
    `Criterios: ${criteriosDe(intentos)}`,
    `Decisiones: ${decisiones.length ? decisiones.join(", ") : "ninguna"}`,
    `Siguiente: ${siguiente}`,
  ].join("\n");
}

// Texto de relevo.md a partir de los intentos (runs.jsonl) y el texto del plan (para saber si hay tramo siguiente).
export function construirRelevo(runs, textoPlan = "") {
  const porTramo = new Map();
  for (const r of runs) {
    if (!r || typeof r !== "object") continue;
    const numero = Number(r.tramo ?? 1);
    if (!porTramo.has(numero)) porTramo.set(numero, []);
    porTramo.get(numero).push(r);
  }
  const segmentos = new Set([...String(textoPlan).matchAll(/^### Segment (\d+)\b/gm)].map((m) => Number(m[1])));
  const bloques = [...porTramo.keys()].sort((a, b) => a - b).map((n) => bloqueDeTramo(n, porTramo.get(n), segmentos));
  const cabecera = "# Relevo entre tramos (generado desde runs.jsonl; no editar)";
  return [cabecera, ...(bloques.length ? bloques.flatMap((b) => ["", b]) : ["", "Sin intentos registrados."]), ""].join("\n");
}

// Informe de los tramos anteriores al actual, para el prompt del tramo siguiente; vacío si no hay ninguno.
export function informeDePrevios(dir, tramo, textoPlan) {
  const actual = Number(tramo ?? 1);
  const previos = leerRuns(dir).filter((r) => Number(r?.tramo ?? 1) < actual);
  return previos.length ? construirRelevo(previos, textoPlan) : "";
}

// Escribe relevo.md junto al plan. Nunca lanza: si no puede escribir, avisa por stderr y devuelve false.
export function escribirRelevo(planPath, textoPlan) {
  const dir = dirname(planPath);
  try {
    writeFileSync(join(dir, "relevo.md"), construirRelevo(leerRuns(dir), textoPlan ?? readFileSync(planPath, "utf8")));
    return true;
  } catch (e) {
    console.error(`relevo: no se pudo escribir relevo.md en ${dir} (${e.message})`);
    return false;
  }
}

// Con informe, va delante del prompt del tramo; sin él, el prompt no cambia.
export function anteponerInforme(prompt, informe) {
  if (!informe) return prompt;
  return `Previous segments report (relevo.md, written by kit run from runs.jsonl; read it, do not repeat it):\n${informe}\n\n---\n${prompt}`;
}

// Diff para el revisor (60000 caracteres). Con encadenar, el diff es el acumulado de los tramos: si supera el límite,
// el texto dice que está cortado y lista los archivos cambiados. Sin encadenar, el corte es el de siempre.
const LIMITE_DIFF = 60000;
export function diffParaRevisor(diff, { encadenar }) {
  if (!encadenar || diff.length <= LIMITE_DIFF) return diff.slice(0, LIMITE_DIFF);
  const archivos = [...diff.matchAll(/^diff --git a\/(\S+) b\//gm)].map((m) => m[1]);
  return `${diff.slice(0, LIMITE_DIFF)}\n\n[DIFF CORTADO: ${diff.length} caracteres; se muestran los primeros ${LIMITE_DIFF}. Archivos cambiados: ${archivos.join(", ")}]`;
}
