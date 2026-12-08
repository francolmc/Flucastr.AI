import { readFileSync } from "node:fs";
import { relative, sep } from "node:path";
import { leerJsonl, listarJsonl } from "./jsonl.mjs";
import { usdPeticion } from "./precios.mjs";

// Línea base de eficacia del builder (--builder): corridas de subagentes builder o constructor en Claude Code.
// Solo lectura. Imprime cifras, nunca texto de las conversaciones.
const AGENTES = new Set(["builder", "constructor"]);
const UMBRAL_CONTEXTO = 100000;

// Resultado de una corrida: "done" o "blocked" según el JSON de retorno o su línea inicial; si no, sin_retorno.
export function clasificarRetorno(texto) {
  if (typeof texto !== "string") return "sin_retorno";
  if (/"status"\s*:\s*"done"/.test(texto) || /^DONE/m.test(texto)) return "done";
  if (/"status"\s*:\s*"blocked"/.test(texto) || /^PAUSED/m.test(texto)) return "blocked";
  return "sin_retorno";
}

// Elemento floor((n-1)*q) de la lista ordenada (mediana con q 0.5, p90 con q 0.9). Lista vacía: null.
export function percentil(lista, q) {
  if (lista.length === 0) return null;
  const orden = [...lista].sort((a, b) => a - b);
  return orden[Math.floor((orden.length - 1) * q)];
}

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const redondear = (x, cifras = 1) => Math.round(x * 10 ** cifras) / 10 ** cifras;

// Una corrida: peticiones únicas (un mensaje repetido en varias líneas cuenta una vez), retorno, duración, compactaciones y US$.
async function medirCorrida(ruta, precios) {
  let primerTs = null;
  let ultimoTs = null;
  let retorno = null;
  let ultimoTexto = null;
  let compactaciones = 0;
  const peticiones = new Map();
  await leerJsonl(ruta, (obj) => {
    if (typeof obj.timestamp === "string") {
      if (primerTs === null) primerTs = obj.timestamp;
      ultimoTs = obj.timestamp;
    }
    if (obj.type === "system" && obj.subtype === "compact_boundary") compactaciones++;
    const m = obj.message;
    if (!m || typeof m !== "object" || m.role !== "assistant") return;
    if (Array.isArray(m.content)) {
      for (const b of m.content) {
        if (b?.type === "text" && typeof b.text === "string") ultimoTexto = b.text;
        if (b?.type === "tool_use" && b.name === "SubagentHandback" && typeof b.input?.message === "string") retorno = b.input.message;
      }
    }
    if (!m.usage || typeof m.usage !== "object") return;
    const clave = typeof m.id === "string" ? `${m.id}|${obj.requestId ?? ""}` : `linea|${peticiones.size}`;
    if (peticiones.has(clave)) return;
    peticiones.set(clave, {
      modelo: typeof m.model === "string" ? m.model : "desconocido",
      entrada: num(m.usage.input_tokens),
      cache_escrita: num(m.usage.cache_creation_input_tokens),
      cache_escrita_1h: num(m.usage.cache_creation?.ephemeral_1h_input_tokens),
      cache_leida: num(m.usage.cache_read_input_tokens),
      salida: num(m.usage.output_tokens),
    });
  });
  const lista = [...peticiones.values()];
  const contextos = lista.map((x) => x.entrada + x.cache_escrita + x.cache_leida);
  const precio = lista.map((x) => usdPeticion(precios, x.modelo, x));
  const sinPrecio = precio.some((u) => u === null);
  return {
    primerTs,
    retorno: clasificarRetorno(retorno ?? ultimoTexto),
    peticiones: lista.length,
    minutos: primerTs !== null && ultimoTs !== null ? (Date.parse(ultimoTs) - Date.parse(primerTs)) / 60000 : null,
    compactaciones,
    arranque: contextos.length > 0 ? contextos[0] : null,
    sobre100k: contextos.filter((c) => c > UMBRAL_CONTEXTO).length,
    usd: sinPrecio ? null : precio.reduce((a, u) => a + u, 0),
    sinPrecio,
  };
}

// Recorre las corridas de builder o constructor bajo raiz (carpeta de proyectos de Claude Code).
// aceptar(fecha, nombreProyectoDir) decide si una corrida entra. Devuelve el resumen y los avisos.
export async function medirBuilder(raiz, { precios, aceptar, fechaUTC, avisos }) {
  const corridas = [];
  let sinPrecio = 0;
  for (const ruta of listarJsonl(raiz, () => true)) {
    const partes = relative(raiz, ruta).split(sep);
    if (!partes.includes("subagents")) continue;
    let meta;
    try {
      meta = JSON.parse(readFileSync(ruta.replace(/\.jsonl$/, ".meta.json"), "utf8"));
    } catch {
      continue;
    }
    if (!meta || !AGENTES.has(meta.agentType)) continue;
    let c;
    try {
      c = await medirCorrida(ruta, precios);
    } catch {
      avisos.push("no pude leer una corrida de builder; se omite");
      continue;
    }
    const fecha = fechaUTC(c.primerTs);
    if (!fecha || !aceptar(fecha, partes[0])) continue;
    if (c.sinPrecio) sinPrecio++;
    corridas.push(c);
  }
  if (sinPrecio > 0) avisos.push(`${sinPrecio} corrida(s) con un modelo sin precio: su US$ queda null`);
  return resumir(corridas);
}

export function resumir(corridas) {
  const n = corridas.length;
  const cuenta = (r) => corridas.filter((c) => c.retorno === r).length;
  const base = { corridas: n, done: cuenta("done"), blocked: cuenta("blocked"), sin_retorno: cuenta("sin_retorno") };
  if (n === 0) {
    return { ...base, peticiones_mediana: null, peticiones_p90: null, minutos_mediana: null, minutos_p90: null, compactaciones_media: null,
      arranque_mediana: null, pct_peticiones_sobre_100k: null, usd_mediana: null, usd_total: null };
  }
  const enCifra = (lista, q, cifras = 1) => {
    const v = percentil(lista, q);
    return v === null ? null : redondear(v, cifras);
  };
  const minutos = corridas.map((c) => c.minutos).filter((x) => x !== null);
  const usd = corridas.map((c) => c.usd).filter((x) => x !== null);
  const peticiones = corridas.reduce((a, c) => a + c.peticiones, 0);
  const sobre = corridas.reduce((a, c) => a + c.sobre100k, 0);
  const pedidos = corridas.map((c) => c.peticiones);
  return {
    ...base,
    peticiones_mediana: percentil(pedidos, 0.5),
    peticiones_p90: percentil(pedidos, 0.9),
    minutos_mediana: enCifra(minutos, 0.5),
    minutos_p90: enCifra(minutos, 0.9),
    compactaciones_media: redondear(corridas.reduce((a, c) => a + c.compactaciones, 0) / n, 2),
    arranque_mediana: percentil(corridas.map((c) => c.arranque).filter((x) => x !== null), 0.5),
    pct_peticiones_sobre_100k: peticiones > 0 ? redondear((sobre / peticiones) * 100) : null,
    usd_mediana: enCifra(usd, 0.5, 7),
    usd_total: usd.length > 0 ? redondear(usd.reduce((a, u) => a + u, 0), 7) : null,
  };
}
