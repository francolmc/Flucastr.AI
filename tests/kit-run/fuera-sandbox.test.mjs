// R06c: fallo por el sandbox (causa fuera_sandbox). Funciones puras: sin archivos temporales ni procesos.
import assert from "node:assert/strict";
import { test } from "node:test";
import { causaSandbox, clasificar } from "../../tools/run/clasificar.mjs";
import { handoffTexto, reconstruir } from "../../tools/run/estado.mjs";

const FALLA = { resultado: "PAUSED", tramo: 1, comando: "codex exec", clase: "entorno", senal: "EPERM", causa: "fuera_sandbox", comando_pendiente: "./verify" };

test("causaSandbox reconoce EPERM, EACCES, Operation not permitted y rechazo del sandbox", () => {
  assert.equal(causaSandbox("EPERM: operation not permitted"), "fuera_sandbox");
  assert.equal(causaSandbox("EACCES: permission denied, open '.bash_profile'"), "fuera_sandbox");
  assert.equal(causaSandbox("Operation not permitted"), "fuera_sandbox");
  assert.equal(causaSandbox("the sandbox blocked the write"), "fuera_sandbox");
});

test("causaSandbox no marca fallas ajenas al sandbox", () => {
  assert.equal(causaSandbox("verify: fallo simulado"), null);
  assert.equal(causaSandbox("ENOSPC: No space left on device"), null);
  assert.equal(causaSandbox(""), null);
  assert.equal(causaSandbox(undefined), null);
});

test("clasificar no cambia clase ni senal por el sandbox (R06c)", () => {
  const entrada = { origen: "verify", status: 1, error: null, salida: "EPERM: Operation not permitted, open 'x'", retorno: "" };
  assert.deepEqual(clasificar(entrada), { clase: "entorno", senal: "EPERM" });
  assert.equal(causaSandbox(entrada.salida), "fuera_sandbox");
});

test("dos intentos con causa fuera_sandbox dan un solo pendiente_persona", () => {
  const runs = [
    { ...FALLA, tramo: 1 },
    { ...FALLA, tramo: 1, comando_pendiente: "scripts/kit run changes/prueba/plan.md" },
  ];
  const estado = reconstruir(runs);
  assert.deepEqual(estado.pendiente_persona, { comando: "scripts/kit run changes/prueba/plan.md", causa: "fuera_sandbox" });
  assert.equal(Object.keys(estado).filter((k) => k === "pendiente_persona").length, 1);
});

test("el pendiente se quita cuando su tramo llega a DONE", () => {
  const estado = reconstruir([FALLA, { ...FALLA, resultado: "DONE", causa: null, comando_pendiente: null }]);
  assert.equal("pendiente_persona" in estado, false);
});

test("sin causa no hay pendiente_persona y el handoff no lo muestra", () => {
  const estado = reconstruir([{ ...FALLA, causa: null, comando_pendiente: null }]);
  assert.equal("pendiente_persona" in estado, false);
  assert.doesNotMatch(handoffTexto(estado), /Pendiente de la persona/);
});

test("handoff.md muestra el pendiente y sigue en 15 líneas como máximo", () => {
  const runs = [FALLA, ...Array.from({ length: 40 }, (_, i) => ({ ...FALLA, tramo: i + 2, causa: null, comando_pendiente: null, resultado: "DONE" }))];
  const lineas = handoffTexto(reconstruir(runs)).trimEnd().split("\n");
  assert.ok(lineas.length <= 15, `hay ${lineas.length} líneas`);
  assert.ok(lineas.some((l) => l === "Pendiente de la persona: ./verify (causa fuera_sandbox); correrlo fuera del sandbox."));
});
