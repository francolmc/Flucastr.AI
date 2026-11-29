import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { registrarRetornoCodex } from "../../scripts/kit-termino-codex.mjs";

const PLAN = "changes/demo/plan.md";
const fecha = new Date("2026-11-28T12:00:00.000Z");
function fixture() {
  const raiz = mkdtempSync(join(tmpdir(), "kit-termino-codex-"));
  mkdirSync(join(raiz, "changes/demo"), { recursive: true });
  writeFileSync(join(raiz, PLAN), "---\nstatus: in progress\nsegment: 2\n---\n# Demo\n");
  return raiz;
}
function leer(raiz) {
  return readFileSync(join(raiz, "changes/demo/runs.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
}
const done = `DONE: plan=${PLAN}; segment=2; verify=pasa`;
const paused = `PAUSED: plan=${PLAN}; segment=2; motivo=verify; hecho=1/2; siguiente=paso dos; no_intentado=falló`;

test("A2: registra DONE solo tras revisión aprobada y con identidad y fecha", () => {
  const raiz = fixture();
  try {
    const r = registrarRetornoCodex({ raiz, plan: PLAN, retorno: done, revision: "APPROVED" }, fecha);
    assert.equal(r.ok, true);
    const [x] = leer(raiz);
    assert.equal(x.plan, PLAN);
    assert.equal(x.tramo, 2);
    assert.equal(x.terminacion.resultado, "DONE");
    assert.equal(x.terminacion.fecha, fecha.toISOString());
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test("A2: conserva PAUSED, INVALIDO e interrupción observada", () => {
  for (const [op, esperado] of [
    [{ retorno: paused, revision: "APPROVED" }, "PAUSED"],
    [{ retorno: "texto incompleto", revision: "APPROVED" }, "INVALIDO"],
    [{ interrupcionObservada: true }, "INTERRUMPIDO"],
  ]) {
    const raiz = fixture();
    try {
      const r = registrarRetornoCodex({ raiz, plan: PLAN, ...op }, fecha);
      assert.equal(r.ok, true);
      const [x] = leer(raiz);
      assert.equal(x.plan, PLAN);
      assert.equal(x.tramo, 2);
      assert.equal(x.terminacion.resultado, esperado);
      assert.equal(x.terminacion.fecha, fecha.toISOString());
      if (esperado === "PAUSED") assert.equal(x.terminacion.motivo, "verify");
    } finally { rmSync(raiz, { recursive: true, force: true }); }
  }
});

test("A2: retorno de otra identidad no registra ni reescribe resultados", () => {
  const raiz = fixture();
  try {
    assert.throws(() => registrarRetornoCodex({ raiz, plan: PLAN, retorno: "DONE: plan=changes/otro/plan.md; segment=2; verify=pasa", revision: "APPROVED" }, fecha), /identidad incorrecta/);
    assert.throws(() => registrarRetornoCodex({ raiz, plan: PLAN, retorno: "DONE: plan=changes/demo/plan.md; segment=1; verify=pasa", revision: "APPROVED" }, fecha), /identidad incorrecta/);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test("A2: rechazo de revisión no convierte DONE en éxito y timeout no es interrupción", () => {
  const raiz = fixture();
  try {
    const noAprobado = registrarRetornoCodex({ raiz, plan: PLAN, retorno: done, revision: "PAUSED" }, fecha);
    assert.equal(noAprobado.resultado, "PAUSED");
    assert.equal(leer(raiz)[0].terminacion.motivo, "design");
    const timeout = registrarRetornoCodex({ raiz, plan: PLAN, retorno: "TIMEOUT", revision: "APPROVED" }, fecha);
    assert.equal(timeout.resultado, "INVALIDO");
    assert.equal(leer(raiz)[1].terminacion.resultado, "INVALIDO");
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test("A2: una escritura fallida retorna error y no éxito", () => {
  const raiz = fixture();
  try {
    mkdirSync(join(raiz, "changes/demo/runs.jsonl"));
    const r = registrarRetornoCodex({ raiz, plan: PLAN, retorno: done, revision: "APPROVED" }, fecha);
    assert.equal(r.ok, false);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test("A2: revisión no aprobada con PAUSED conserva los campos del retorno", () => {
  const raiz = fixture();
  try {
    const r = registrarRetornoCodex({ raiz, plan: PLAN, retorno: paused, revision: "PAUSED" }, fecha);
    assert.equal(r.resultado, "PAUSED");
    assert.equal(leer(raiz)[0].terminacion.siguiente, "paso dos");
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});
