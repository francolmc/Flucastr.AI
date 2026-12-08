// Pruebas del costo en US$ (A2): node scripts/usage.mjs --cost sobre tests/usage/fixtures/costo (Claude Code), costo-codex y costo-pi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, "..", "..");
const script = join(raiz, "scripts", "usage.mjs");
const fixture = join(aqui, "fixtures", "costo");

function correr(args) {
  const r = spawnSyncSeguro(process.execPath, [script, ...args], { encoding: "utf8" });
  if (r.error) throw r.error;
  return r;
}

function medir(extra) {
  const r = correr(["--since", "2026-01-01", "--tool", "claude", "--claude-dir", fixture, "--json", ...extra]);
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  return JSON.parse(r.stdout);
}

function medirCosto(extra) {
  const r = correr(["--since", "2026-01-01", "--cost", "--json", ...extra]);
  assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
  return JSON.parse(r.stdout);
}

test("A2: --cost da US$ por herramienta, modelo y rol, con total; los modelos sin precio van aparte", () => {
  const j = medir(["--cost", "--until", "2026-11-08"]);
  assert.deepStrictEqual(j.costos, [
    { herramienta: "claude", modelo: "claude-haiku-5-5", rol: "main", llamadas: 2, usd: 0.0090005 },
    { herramienta: "claude", modelo: "claude-sonnet-5-5", rol: "main", llamadas: 1, usd: 0.034 },
  ]);
  assert.deepStrictEqual(j.sin_tarifa, [{ herramienta: "claude", modelo: "claude-desconocido-1", llamadas: 1 }]);
  assert.equal(j.total_usd, 0.0430005);
  assert.ok(Array.isArray(j.avisos));
});

test("A2: --until excluye el día posterior; sin --until suma la sesión del 9", () => {
  const todo = medir(["--cost"]);
  const sonnet = todo.costos.find((c) => c.modelo === "claude-sonnet-5-5");
  assert.deepStrictEqual([sonnet.llamadas, sonnet.usd], [2, 0.036]);
  const hasta = medir(["--cost", "--until", "2026-11-08"]);
  const sonnetHasta = hasta.costos.find((c) => c.modelo === "claude-sonnet-5-5");
  assert.deepStrictEqual([sonnetHasta.llamadas, sonnetHasta.usd], [1, 0.034]);
});

test("A2: --cost sin sesiones imprime total 0", () => {
  const vacia = mkdtempSync(join(tmpdir(), "costo-vacio-"));
  try {
    const r = correr(["--since", "2026-01-01", "--tool", "claude", "--claude-dir", vacia, "--cost", "--json"]);
    assert.equal(r.status, 0, `exit ${r.status}: ${r.stderr}`);
    const j = JSON.parse(r.stdout);
    assert.deepStrictEqual([j.costos, j.total_usd], [[], 0]);
  } finally {
    rmSync(vacia, { recursive: true, force: true });
  }
});

test("A2: sin --cost la salida no trae campos de costo", () => {
  const j = medir([]);
  assert.equal("costos" in j, false);
  assert.equal("total_usd" in j, false);
  assert.equal("sin_tarifa" in j, false);
  for (const f of j.filas) assert.equal("usd" in f, false);
});

test("A2: --until inválido sale 2 y las opciones en español siguen rechazadas", () => {
  assert.equal(correr(["--cost", "--until", "2026-13-45"]).status, 2);
  assert.equal(correr(["--cost", "--until", "ayer"]).status, 2);
  assert.equal(correr(["--costo"]).status, 2);
});

test("A2: Codex y Pi dan su US$ por herramienta, modelo y rol y no quedan en sin_tarifa", () => {
  const codex = medirCosto(["--tool", "codex", "--codex-dir", join(aqui, "fixtures", "costo-codex")]);
  assert.deepStrictEqual(codex.costos, [{ herramienta: "codex", modelo: "gpt-5.5", rol: "main", llamadas: 2, usd: 0.02175 }]);
  assert.deepStrictEqual(codex.sin_tarifa, []);
  const pi = medirCosto(["--tool", "pi", "--pi-dir", join(aqui, "fixtures", "costo-pi")]);
  assert.deepStrictEqual(pi.costos, [{ herramienta: "pi", modelo: "claude-haiku-5-5", rol: "main", llamadas: 2, usd: 0.00021425 }]);
  assert.deepStrictEqual(pi.sin_tarifa, []);
});

test("A2: --prices a un archivo inexistente deja aviso y todo sin tarifa", () => {
  const j = medir(["--cost", "--prices", join(fixture, "no-existe.json")]);
  assert.equal(j.total_usd, 0);
  assert.deepStrictEqual(j.costos, []);
  assert.ok(j.avisos.some((a) => /no pude leer los precios/.test(a)), `avisos: ${JSON.stringify(j.avisos)}`);
});
