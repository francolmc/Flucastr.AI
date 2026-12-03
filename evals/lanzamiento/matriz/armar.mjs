// Armador de la matriz (P22): cinco casos × cuatro herramientas, en Markdown. Sin datos, todo es «no verificado».
// Fuentes, por prioridad: corridas.jsonl (una línea por corrida, anotada a mano: manda) y runs.jsonl del repo
// (intentos, minutos y resultado; no guarda permisos ni preguntas). Falta de dato o de archivo = «no verificado», nunca 0.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const NV = "no verificado";
const CONFIG = JSON.parse(readFileSync(join(AQUI, "casos.json"), "utf8"));

// Lee un JSONL. Sin ruta o sin archivo: lista vacía. Líneas que no son JSON: se cuentan como avisos.
export function leerJsonl(ruta) {
  if (!ruta || !existsSync(ruta)) return { registros: [], avisos: [] };
  const registros = [];
  let malas = 0;
  for (const linea of readFileSync(ruta, "utf8").split("\n").map((l) => l.trim()).filter(Boolean)) {
    try {
      registros.push(JSON.parse(linea));
    } catch {
      malas++;
    }
  }
  return { registros, avisos: malas ? [`${malas} línea(s) de ${ruta} no son JSON y se ignoran`] : [] };
}

const valor = (x) => (x === null || x === undefined || x === "" ? NV : String(x));

function celda(p, q, i, m, r) {
  return `permisos ${valor(p)} · preguntas ${valor(q)} · intentos ${valor(i)} · minutos ${valor(m)} · ${valor(r)}`;
}

// Una celda: corrida manual si existe; si no, runs.jsonl del plan del caso con la herramienta del runs; si no, todo «no verificado».
function celdaDe(caso, herr, corridas, runs) {
  const manual = corridas.find((c) => c.caso === caso.id && c.herramienta === herr.id);
  const permisosPi = herr.id === "pi" ? CONFIG.no_verificado.pi.permisos : NV;
  if (manual) {
    return celda(manual.permisos ?? permisosPi, manual.preguntas, manual.intentos, manual.minutos, manual.resultado);
  }
  const plan = `changes/matriz-${caso.id}/plan.md`;
  const propios = runs.filter((r) => r.plan === plan && r.herramienta === herr.herramienta_runs);
  if (propios.length === 0) return celda(permisosPi, null, null, null, null);
  const ms = propios.map((r) => r.builder_ms);
  const minutos = ms.every((x) => typeof x === "number") ? Math.round((ms.reduce((a, b) => a + b, 0) / 60000) * 10) / 10 : null;
  return celda(permisosPi, null, propios.length, minutos, propios.at(-1).resultado);
}

// Arma la tabla. runs: ruta de un runs.jsonl; corridas: ruta de corridas.jsonl (por defecto, la de la matriz).
export function armar({ runs = null, corridas = join(AQUI, "corridas.jsonl") } = {}) {
  const cargaC = leerJsonl(corridas);
  const cargaR = leerJsonl(runs);
  const avisos = [...cargaC.avisos, ...cargaR.avisos];
  const { casos, herramientas } = { casos: CONFIG.casos, herramientas: CONFIG.herramientas };
  const cabecera = `| Caso | ${herramientas.map((h) => h.id).join(" | ")} |`;
  const filas = casos.map((caso) => `| ${caso.id} | ${herramientas.map((h) => celdaDe(caso, h, cargaC.registros, cargaR.registros)).join(" | ")} |`);
  const huecos = Object.entries(CONFIG.no_verificado).flatMap(([herr, marcas]) =>
    Object.entries(marcas).map(([aspecto, texto]) => `- ${herr}, ${aspecto.replace("_", " ")}: ${texto}.`));
  const lineas = [
    "# Matriz de agentes (P22)",
    "",
    "Cada celda: permisos · preguntas · intentos · minutos · resultado. «no verificado» = sin dato; nunca se cuenta como 0.",
    "Las filas medidas salen de corridas.jsonl (manda) y de runs.jsonl (intentos, minutos y resultado).",
    "",
    cabecera,
    `|${" --- |".repeat(herramientas.length + 1)}`,
    ...filas,
    "",
    "Huecos conocidos:",
    ...huecos,
    "- codex con builder subagente: sin probar; no es una columna de esta matriz.",
    "- P18 y P20 no existen (D-01): lo que les correspondería va como «no verificado: no implementado».",
  ];
  if (avisos.length) lineas.push("", "Avisos:", ...avisos.map((a) => `- ${a}`));
  return { markdown: `${lineas.join("\n")}\n`, avisos };
}
