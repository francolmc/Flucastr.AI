// Pruebas de la línea base de eficacia del builder (A3): node scripts/usage.mjs --builder sobre tests/usage/fixtures/builder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, "..", "..");
const script = join(raiz, "scripts", "usage.mjs");
const fixture = join(aqui, "fixtures", "builder");

function correr(args) {
  const r = spawnSyncSeguro(process.execPath, [script, ...args], { encoding: "utf8" });
  if (r.error) throw r.error;
  return r;
}

function medir(desde) {
  const r = correr(["--builder", "--since", desde, "--claude-dir", fixture, "--json"]);
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  return { json: JSON.parse(r.stdout), crudo: r.stdout };
}

test("A3: --builder da las cifras de tres corridas (done, blocked, sin retorno) y omite el agente ajeno y la corrida sin meta", () => {
  const { json } = medir("2026-11-27");
  assert.deepStrictEqual(json.builder, {
    corridas: 3,
    done: 1,
    blocked: 1,
    sin_retorno: 1,
    peticiones_mediana: 1,
    peticiones_p90: 1,
    minutos_mediana: 1,
    minutos_p90: 1,
    compactaciones_media: 0.33,
    arranque_mediana: 51000,
    pct_peticiones_sobre_100k: 40,
    usd_mediana: 0.008,
    usd_total: 0.0677,
  });
  assert.ok(Array.isArray(json.avisos));
});

test("A3: la salida no contiene texto de las conversaciones del fixture", () => {
  const { crudo } = medir("2026-11-27");
  assert.equal(/SECRETO|Listo|PAUSED|DONE/.test(crudo), false, "la salida no debe traer texto del fixture");
});

test("A3: sin corridas en el rango imprime corridas 0 y cifras null", () => {
  const { json } = medir("2026-11-28");
  assert.equal(json.builder.corridas, 0);
  for (const [clave, valor] of Object.entries(json.builder)) {
    if (!["corridas", "done", "blocked", "sin_retorno"].includes(clave)) assert.equal(valor, null, clave);
  }
});

test("A3: --builder solo lee; sin --builder la salida no trae el bloque builder", () => {
  const r = correr(["--since", "2026-11-27", "--tool", "claude", "--claude-dir", fixture, "--json"]);
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  assert.equal("builder" in JSON.parse(r.stdout), false);
});
