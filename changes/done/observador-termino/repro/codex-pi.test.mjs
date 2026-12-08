// Mismos síntomas en las rutas de Codex (subagente, registro manual) y Pi.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { registrarRetornoCodex } from "../../../scripts/kit-termino-codex.mjs";
import { registrarCierre } from "../../../adapters/pi/termination.mjs";

const PLAN = "changes/demo/plan.md";
const json = (ticket) => JSON.stringify({ ticket, status: "done", reason: null, note: "ok" });
function conProyecto(meta, fn) {
  const raiz = mkdtempSync(join(tmpdir(), "observador-repro-"));
  try {
    mkdirSync(join(raiz, "changes/demo"), { recursive: true });
    writeFileSync(join(raiz, PLAN), `---\n${meta}\n---\n# Plan\n`);
    return fn(raiz);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
}
const registros = (raiz) => {
  const ruta = join(raiz, "changes/demo/runs.jsonl");
  return existsSync(ruta) ? readFileSync(ruta, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
};
const pi = (raiz, retorno) => registrarCierre({ cwd: raiz, entradas: [
  { type: "message", message: { role: "user", content: `FLUCASTR-LAUNCH: plan=${PLAN}; segment=2; desde=1` } },
  { type: "message", message: { role: "assistant", content: retorno } },
] });

test("codex S1: ruta absoluta se registra DONE", () => conProyecto("status: in progress", (raiz) => {
  registrarRetornoCodex({ raiz, plan: PLAN, retorno: json(join(raiz, PLAN)), revision: "APPROVED" });
  assert.equal(registros(raiz)[0].terminacion.resultado, "DONE");
}));
test("codex S2: plan con segment: y JSON se registra con su tramo", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  registrarRetornoCodex({ raiz, plan: PLAN, retorno: json(PLAN), revision: "APPROVED" });
  assert.equal(registros(raiz)[0].tramo, 2);
}));
test("pi S2: plan con segment: y JSON se registra con su tramo", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  pi(raiz, json(PLAN));
  assert.deepEqual(registros(raiz).map((r) => [r.terminacion.resultado, r.tramo]), [["DONE", 2]]);
}));
test("pi S6: dos cierres del mismo lanzamiento dejan un término", () => conProyecto("status: in progress\nsegment: 2", (raiz) => {
  pi(raiz, json(PLAN));
  pi(raiz, json(PLAN));
  assert.equal(registros(raiz).length, 1);
}));
