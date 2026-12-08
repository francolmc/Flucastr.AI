// Lee la transcripción de un subagente de Claude Code (formas en changes/done/observador-termino/transcripcion.md).
import { readFileSync } from "node:fs";

// Misma marca que adapters/pi/termination.mjs (MARCADOR): plan, tramo y desde del lanzamiento.
const MARCA = /^(?:Task: )?FLUCASTR-LAUNCH: plan=([^;\r\n]+); segment=(\d+); (?:ticket=[^;\r\n]+; )?desde=(\d+)$/m;
const TIPOS = new Set(["user", "assistant", "attachment"]);
const HERRAMIENTAS_TAREA = new Set(["Bash", "Monitor"]);
const INICIOS = [
  /^Command running in background with ID: ([^\s.]+)/,
  /^Command was moved to the background \(ID: ([^)\s]+)\)/,
  /^Monitor started \(task ([^\s,]+),/,
];
const NOTIFICACION = /<task-notification>([\s\S]*?)<\/task-notification>/g;

function textoDeBloques(contenido) {
  if (typeof contenido === "string") return contenido;
  if (!Array.isArray(contenido)) return "";
  return contenido.filter((b) => b?.type === "text" && typeof b.text === "string").map((b) => b.text).join("\n");
}

function textoDeResultado(bloque) {
  if (typeof bloque.content === "string") return bloque.content;
  return textoDeBloques(bloque.content);
}

function idDeInicio(texto) {
  for (const patron of INICIOS) {
    const coincidencia = texto.match(patron);
    if (coincidencia) return coincidencia[1];
  }
  return null;
}

// Una tarea termina solo con una notificación que trae <status>; un evento de Monitor sin él no la termina.
function marcarNotificaciones(texto, terminadas) {
  for (const [, cuerpo] of texto.matchAll(NOTIFICACION)) {
    const id = cuerpo.match(/<task-id>([^<]+)<\/task-id>/)?.[1]?.trim();
    if (id && /<status>[^<]*<\/status>/.test(cuerpo)) terminadas.add(id);
  }
}

// Lee las líneas user, assistant y attachment; ignora el resto y las líneas que no son JSON.
export function analizarTranscripcion(texto) {
  const entradas = [];
  for (const linea of String(texto).split("\n")) {
    if (!linea.trim()) continue;
    let entrada;
    try { entrada = JSON.parse(linea); } catch { continue; }
    if (entrada && TIPOS.has(entrada.type)) entradas.push(entrada);
  }

  let marca = null;
  let indiceMarca = -1;
  const entregas = [];
  const nombres = new Map();
  const paradas = new Map();
  const iniciadas = new Set();
  const terminadas = new Set();

  entradas.forEach((entrada, indice) => {
    if (entrada.type === "attachment") {
      marcarNotificaciones(String(entrada.attachment?.prompt ?? ""), terminadas);
      return;
    }
    const rol = entrada.message?.role;
    const contenido = entrada.message?.content;
    if (rol === "user") {
      // La marca se lee solo del texto del usuario (D-04: vale la primera), nunca de un tool_result.
      if (marca === null) {
        const coincidencia = textoDeBloques(contenido).match(MARCA);
        if (coincidencia) {
          marca = { plan: coincidencia[1], segment: Number(coincidencia[2]), desde: Number(coincidencia[3]) };
          indiceMarca = indice;
        }
      }
      marcarNotificaciones(textoDeBloques(contenido), terminadas);
    }
    if (!Array.isArray(contenido)) return;
    for (const bloque of contenido) {
      if (bloque?.type === "tool_use") {
        nombres.set(bloque.id, bloque.name);
        if (bloque.name === "SubagentHandback") entregas.push({ indice, mensaje: bloque.input?.message });
        if (bloque.name === "TaskStop") paradas.set(bloque.id, bloque.input?.task_id ?? bloque.input?.shell_id);
      } else if (bloque?.type === "tool_result") {
        if (HERRAMIENTAS_TAREA.has(nombres.get(bloque.tool_use_id))) {
          const id = idDeInicio(textoDeResultado(bloque));
          if (id) iniciadas.add(id);
        }
        const parada = paradas.get(bloque.tool_use_id);
        if (parada && !bloque.is_error) terminadas.add(String(parada));
      }
    }
  });

  const entrega = marca ? entregas.filter((e) => e.indice > indiceMarca).at(-1) : undefined;
  const handback = entrega
    ? (typeof entrega.mensaje === "string" ? entrega.mensaje : JSON.stringify(entrega.mensaje ?? null))
    : null;
  const pendientes = [...iniciadas].filter((id) => !terminadas.has(id)).length;
  return { marca, handback, pendientes };
}

// Devuelve el análisis de la transcripción, o null si no se puede leer.
export function leerTranscripcion(ruta) {
  try {
    return analizarTranscripcion(readFileSync(ruta, "utf8"));
  } catch {
    return null;
  }
}
