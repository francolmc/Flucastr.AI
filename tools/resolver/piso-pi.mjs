#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";

function uso() {
  process.stderr.write("Uso: node tools/resolver/piso-pi.mjs --herramienta pi\n");
  process.exitCode = 2;
}

function primeraRespuesta(texto) {
  for (const linea of texto.split(/\r?\n/)) {
    if (!linea.trim()) continue;
    let registro;
    try {
      registro = JSON.parse(linea);
    } catch {
      return { error: "sesión Pi inválida" };
    }
    if (registro?.message?.role !== "assistant") continue;
    const uso = registro.message.usage;
    const valores = [uso?.input, uso?.cacheRead, uso?.cacheWrite];
    if (!valores.every((v) => Number.isSafeInteger(v) && v >= 0)) return { error: "uso de entrada inválido" };
    const total = valores.reduce((suma, valor) => suma + valor, 0);
    if (!Number.isSafeInteger(total) || total <= 0) return { error: "uso de entrada inválido" };
    return { total };
  }
  return { error: "no se encontró una primera respuesta" };
}

function principal(argv) {
  if (argv.length !== 2 || argv[0] !== "--herramienta" || argv[1] !== "pi") return uso();
  const archivo = process.env.PI_SESSION_FILE;
  if (!archivo || !existsSync(archivo)) {
    process.stderr.write("Error: no se encontró una sesión Pi\n");
    process.exitCode = 1;
    return;
  }
  let resultado;
  try {
    resultado = primeraRespuesta(readFileSync(archivo, "utf8"));
  } catch {
    process.stderr.write("Error: no se encontró una sesión Pi\n");
    process.exitCode = 1;
    return;
  }
  if (resultado.error) {
    process.stderr.write(`Error: ${resultado.error}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`piso de arranque aproximado: ${resultado.total}\n`);
}

principal(process.argv.slice(2));
