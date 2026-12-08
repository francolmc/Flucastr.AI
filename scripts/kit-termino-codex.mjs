#!/usr/bin/env node
// Registra manualmente el retorno de un subagente Codex después de la revisión final.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { coincideIdentidad, registrarTermino, validarRetorno } from "../tools/run/termination.mjs";

function metadatos(texto) {
  const bloque = texto.match(/^---\n([\s\S]*?)\n---/);
  if (!bloque) throw new Error("el plan no tiene frontmatter");
  const datos = {};
  for (const linea of bloque[1].split("\n")) {
    const m = linea.match(/^([a-z_]+):\s*(.*)$/);
    if (m) datos[m[1]] = m[2].trim();
  }
  return datos;
}

function argumentos(argv) {
  const op = { plan: null, retorno: null, revision: null, interrupcionObservada: false, raiz: process.cwd() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--retorno") op.retorno = argv[++i];
    else if (a === "--revision") op.revision = argv[++i];
    else if (a === "--interrupcion-observada") op.interrupcionObservada = true;
    else if (a === "--raiz") op.raiz = resolve(argv[++i] ?? "");
    else if (a.startsWith("--")) throw new Error(`opción desconocida ${a}`);
    else if (op.plan === null) op.plan = a;
    else throw new Error(`argumento sobrante ${a}`);
  }
  if (!op.plan || (!op.retorno && !op.interrupcionObservada)) throw new Error("uso: node scripts/kit-termino-codex.mjs <plan.md> --retorno <primera línea> --revision APPROVED|PAUSED [--raiz <dir>] o --interrupcion-observada");
  if (op.retorno && !["APPROVED", "PAUSED"].includes(op.revision)) throw new Error("--revision debe ser APPROVED o PAUSED");
  if (op.interrupcionObservada && op.retorno) throw new Error("una interrupción observada no acepta --retorno");
  return op;
}

export function registrarRetornoCodex(op, ahora = new Date()) {
  const raiz = resolve(op.raiz);
  const planAbs = resolve(raiz, op.plan);
  const relativa = planAbs.slice(raiz.length + 1).replaceAll("\\", "/");
  if (!relativa || relativa.startsWith("../") || !existsSync(planAbs)) throw new Error("el plan debe existir dentro de --raiz");
  const meta = metadatos(readFileSync(planAbs, "utf8"));
  const tramo = meta.segment === undefined ? null : Number(meta.segment);
  if (tramo !== null && !Number.isInteger(tramo)) throw new Error("segment del plan inválido");
  const fecha = ahora.toISOString();
  let resultado, detalles = {};

  if (op.interrupcionObservada) {
    resultado = "INTERRUMPIDO";
    detalles.detalle = "interrupción observada por quien lanzó el subagente";
  } else {
    const retorno = validarRetorno(op.retorno);
    if (!retorno.ok) {
      resultado = "INVALIDO";
      detalles.retorno = op.retorno;
      detalles.detalle = retorno.error;
    } else {
      if (!coincideIdentidad(retorno, { raiz, plan: relativa, tramo })) throw new Error(`identidad incorrecta: se esperaba plan=${relativa}${tramo === null ? "" : `; segment=${tramo}`}`);
      resultado = retorno.resultado;
      if (resultado === "PAUSED") {
        detalles = { motivo: retorno.motivo, hecho: retorno.hecho, siguiente: retorno.siguiente, no_intentado: retorno.no_intentado };
      }
      if (op.revision === "PAUSED" && resultado === "DONE") {
        resultado = "PAUSED";
        detalles = { motivo: "design", hecho: "0/0", siguiente: "atender la revisión", no_intentado: "la revisión final no aprobó el resultado del subagente" };
      }
      if (resultado === "DONE" && op.revision !== "APPROVED") throw new Error("DONE requiere --revision APPROVED");
    }
  }

  const intento = {
    ruta: "completa", plan: relativa, tramo, fecha, herramienta: "codex-subagent",
    builder_modelo: "no disponible", builder_ms: null, verify_ms: null, revisor_ms: null,
    resultado, motivo_relanzamiento: null, relanzamientos: 0, huella_inicio: null,
    huella_fin: null, puerta: "revisión manual", puerta_ms: null, clase: null,
    senal: null, paso: 0, resuelto_por: null,
  };
  const rutaRegistro = resolve(raiz, dirname(relativa), "runs.jsonl");
  const r = registrarTermino(rutaRegistro, intento, resultado, detalles, fecha);
  if (!r.ok) return { ok: false, resultado, error: r.error };
  return { ok: true, resultado, plan: relativa, tramo, fecha, ruta: rutaRegistro };
}

async function main(argv) {
  try {
    const r = registrarRetornoCodex(argumentos(argv));
    if (!r.ok) {
      console.error(`kit-termino-codex: no se pudo registrar ${r.resultado}: ${r.error.message}`);
      return 1;
    }
    console.log(`${r.resultado}: plan=${r.plan}; ${r.tramo === null ? "" : `segment=${r.tramo}; `}registro=${r.ruta}; fecha=${r.fecha}`);
    return 0;
  } catch (error) {
    console.error(`kit-termino-codex: ${error.message}`);
    return 2;
  }
}

// Solo al ejecutarse como script: compara rutas reales (espacios, enlaces simbólicos); un argv[1] que no sea archivo no lanza.
function esPrincipal() {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}

if (process.argv[1] && esPrincipal()) process.exitCode = await main(process.argv.slice(2));
