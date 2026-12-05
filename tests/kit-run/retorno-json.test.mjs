import assert from "node:assert/strict";
import test from "node:test";
import { aLineaClasica, validarRetorno } from "../../tools/run/termination.mjs";

const RUTA_TICKET = "changes/x/tickets/ticket-2.md";
const RUTA_PLAN = "changes/x/plan.md";

const linea = (campos) => JSON.stringify(campos);
const hecha = (extra = {}) => linea({ ticket: RUTA_TICKET, status: "done", reason: null, note: "ok", ...extra });
const bloqueada = (reason, extra = {}) => linea({ ticket: RUTA_TICKET, status: "blocked", reason, note: "nota", ...extra });

test("done con ticket da DONE con segmento (A1)", () => {
  assert.equal(aLineaClasica(hecha()), "DONE: plan=changes/x/plan.md; segment=2; verify=pasa");
  assert.deepEqual(validarRetorno(hecha()), { ok: true, resultado: "DONE", plan: RUTA_PLAN, tramo: 2 });
});

test("done con ruta de plan no lleva segmento (A1, D-06)", () => {
  const retorno = linea({ ticket: RUTA_PLAN, status: "done", reason: null, note: "ok" });
  assert.equal(aLineaClasica(retorno), "DONE: plan=changes/x/plan.md; verify=pasa");
  assert.deepEqual(validarRetorno(retorno), { ok: true, resultado: "DONE", plan: RUTA_PLAN, tramo: null });
});

test("cada razón mapea a su motivo de PAUSED (A1, D-03)", () => {
  const mapa = { AMBIGUOUS: "ambiguous", OUT_OF_SCOPE: "scope", ENV: "access", TEST_FAIL: "verify", DESIGN: "design" };
  for (const [razon, motivo] of Object.entries(mapa)) {
    const esperado = `PAUSED: plan=changes/x/plan.md; segment=2; motivo=${motivo}; hecho=0/0; siguiente=nota; no_intentado=`;
    assert.equal(aLineaClasica(bloqueada(razon)), esperado, razon);
    assert.deepEqual(validarRetorno(bloqueada(razon)), {
      ok: true, resultado: "PAUSED", plan: RUTA_PLAN, tramo: 2, motivo, hecho: "0/0", siguiente: "nota", no_intentado: "",
    }, razon);
  }
});

test("TEST_FAIL entra como motivo=verify, igual que la escalera de verificación (A1)", () => {
  assert.equal(validarRetorno(bloqueada("TEST_FAIL")).motivo, "verify");
});

test("un retorno JSON seguido de línea vacía sigue válido (A1)", () => {
  assert.equal(validarRetorno(`${hecha()}\n`).resultado, "DONE");
});

test("done seguido de acceptance-report conserva el bloque", () => {
  const resto = "```acceptance-report\nresultado: pasa\n```\n";
  const texto = `\n${hecha()}\n\n${resto}`;
  assert.equal(aLineaClasica(texto), `DONE: plan=changes/x/plan.md; segment=2; verify=pasa\n${resto}`);
  assert.equal(validarRetorno(texto).resultado, "DONE");
});

test("blocked DESIGN seguido de prosa conserva la prosa", () => {
  const texto = `${bloqueada("DESIGN")}\n\nDetalles de diseño.\r\nOtra línea.`;
  assert.equal(aLineaClasica(texto), "PAUSED: plan=changes/x/plan.md; segment=2; motivo=design; hecho=0/0; siguiente=nota; no_intentado=\nDetalles de diseño.\r\nOtra línea.");
  assert.equal(validarRetorno(texto).motivo, "design");
});

test("JSON inválido seguido de texto no cambia", () => {
  const texto = `${hecha({ reason: "ENV" })}\nTexto adicional`;
  assert.equal(aLineaClasica(texto), texto);
  assert.equal(validarRetorno(texto).ok, false);
});

test("dos líneas JSON conservan la segunda tras traducir la primera", () => {
  assert.equal(aLineaClasica(`${hecha()}\n${hecha()}`), `DONE: plan=changes/x/plan.md; segment=2; verify=pasa\n${hecha()}`);
});

test("líneas inválidas se rechazan (A1)", () => {
  const casos = {
    "clave extra": linea({ ticket: RUTA_TICKET, status: "done", reason: null, note: "ok", extra: 1 }),
    "done con razón": hecha({ reason: "ENV" }),
    "blocked sin razón": linea({ ticket: RUTA_TICKET, status: "blocked", reason: null, note: "nota" }),
    "razón desconocida": bloqueada("PERHAPS"),
    "estado desconocido": linea({ ticket: RUTA_TICKET, status: "other", reason: null, note: "ok" }),
    "nota vacía": bloqueada("ENV", { note: "  " }),
    "nota con separador": bloqueada("ENV", { note: "x; no_intentado=y" }),
    "JSON roto": "{\"ticket\":",
    "arreglo": "[1,2]",
  };
  for (const [nombre, texto] of Object.entries(casos)) {
    assert.equal(aLineaClasica(texto), texto, nombre);
    assert.equal(validarRetorno(texto).ok, false, nombre);
  }
});

test("las líneas clásicas DONE y PAUSED no cambian (A2)", () => {
  const done = "DONE: plan=changes/demo/plan.md; segment=1; verify=pasa";
  const paused = "PAUSED: plan=changes/demo/plan.md; segment=1; motivo=verify; hecho=2/4; siguiente=paso dos; no_intentado=falló";
  assert.equal(aLineaClasica(done), done);
  assert.equal(aLineaClasica(paused), paused);
  assert.equal(validarRetorno(done).resultado, "DONE");
  assert.equal(validarRetorno(paused).motivo, "verify");
});
