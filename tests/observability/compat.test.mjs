import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";
import * as legacy from "../../tools/observe/report.mjs";
import * as current from "../../observability/observe/report.mjs";

test("A1: la ruta antigua conserva las exportaciones de la nueva", () => {
  assert.deepEqual(Object.keys(legacy).sort(), Object.keys(current).sort());
});

test("A1: ambas rutas conservan resultado y error", () => {
  const build = {
    created_at: "2026-01-01T00:00:00.000000Z",
    completed_at: "2026-01-01T00:00:12.000000Z",
  };
  assert.equal(legacy.duracionS(build), current.duracionS(build));

  const options = {
    leerJsonl: () => [],
    join: (...parts) => parts.join("/"),
    EVENTOS: "eventos.jsonl",
    MUESTRAS: "muestras.jsonl",
    BUILDS: "builds.jsonl",
  };
  assert.equal(legacy.crearInforme("datos", undefined, options), current.crearInforme("datos", undefined, options));
  assert.throws(
    () => legacy.crearInforme("datos", "fecha-invalida", options),
    (legacyError) => {
      assert.throws(
        () => current.crearInforme("datos", "fecha-invalida", options),
        (currentError) => currentError.message === legacyError.message,
      );
      return true;
    },
  );
});

import * as legacyDiagnose from "../../tools/observe/diagnose.mjs";
import * as currentDiagnose from "../../observability/observe/diagnose.mjs";

test("A2: la ruta antigua conserva las exportaciones de diagnose", () => {
  assert.deepEqual(Object.keys(legacyDiagnose).sort(), Object.keys(currentDiagnose).sort());
});

test("A2: ambas rutas conservan la clasificación de eventos", () => {
  const events = [
    { status: "oom" },
    { status: "health_status: unhealthy" },
    { status: "die", Actor: { Attributes: { exitCode: "2" } } },
    { status: "die", Actor: { Attributes: { exitCode: "0" } } },
    { status: "die", Actor: { Attributes: { exitCode: "143" } } },
    { status: "start" },
  ];
  for (const event of events) {
    assert.equal(legacyDiagnose.shouldDiagnose(event), currentDiagnose.shouldDiagnose(event));
  }
});

import * as legacyProcess from "../../tools/observe/process.mjs";
import * as currentProcess from "../../observability/observe/process.mjs";

test("A3: la ruta antigua conserva las exportaciones de process", () => {
  assert.deepEqual(Object.keys(legacyProcess).sort(), Object.keys(currentProcess).sort());
  assert.equal(legacyProcess.PID, currentProcess.PID);
});

import * as legacyUsageJsonl from "../../tools/usage/jsonl.mjs";
import * as currentUsageJsonl from "../../observability/usage/jsonl.mjs";

test("A4: la ruta antigua conserva las exportaciones de usage/jsonl", () => {
  assert.deepEqual(Object.keys(legacyUsageJsonl).sort(), Object.keys(currentUsageJsonl).sort());
  assert.equal(legacyUsageJsonl.listarJsonl, currentUsageJsonl.listarJsonl);
});

import * as legacyUsageClaude from "../../tools/usage/claude.mjs";
import * as currentUsageClaude from "../../observability/usage/claude.mjs";

test("A5: la ruta antigua conserva las exportaciones de usage/claude", () => {
  assert.deepEqual(Object.keys(legacyUsageClaude).sort(), Object.keys(currentUsageClaude).sort());
  assert.equal(legacyUsageClaude.crearProcesadorClaude, currentUsageClaude.crearProcesadorClaude);
});

import * as legacyUsageReport from "../../tools/usage/report.mjs";
import * as currentUsageReport from "../../observability/usage/report.mjs";

test("A6: la ruta antigua conserva las exportaciones de usage/report", () => {
  assert.deepEqual(Object.keys(legacyUsageReport).sort(), Object.keys(currentUsageReport).sort());
  assert.equal(legacyUsageReport.crearFormateadores, currentUsageReport.crearFormateadores);
});

import * as legacyUsageRates from "../../tools/usage/rates.mjs";
import * as currentUsageRates from "../../observability/usage/rates.mjs";

test("A7: la ruta antigua conserva las exportaciones de usage/rates", () => {
  assert.deepEqual(Object.keys(legacyUsageRates).sort(), Object.keys(currentUsageRates).sort());
  assert.equal(legacyUsageRates.creditosSesion, currentUsageRates.creditosSesion);
});

import * as legacyUsageCodex from "../../tools/usage/codex.mjs";
import * as currentUsageCodex from "../../observability/usage/codex.mjs";

test("A8: la ruta antigua conserva las exportaciones de usage/codex", () => {
  assert.deepEqual(Object.keys(legacyUsageCodex).sort(), Object.keys(currentUsageCodex).sort());
  assert.equal(legacyUsageCodex.crearProcesadorCodex, currentUsageCodex.crearProcesadorCodex);
});

import * as legacyUsagePi from "../../tools/usage/pi.mjs";
import * as currentUsagePi from "../../observability/usage/pi.mjs";

test("A9: la ruta antigua conserva las exportaciones de usage/pi", () => {
  assert.deepEqual(Object.keys(legacyUsagePi).sort(), Object.keys(currentUsagePi).sort());
  assert.equal(legacyUsagePi.crearProcesadorPi, currentUsagePi.crearProcesadorPi);
});

import * as legacyProgressEventos from "../../tools/progress/eventos.mjs";
import * as currentProgressEventos from "../../observability/progress/eventos.mjs";

