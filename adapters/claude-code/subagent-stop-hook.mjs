#!/usr/bin/env node
// Registra el término del builder Claude lanzado con FLUCASTR-LAUNCH (SubagentStop).

import { existsSync, readFileSync, readSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { coincideIdentidad, registrarTermino, validarRetorno } from "../../tools/run/termination.mjs";
import { leerTranscripcion } from "./subagent-transcript.mjs";

export const MAX_ENTRADA = 1_000_000;

function leerEntrada(max = MAX_ENTRADA) {
  const trozos = [];
  const buf = Buffer.alloc(65536);
  let total = 0;
  for (;;) {
    let n;
    try { n = readSync(0, buf, 0, buf.length, null); }
    catch (error) { if (["EOF", "EAGAIN"].includes(error.code)) break; throw error; }
    if (n === 0) break;
    total += n;
    if (total > max) throw new Error("entrada supera el límite de 1000000 bytes");
    trozos.push(Buffer.from(buf.subarray(0, n)));
  }
  return Buffer.concat(trozos).toString("utf8");
}

function leerPlan(cwd, declarada) {
  if (typeof declarada !== "string" || !declarada.trim()) return null;
  const absoluta = resolve(cwd, declarada);
  const rel = relative(resolve(cwd), absoluta);
  if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return null;
  const normalizada = rel.split(sep).join("/");
  if (!normalizada.startsWith("changes/") || !normalizada.endsWith("/plan.md")) return null;
  if (!existsSync(absoluta)) return null;
  return { absoluta, relativa: normalizada };
}

// Un término por lanzamiento (D-02): si ya hay uno para este plan y este desde, no se escribe otro.
function yaRegistrado(ruta, plan, desde) {
  if (!existsSync(ruta)) return false;
  return readFileSync(ruta, "utf8").split("\n").some((linea) => {
    if (!linea.trim()) return false;
    try {
      const registro = JSON.parse(linea);
      return registro.plan === plan && registro.lanzamiento === desde && Boolean(registro.terminacion);
    } catch { return false; }
  });
}

function textoDeEntrada(entrada) {
  if (typeof entrada?.last_assistant_message === "string") return entrada.last_assistant_message;
  // Compatibilidad con SubagentHandback: en ese evento el mensaje puede estar en tool_input.message.
  if (typeof entrada?.tool_input?.message === "string") return entrada.tool_input.message;
  return "";
}

function errorClave(mensaje) {
  process.stderr.write(`builder-return-invalid: ${mensaje}\n`);
}

function avisar(mensaje) {
  process.stderr.write(`observador-termino: ${mensaje}\n`);
}

function registrar({ ruta, plan, marca, resultado, detalles, ahora }) {
  const base = {
    plan: plan.relativa, tramo: marca.segment, fecha: ahora, herramienta: "claude-code", builder_ms: null,
    verify_ms: null, revisor_ms: null, motivo_relanzamiento: null, resultado, lanzamiento: marca.desde,
  };
  const escrito = registrarTermino(ruta, base, resultado, detalles, ahora);
  if (!escrito.ok) {
    errorClave(`no se pudo registrar el término de ${basename(plan.absoluta)}`);
    return { status: 2, escrito: false };
  }
  return { status: 0, escrito: true, registro: escrito.registro };
}

// El término sale solo de la marca de lanzamiento de la transcripción (D-01, D-04): nunca del único plan activo.
export function procesarSubagentStop(entrada, { cwd = process.cwd(), ahora = new Date().toISOString() } = {}) {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) return { status: 0, escrito: false };
  if (entrada.agent_type !== "builder") return { status: 0, escrito: false };

  const transcripcion = typeof entrada.agent_transcript_path === "string" && entrada.agent_transcript_path.trim()
    ? leerTranscripcion(resolve(cwd, entrada.agent_transcript_path))
    : null;
  if (!transcripcion) {
    avisar("sin transcripción legible; sin registro");
    return { status: 0, escrito: false };
  }
  const marca = transcripcion.marca;
  if (!marca) {
    avisar("sin marca FLUCASTR-LAUNCH; sin registro");
    return { status: 0, escrito: false };
  }
  const plan = leerPlan(cwd, marca.plan);
  if (!plan) {
    avisar(`no existe el plan lanzado ${marca.plan}; sin registro`);
    return { status: 0, escrito: false };
  }
  const ruta = join(dirname(plan.absoluta), "runs.jsonl");
  if (yaRegistrado(ruta, plan.relativa, marca.desde)) return { status: 0, escrito: false };

  const identidad = { raiz: cwd, plan: marca.plan, tramo: marca.segment };
  // La entrega por SubagentHandback ya cerró el turno: no se pide corrección (la última es la que vale).
  if (transcripcion.handback !== null) {
    const validado = validarRetorno(transcripcion.handback);
    if (validado.ok && coincideIdentidad(validado, identidad)) {
      return registrar({ ruta, plan, marca, resultado: validado.resultado, ahora, detalles: detallesDe(validado) });
    }
    return registrar({ ruta, plan, marca, resultado: "INVALIDO", ahora, detalles: { retorno: transcripcion.handback.slice(0, 600), detalle: validado.error ?? "el retorno no coincide con el plan lanzado" } });
  }

  // Sin entrega: el texto final cuenta. Vacío no demuestra incumplimiento (D-06).
  const retorno = textoDeEntrada(entrada);
  if (retorno.trim() === "") return { status: 0, escrito: false };
  const validado = validarRetorno(retorno);
  if (validado.ok && coincideIdentidad(validado, identidad)) {
    return registrar({ ruta, plan, marca, resultado: validado.resultado, ahora, detalles: detallesDe(validado) });
  }
  // Con procesos propios en segundo plano, el builder espera y no entrega (D-07).
  if (transcripcion.pendientes > 0) return { status: 0, escrito: false };
  if (entrada.stop_hook_active !== true) {
    errorClave(validado.error ?? "retorno no coincide con el plan lanzado");
    return { status: 2, escrito: false };
  }
  return registrar({ ruta, plan, marca, resultado: "INVALIDO", ahora, detalles: { retorno: retorno.slice(0, 600), detalle: validado.error ?? "retorno no coincide con el plan lanzado" } });
}

function detallesDe(validado) {
  if (validado.resultado === "PAUSED") {
    return { motivo: validado.motivo, hecho: validado.hecho, siguiente: validado.siguiente, no_intentado: validado.no_intentado };
  }
  return {};
}

function main() {
  let entrada;
  try { entrada = JSON.parse(leerEntrada()); }
  catch (error) {
    errorClave(error.message);
    process.exitCode = 2;
    return;
  }
  const resultado = procesarSubagentStop(entrada);
  process.exitCode = resultado.status;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
