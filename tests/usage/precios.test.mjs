// Pruebas del precio en US$ por petición (A1): observability/usage/precios.mjs con scripts/precios.json real.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cargarPrecios, usdPeticion } from "../../observability/usage/precios.mjs";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const precios = cargarPrecios(join(raiz, "scripts", "precios.json"), []);
const t = (o) => ({ entrada: 0, cache_escrita: 0, cache_escrita_1h: 0, cache_leida: 0, salida: 0, ...o });

test("A1: sonnet con entrada 1000, escritura 5000 (3000 de 1 h), lectura 100000 y salida 500 cuesta 0.034 US$", () => {
  const usd = usdPeticion(precios, "claude-sonnet-5-5", t({ entrada: 1000, cache_escrita: 5000, cache_escrita_1h: 3000, cache_leida: 100000, salida: 500 }));
  assert.equal(usd, 0.034);
});

test("A1: haiku con lectura 100000 y salida 1000 cuesta 0.0015 US$ (tramo corto)", () => {
  assert.equal(usdPeticion(precios, "claude-haiku-5-5", t({ cache_leida: 100000, salida: 1000 })), 0.0015);
});

test("A1: el mismo haiku con entrada 1 pasa al tramo largo y cuesta 0.0075005 US$", () => {
  assert.equal(usdPeticion(precios, "claude-haiku-5-5", t({ entrada: 1, cache_leida: 100000, salida: 1000 })), 0.0075005);
});

test("A1: un prompt de exactamente 100000 tokens usa la tarifa corta", () => {
  assert.equal(usdPeticion(precios, "claude-haiku-5-5", t({ entrada: 100000 })), 0.01);
});

test("A1: modelo sin precio devuelve null, nunca 0", () => {
  assert.equal(usdPeticion(precios, "modelo-inventado", t({ entrada: 1000 })), null);
});

test("A1: archivo de precios ilegible deja aviso y precios vacíos", () => {
  const avisos = [];
  const vacios = cargarPrecios(join(raiz, "no-existe", "precios.json"), avisos);
  assert.deepEqual(vacios, {});
  assert.equal(avisos.length, 1);
  assert.equal(usdPeticion(vacios, "claude-sonnet-5-5", t({ entrada: 1000 })), null);
});

test("A1: archivo con JSON válido y sin modelos no rompe y no inventa tarifas", () => {
  const dir = mkdtempSync(join(tmpdir(), "precios-"));
  try {
    const ruta = join(dir, "precios.json");
    writeFileSync(ruta, JSON.stringify({ fuente: "fixture", fecha: "2026-12-07" }));
    const avisos = [];
    assert.deepEqual(cargarPrecios(ruta, avisos), {});
    assert.equal(usdPeticion(cargarPrecios(ruta, avisos), "claude-sonnet-5-5", t({ entrada: 1 })), null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
