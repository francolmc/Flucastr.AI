// R03: state.json y handoff.md se derivan de runs.jsonl; el builder no escribe el estado (A1, A2).
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { MAX_LINEAS_HANDOFF, escribirEstado, handoffTexto, leerRuns, reconstruir, resumenHecho } from "../../tools/run/estado.mjs";
import { registrar } from "../../tools/run/registro.mjs";

const PLAN = "---\nstatus: approved\nsegment: 1\n---\n# Prueba\n\n### Segment 1 — Story: uno\n";
const DONE = { plan: "changes/prueba/plan.md", tramo: 1, resultado: "DONE", intentos: 1, motivo_relanzamiento: null, puerta_a: [{ id: "A1", estado: "pasa" }] };

function conDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), "estado-test-"));
  try {
    writeFileSync(join(dir, "plan.md"), PLAN);
    return fn(dir, join(dir, "plan.md"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("reconstruir deriva el esquema de D-02 desde un DONE", () => {
  const estado = reconstruir([DONE]);
  assert.deepEqual(estado, {
    version: 1,
    tramos: { 1: { estado: "hecho", intentos: 1, chequeos: { A1: "pasa" }, ultimo_motivo: null } },
    next: null,
  });
});

test("un PAUSED deja el tramo pausado con su motivo y no avanza next", () => {
  const estado = reconstruir([{ ...DONE, resultado: "PAUSED", puerta_a: null, terminacion: { motivo: "verify" } }]);
  assert.equal(estado.tramos[1].estado, "pausado");
  assert.equal(estado.tramos[1].ultimo_motivo, "verify");
  assert.equal(estado.next, 1);
});

test("terminación DONE sin cierre queda pendiente de revisión; cierre posterior es hecho", () => {
  const pendiente = reconstruir([{ ...DONE, resultado: undefined, terminacion: { resultado: "DONE" }, puerta_a: null }]);
  assert.equal(pendiente.tramos[1].estado, "pendiente_revision");
  assert.equal(pendiente.next, 1);
  assert.match(handoffTexto(pendiente), /tramo 1: pendiente de revisión/);

  const cerrado = reconstruir([
    { ...DONE, resultado: undefined, terminacion: { resultado: "DONE" }, puerta_a: null },
    { ...DONE, resultado: "DONE" },
  ]);
  assert.equal(cerrado.tramos[1].estado, "hecho");
  assert.equal(cerrado.next, null);
});

test("un relanzamiento cuenta intentos y conserva el último motivo", () => {
  const estado = reconstruir([
    { ...DONE, resultado: "devuelto", motivo_relanzamiento: "puerta", puerta_a: null },
    { ...DONE, resultado: "DONE" },
  ]);
  assert.equal(estado.tramos[1].intentos, 2);
  assert.equal(estado.tramos[1].estado, "hecho");
});

test("resumenHecho cuenta los «### Segment» del plan", () => {
  const estado = reconstruir([DONE]);
  assert.deepEqual(resumenHecho(estado, PLAN + "### Segment 2 — Story: dos\n"), { hechos: 1, total: 2 });
  assert.deepEqual(resumenHecho(estado, "# sin segmentos\n"), { hechos: 1, total: 1 });
});

test("resumenHecho declara total desconocido si el estado tiene tramos fuera del plan", () => {
  const estado = reconstruir([DONE, { ...DONE, tramo: 2 }]);
  assert.deepEqual(resumenHecho(estado, PLAN), { hechos: 2, total: null });
});

test("handoff.md tiene como mucho 15 líneas aunque haya muchos tramos", () => {
  const runs = Array.from({ length: 40 }, (_, i) => ({ ...DONE, tramo: i + 1 }));
  const lineas = handoffTexto(reconstruir(runs)).trimEnd().split("\n");
  assert.ok(lineas.length <= MAX_LINEAS_HANDOFF, `hay ${lineas.length} líneas`);
  assert.match(lineas.at(-1), /tramo\(s\) más/);
});

test("una línea corrupta de runs.jsonl se ignora", () => conDir((dir) => {
  writeFileSync(join(dir, "runs.jsonl"), `${JSON.stringify(DONE)}\n{"truncad`);
  assert.equal(leerRuns(dir).length, 1);
}));

test("los registros antiguos sin los cinco datos nuevos se leen y reconstruyen igual (A2)", () => conDir((dir) => {
  const antiguo = { ...DONE };
  writeFileSync(join(dir, "runs.jsonl"), `${JSON.stringify(antiguo)}\n`);
  const leidos = leerRuns(dir);
  assert.deepEqual(leidos, [antiguo]);
  assert.deepEqual(reconstruir(leidos), reconstruir([DONE]));
}));

test("A1: corrida real de kit run escribe y valida los cinco campos, incluido JSON, cortes y relanzamiento", () => {
  const suite = fileURLToPath(new URL("./run.mjs", import.meta.url));
  const r = spawnSyncSeguro(process.execPath, [suite], { encoding: "utf8", timeout: 120000 });
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /R1 registro: una corrida aprobada deja 1 línea/);
  assert.match(r.stdout, /R1 JSON del builder registra reason/);
  assert.match(r.stdout, /C2 tope de tiempo: el builder que no termina/);
});

test("state.json borrado se reconstruye idéntico desde runs.jsonl (A2)", () => conDir((dir, planPath) => {
  writeFileSync(join(dir, "runs.jsonl"), `${JSON.stringify(DONE)}\n`);
  escribirEstado(planPath);
  const primero = readFileSync(join(dir, "state.json"), "utf8");
  unlinkSync(join(dir, "state.json"));
  assert.equal(existsSync(join(dir, "state.json")), false);
  escribirEstado(planPath);
  assert.equal(readFileSync(join(dir, "state.json"), "utf8"), primero);
  assert.match(readFileSync(join(dir, "handoff.md"), "utf8"), /tramo 1: hecho/);
}));

test("un builder que no edita el plan deja el plan intacto y state.json correcto (A1)", () => conDir((dir, planPath) => {
  const antes = readFileSync(planPath, "utf8");
  // Como kit-run tras un DONE: un registro en runs.jsonl y el harness escribe el estado; el builder no toca plan.md.
  registrar(join(dir, "runs.jsonl"), DONE);
  escribirEstado(planPath);
  assert.equal(readFileSync(planPath, "utf8"), antes, "el plan no debe cambiar");
  const estado = JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  assert.equal(estado.tramos["1"].estado, "hecho");
  assert.equal(estado.tramos["1"].chequeos.A1, "pasa");
  assert.equal(estado.next, null);
}));
