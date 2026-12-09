#!/usr/bin/env node
// Punto de entrada único del kit: `scripts/kit <subcomando> [argumentos…]`.
// Reenvía al destino del subcomando con sus argumentos; salida y código son los del destino (stdio heredado).
// Subcomandos: run, await, check, scope, close, escalera, evidence, report, ventanas, doctor, estado, matriz, memoria, registro. Ver --help.
// SIGINT, SIGTERM y SIGHUP se reenvían al hijo; si el hijo muere por señal, kit muere por la misma señal.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SEÑALES = ["SIGINT", "SIGTERM", "SIGHUP"];

// Destino de cada subcomando: ruta relativa a la raíz y argumentos fijos previos.
const DESTINOS = {
  run: ["runtime/kit-run.mjs"],
  await: ["runtime/kit-await.mjs"],
  check: ["runtime/kit-check.mjs"],
  scope: ["runtime/kit-scope.mjs"],
  close: ["runtime/kit-close.mjs"],
  escalera: ["runtime/kit-escalera.mjs"],
  evidence: ["runtime/kit-evidence.mjs"],
  report: ["observability/runs-report.mjs"],
  ventanas: ["scripts/resolver.mjs", "ventanas"],
  doctor: ["runtime/kit-doctor.mjs"],
  estado: ["scripts/kit-status.mjs", "--linea"],
  matriz: ["runtime/kit-matriz.mjs"],
  memoria: ["runtime/kit-memoria.mjs"],
  registro: ["runtime/kit-registro.mjs"],
};

const USO = `Uso: scripts/kit <subcomando> [argumentos…]

Subcomandos:
  run        ejecuta el builder sobre un plan (kit-run)
  await      espera el término de un plan (kit-await)
  check      informe de criterios A# de un plan (kit-check)
  scope      revisa el alcance de un plan (kit-scope)
  close      cierra un plan (kit-close)
  escalera   escalera de recuperación de un plan (kit-escalera)
  evidence   registra en Evidence un comando sin shell: cola real y exit (kit-evidence)
  report     informe de corridas (runs-report)
  ventanas   ventana efectiva por proyecto, herramienta y agente (resolver)
  doctor     diagnostica la instalación del kit en un proyecto (kit-doctor)
  estado     una línea de estado de un plan: tramo, paso, A#, actividad (kit-status --linea)
  matriz     tabla de la matriz de agentes de P22 en Markdown (kit-matriz)
  memoria    anota, declara o revisa la memoria del proyecto de un cambio (kit-memoria)
  registro   resumen del registro local de bloqueos y fallos de comandos (kit-registro)
  piso       piso de arranque aproximado de Pi (--herramienta pi)
`;

// Lanza el destino y reenvía las señales. Devuelve el código de salida o la señal con que murió.
function correr(ruta, args) {
  return new Promise((resolver) => {
    const hijo = spawn(process.execPath, [resolve(RAIZ, ruta), ...args], { stdio: "inherit" });
    const manejadores = SEÑALES.map((señal) => [señal, () => hijo.kill(señal)]);
    const quitar = () => {
      for (const [señal, manejador] of manejadores) process.off(señal, manejador);
    };
    for (const [señal, manejador] of manejadores) process.on(señal, manejador);
    hijo.on("error", (error) => {
      quitar();
      process.stderr.write(`kit: no pude lanzar ${ruta}: ${error.message}\n`);
      resolver({ codigo: 1 });
    });
    hijo.on("exit", (codigo, señal) => {
      quitar();
      resolver({ codigo, señal });
    });
  });
}

function pisoPi(args) {
  if (args.length !== 2 || args[0] !== "--herramienta" || args[1] !== "pi") {
    process.stderr.write("uso: scripts/kit piso --herramienta pi\n");
    return 2;
  }
  if (!process.env.PI_SESSION_FILE) {
    process.stderr.write("piso: falta la sesión de Pi\n");
    return 1;
  }
  let texto;
  try { texto = readFileSync(process.env.PI_SESSION_FILE, "utf8"); }
  catch { process.stderr.write("piso: no se puede leer la sesión de Pi\n"); return 1; }
  for (const linea of texto.split("\n")) {
    if (!linea.trim()) continue;
    let entrada;
    try { entrada = JSON.parse(linea); }
    catch { process.stderr.write("piso: sesión de Pi inválida\n"); return 1; }
    if (entrada?.type !== "message" || entrada.message?.role !== "assistant") continue;
    const uso = entrada.message.usage;
    const valores = [uso?.input, uso?.cacheRead, uso?.cacheWrite];
    const total = valores.reduce((s, v) => s + (typeof v === "number" ? v : 0), 0);
    if (!valores.every((v) => Number.isSafeInteger(v) && v >= 0) || !Number.isSafeInteger(total) || total <= 0) {
      process.stderr.write("piso: primera respuesta sin uso válido\n");
      return 1;
    }
    process.stdout.write(`piso de arranque aproximado: ${total}\n`);
    return 0;
  }
  process.stderr.write("piso: la sesión no contiene una respuesta del asistente\n");
  return 1;
}

async function principal(argv) {
  if (argv.length === 0) {
    process.stderr.write(`kit: falta el subcomando\n${USO}`);
    return 2;
  }
  const [sub, ...resto] = argv;
  if (sub === "piso") return pisoPi(resto);
  if (sub === "--help" || sub === "-h") {
    process.stdout.write(USO);
    return 0;
  }
  if (!Object.hasOwn(DESTINOS, sub)) {
    process.stderr.write(`kit: subcomando desconocido: ${sub}\n${USO}`);
    return 2;
  }
  const [ruta, ...previos] = DESTINOS[sub];
  const r = await correr(ruta, [...previos, ...resto]);
  if (r.señal) {
    process.kill(process.pid, r.señal);
    return undefined;
  }
  return r.codigo ?? 1;
}

const codigo = await principal(process.argv.slice(2));
if (codigo !== undefined) process.exitCode = codigo;
