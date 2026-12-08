// Identidad del retorno (A1): Codex (subagente) y Pi comparten una sola regla con el plan lanzado.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { registrarRetornoCodex } from "../../scripts/kit-termino-codex.mjs";
import { registrarCierre } from "../../adapters/pi/termination.mjs";

const PLAN = "changes/demo/plan.md";
const json = (ticket) => JSON.stringify({ ticket, status: "done", reason: null, note: "ok" });
const clasica = (plan, tramo) => `DONE: plan=${plan}; segment=${tramo}; verify=pasa`;
const marca = `FLUCASTR-LAUNCH: plan=${PLAN}; segment=2; desde=1`;

function conProyecto(meta, fn) {
  const raiz = mkdtempSync(join(tmpdir(), "identidad-"));
  try {
    mkdirSync(join(raiz, "changes/demo"), { recursive: true });
    writeFileSync(join(raiz, PLAN), `---\n${meta}\n---\n# Plan\n`);
    return fn(raiz);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}

const registros = (raiz) => {
  const ruta = join(raiz, "changes/demo/runs.jsonl");
  return existsSync(ruta) ? readFileSync(ruta, "utf8").trim().split("\n").map((linea) => JSON.parse(linea)) : [];
};

const codex = (raiz, retorno) => registrarRetornoCodex({ raiz, plan: PLAN, retorno, revision: "APPROVED" });

const pi = (raiz, retorno) => registrarCierre({
  cwd: raiz,
  entradas: [
    { type: "message", message: { role: "user", content: marca } },
    { type: "message", message: { role: "assistant", content: retorno } },
  ],
  aborted: false,
});

test("A1 Codex: ruta absoluta dentro del proyecto registra DONE con su tramo", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  codex(raiz, json(join(raiz, PLAN)));
  const [registro] = registros(raiz);
  assert.equal(registro.terminacion.resultado, "DONE");
  assert.equal(registro.tramo, 2);
}));

test("A1 Codex: JSON sin tramo vale el segment del plan lanzado", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  codex(raiz, json(PLAN));
  const [registro] = registros(raiz);
  assert.equal(registro.terminacion.resultado, "DONE");
  assert.equal(registro.tramo, 2);
}));

test("A1 Pi: ruta absoluta dentro del proyecto registra DONE con su tramo", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  pi(raiz, json(join(raiz, PLAN)));
  const [registro] = registros(raiz);
  assert.equal(registro.terminacion.resultado, "DONE");
  assert.equal(registro.tramo, 2);
}));

test("A1 Pi: JSON sin tramo registra DONE con el tramo del marcador", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  pi(raiz, json(PLAN));
  const [registro] = registros(raiz);
  assert.equal(registro.terminacion.resultado, "DONE");
  assert.equal(registro.tramo, 2);
}));

test("A1 Codex y Pi: otro plan, otro tramo o fuera del proyecto no registran DONE", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  assert.throws(() => codex(raiz, json("changes/otro/plan.md")), /identidad incorrecta/);
  assert.throws(() => codex(raiz, clasica(PLAN, 3)), /identidad incorrecta/);
  assert.throws(() => codex(raiz, json(join(tmpdir(), "fuera-del-proyecto", PLAN))), /identidad incorrecta/);
  assert.equal(registros(raiz).length, 0);

  pi(raiz, json("changes/otro/plan.md"));
  pi(raiz, clasica(PLAN, 3));
  pi(raiz, json(join(tmpdir(), "fuera-del-proyecto", PLAN)));
  assert.ok(registros(raiz).every((registro) => registro.terminacion.resultado !== "DONE"));
}));
