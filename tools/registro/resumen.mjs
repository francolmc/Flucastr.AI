import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { EVENTOS, RUTA_RELATIVA } from "./eventos.mjs";

// Resumen del registro de bloqueos y fallos (`scripts/kit registro resumen`): cuenta eventos por tipo,
// comando y causa, y muestra lo que se repite. Lee eventos.1.jsonl (rotado) y eventos.jsonl. Solo lee.
// Las líneas que no son un evento válido se cuentan aparte y no fallan el resumen.

const TOP = 5;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ROTADO = join(dirname(RUTA_RELATIVA), "eventos.1.jsonl");

export function fechaValida(texto) {
  if (typeof texto !== "string" || !FECHA.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

function esEvento(e) {
  return e !== null && typeof e === "object" && !Array.isArray(e)
    && EVENTOS.includes(e.evento) && typeof e.ts === "string";
}

// Devuelve { eventos, corruptas } de los archivos existentes, o null si no hay ninguno.
function leer(raiz) {
  const existentes = [join(raiz, ROTADO), join(raiz, RUTA_RELATIVA)].filter(existsSync);
  if (existentes.length === 0) return null;
  const eventos = [];
  let corruptas = 0;
  for (const ruta of existentes) {
    for (const linea of readFileSync(ruta, "utf8").split("\n")) {
      if (!linea.trim()) continue;
      let evento;
      try { evento = JSON.parse(linea); } catch { corruptas++; continue; }
      if (esEvento(evento)) eventos.push(evento);
      else corruptas++;
    }
  }
  return { eventos, corruptas };
}

// Cuenta por clave (null no cuenta) y ordena de más a menos frecuente; a igual frecuencia, por texto.
function contar(items, clave) {
  const mapa = new Map();
  for (const item of items) {
    const k = clave(item);
    if (k === null) continue;
    mapa.set(k, (mapa.get(k) ?? 0) + 1);
  }
  return [...mapa].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

const una = (texto) => (texto === "" ? "(sin comando)" : texto.replace(/\s+/g, " "));
const filas = (pares) => pares.slice(0, TOP).map(([k, n]) => `  ${n}  ${una(k)}`);

// Devuelve { texto, codigo }: 0 con resumen, sin registro o con registro vacío; 1 si no se puede leer.
export function resumir(raiz, { desde = null } = {}) {
  const ruta = join(raiz, RUTA_RELATIVA);
  let lectura;
  try {
    lectura = leer(raiz);
  } catch {
    return { texto: `no se puede leer el registro de bloqueos: ${ruta}\n`, codigo: 1 };
  }
  if (lectura === null) return { texto: `no hay registro de bloqueos en ${ruta}\n`, codigo: 0 };

  const { eventos: todos, corruptas } = lectura;
  const salida = [`Registro: ${ruta}`];
  if (todos.length === 0) {
    salida.push("el registro de bloqueos está vacío");
  } else {
    if (desde) salida.push(`Desde: ${desde}`);
    const eventos = desde ? todos.filter((e) => e.ts.slice(0, 10) >= desde) : todos;
    const porTipo = EVENTOS.map((tipo) => `${tipo} ${eventos.filter((e) => e.evento === tipo).length}`);
    salida.push(`Eventos: ${eventos.length} (${porTipo.join(", ")})`);

    const porComando = contar(eventos, (e) => (typeof e.cmd === "string" ? e.cmd : ""));
    salida.push(`Por comando (top ${TOP}):`);
    salida.push(...(porComando.length ? filas(porComando) : ["  (ninguno)"]));

    const porCausa = contar(eventos, (e) => (typeof e.causa === "string" && e.causa !== "" ? e.causa : null));
    salida.push(`Por causa (top ${TOP}):`);
    salida.push(...(porCausa.length ? filas(porCausa) : ["  (ninguna)"]));

    const repetidos = porComando.filter(([, n]) => n >= 2);
    salida.push("Repetidos:");
    if (repetidos.length === 0) salida.push("  ninguno");
    for (const [k, n] of repetidos.slice(0, TOP)) salida.push(`  repetidos: ${n} veces ${una(k)}`);
  }
  if (corruptas > 0) salida.push(`aviso: líneas corruptas: ${corruptas} (no se cuentan)`);
  return { texto: salida.join("\n") + "\n", codigo: 0 };
}
