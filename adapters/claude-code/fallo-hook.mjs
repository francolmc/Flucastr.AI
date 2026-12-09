#!/usr/bin/env node
// Hook de fallos de Claude Code (PostToolUseFailure, matcher Bash). Anexa un evento `fallo` a
// <proyecto>/.flucastr/logs/eventos.jsonl. Nunca bloquea: sale 0, sin salida por stdout ni
// decisión de permiso. El cmd y el error pasan por redactar y truncar dentro de registrar.

import { readSync } from "node:fs";
import { causaSandbox } from "../../tools/run/clasificar.mjs";
import { registrar } from "../../tools/registro/eventos.mjs";

const MAX_ENTRADA = 1_000_000;

// Lee stdin con tope de tamaño. Si supera el tope, lanza y el hook no registra nada.
function leerEntrada() {
  const trozos = [];
  const buf = Buffer.alloc(65536);
  let total = 0;
  for (;;) {
    let n;
    try {
      n = readSync(0, buf, 0, buf.length, null);
    } catch (e) {
      if (e.code === "EOF" || e.code === "EAGAIN") break;
      throw e;
    }
    if (n === 0) break;
    total += n;
    if (total > MAX_ENTRADA) throw new Error("entrada demasiado grande");
    trozos.push(Buffer.from(buf.subarray(0, n)));
  }
  return Buffer.concat(trozos).toString("utf8");
}

function principal(entrada) {
  if (entrada.tool_name !== "Bash") return;
  const input = entrada.tool_input ?? {};
  if (typeof input.command !== "string") return;
  const error = typeof entrada.error === "string" ? entrada.error : "";
  const raiz = typeof entrada.cwd === "string" && entrada.cwd ? entrada.cwd : process.cwd();
  const causa = causaSandbox(error);
  registrar(raiz, { evento: "fallo", cmd: input.command, error, ...(causa ? { causa } : {}) });
}

try {
  const entrada = JSON.parse(leerEntrada());
  if (entrada && typeof entrada === "object") principal(entrada);
} catch {
  // Un fallo solo deja de registrar; nunca bloquea ni decide por Claude.
}
process.exitCode = 0;
