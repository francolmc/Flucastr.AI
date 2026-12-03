#!/usr/bin/env node
// Punto de entrada único del kit: `scripts/kit <subcomando> [argumentos…]`.
// Reenvía al destino del subcomando con sus argumentos; salida y código son los del destino (stdio heredado).
// Subcomandos: run, await, check, scope, close, escalera, evidence, report, ventanas, doctor, estado, matriz. Ver --help.
// SIGINT, SIGTERM y SIGHUP se reenvían al hijo; si el hijo muere por señal, kit muere por la misma señal.
import { spawn } from "node:child_process";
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

async function principal(argv) {
  if (argv.length === 0) {
    process.stderr.write(`kit: falta el subcomando\n${USO}`);
    return 2;
  }
  const [sub, ...resto] = argv;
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