test("A10: la ruta antigua conserva las exportaciones de progress/eventos", () => {
  assert.deepEqual(Object.keys(legacyProgressEventos).sort(), Object.keys(currentProgressEventos).sort());
  assert.equal(legacyProgressEventos.evento, currentProgressEventos.evento);
});

import * as legacyProgressEstado from "../../tools/progress/estado.mjs";
import * as currentProgressEstado from "../../observability/progress/estado.mjs";

test("A11: la ruta antigua conserva las exportaciones de progress/estado", () => {
  assert.deepEqual(Object.keys(legacyProgressEstado).sort(), Object.keys(currentProgressEstado).sort());
  assert.equal(legacyProgressEstado.calcularEstado, currentProgressEstado.calcularEstado);
});

import * as legacyProgressCodex from "../../tools/progress/lector-codex.mjs";
import * as currentProgressCodex from "../../observability/progress/lector-codex.mjs";

test("A12: la ruta antigua conserva las exportaciones de progress/lector-codex", () => {
  assert.deepEqual(Object.keys(legacyProgressCodex).sort(), Object.keys(currentProgressCodex).sort());
  assert.equal(legacyProgressCodex.leerSesionCodex, currentProgressCodex.leerSesionCodex);
});

import * as legacyProgressPi from "../../tools/progress/lector-pi.mjs";
import * as currentProgressPi from "../../observability/progress/lector-pi.mjs";

test("A13: la ruta antigua conserva las exportaciones de progress/lector-pi", () => {
  assert.deepEqual(Object.keys(legacyProgressPi).sort(), Object.keys(currentProgressPi).sort());
  assert.equal(legacyProgressPi.leerSesionPi, currentProgressPi.leerSesionPi);
});

import * as legacyProgressCaptura from "../../tools/progress/captura.mjs";
import * as currentProgressCaptura from "../../observability/progress/captura.mjs";

test("A14: la ruta antigua conserva las exportaciones de progress/captura", () => {
  assert.deepEqual(Object.keys(legacyProgressCaptura).sort(), Object.keys(currentProgressCaptura).sort());
  assert.equal(legacyProgressCaptura.capturar, currentProgressCaptura.capturar);
});

import * as legacyProgressResumen from "../../tools/progress/resumen.mjs";
import * as currentProgressResumen from "../../observability/progress/resumen.mjs";

test("A15: la ruta antigua conserva las exportaciones de progress/resumen", () => {
  assert.deepEqual(Object.keys(legacyProgressResumen).sort(), Object.keys(currentProgressResumen).sort());
  assert.equal(legacyProgressResumen.generarResumen, currentProgressResumen.generarResumen);
});

import * as legacyRunsInforme from "../../tools/run/informe.mjs";
import * as currentRunsInforme from "../../observability/runs-report/informe.mjs";

test("A16: la ruta antigua conserva las exportaciones de runs-report/informe", () => {
  assert.deepEqual(Object.keys(legacyRunsInforme).sort(), Object.keys(currentRunsInforme).sort());
  assert.equal(legacyRunsInforme.crearInforme, currentRunsInforme.crearInforme);
});


const legacyUsageCli = fileURLToPath(new URL("../../scripts/usage.mjs", import.meta.url));
const currentUsageCli = fileURLToPath(new URL("../../observability/usage.mjs", import.meta.url));

test("A18: los CLI antigua y nueva conservan salida, error y código", () => {
  for (const args of [["--help"], ["--opcion-desconocida"]]) {
    const legacyRun = spawnSync(process.execPath, [legacyUsageCli, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const currentRun = spawnSync(process.execPath, [currentUsageCli, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.equal(legacyRun.status, currentRun.status);
    assert.equal(legacyRun.stdout, currentRun.stdout);
    assert.equal(legacyRun.stderr, currentRun.stderr);
  }
});

const legacyRunsCli = fileURLToPath(new URL("../../scripts/runs-report.mjs", import.meta.url));
const currentRunsCli = fileURLToPath(new URL("../../observability/runs-report.mjs", import.meta.url));

test("A19: los CLI antigua y nueva conservan salida, error y código", () => {
  for (const args of [["--raiz", process.cwd()], ["--opcion-desconocida"]]) {
    const legacyRun = spawnSync(process.execPath, [legacyRunsCli, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const currentRun = spawnSync(process.execPath, [currentRunsCli, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.equal(legacyRun.status, currentRun.status);
    assert.equal(legacyRun.stdout, currentRun.stdout);
    assert.equal(legacyRun.stderr, currentRun.stderr);
  }
});

import * as legacyProgressWatch from "../../scripts/progress-watch.mjs";
import * as currentProgressWatch from "../../observability/progress-watch.mjs";

test("A20: el envoltorio conserva las exportaciones de progress-watch", () => {
  assert.deepEqual(Object.keys(legacyProgressWatch).sort(), Object.keys(currentProgressWatch).filter((k) => k !== "main").sort());
});

test("A20: los CLI antigua y nueva conservan error, salida y código", () => {
  const legacyRun = spawnSync(process.execPath, [fileURLToPath(new URL("../../scripts/progress-watch.mjs", import.meta.url)), "--opcion-desconocida"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const currentRun = spawnSync(process.execPath, [fileURLToPath(new URL("../../observability/progress-watch.mjs", import.meta.url)), "--opcion-desconocida"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  assert.equal(legacyRun.status, currentRun.status);
  assert.equal(legacyRun.stdout, currentRun.stdout);
  assert.equal(legacyRun.stderr, currentRun.stderr);
});
