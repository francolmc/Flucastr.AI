// Tope de turnos del builder en Claude Code (caso A2 de changes/P08a-adapters-claude-code/plan.md):
// el agente generado para Claude lleva `maxTurns: 150` solo en builder y no lleva `timeoutMs`;
// Pi conserva `timeoutMs` y no recibe `maxTurns`. Usa copias temporales; no toca el HOME real.

import assert from "node:assert/strict";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const resolver = join(raiz, "scripts", "resolver.mjs");
const creados = [];

function temporal(prefijo) {
  const dir = mkdtempSync(join(tmpdir(), prefijo));
  creados.push(dir);
  return dir;
}

after(() => {
  for (const dir of creados) rmSync(dir, { recursive: true, force: true });
});

// Ejecuta el resolver sin pipe en stdin (paso 19 de ./verify).
function resolverSalida(orden, archivo) {
  const r = spawnSyncSeguro(process.execPath, [resolver, orden, archivo], {
    cwd: raiz,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 100000,
  });
  assert.equal(r.status, 0, `resolver ${orden} sale ${r.status}: ${r.stderr}`);
  return r.stdout;
}

const builder = join(raiz, "core", "agents", "builder.md");
const planner = join(raiz, "core", "agents", "planner.md");

describe("A2: tope de turnos en Claude Code", () => {
  test("el builder de Claude lleva maxTurns 150 y no lleva timeoutMs", () => {
    const salida = resolverSalida("agente-claude", builder);
    assert.match(salida, /^maxTurns: 150$/m);
    assert.doesNotMatch(salida, /^timeoutMs:/m);
  });

  test("el planner de Claude no lleva maxTurns", () => {
    const salida = resolverSalida("agente-claude", planner);
    assert.doesNotMatch(salida, /^maxTurns:/m);
    assert.doesNotMatch(salida, /^timeoutMs:/m);
  });

  test("Pi conserva timeoutMs 3600000 y no recibe maxTurns", () => {
    const salida = resolverSalida("agente-pi", builder);
    assert.match(salida, /^timeoutMs: 3600000$/m);
    assert.doesNotMatch(salida, /^maxTurns:/m);
  });

  test("una copia del builder con timeoutMs propio sale sin timeoutMs y con un solo maxTurns", () => {
    const dir = temporal("max-turns-");
    const copia = join(dir, "builder.md");
    const original = readFileSync(builder, "utf8");
    const conPlazo = original.replace(/^name:.*$/m, (linea) => `${linea}\ntimeoutMs: 60000`);
    assert.notEqual(conPlazo, original, "no se encontró la línea name: en builder.md");
    writeFileSync(copia, conPlazo);
    const salida = resolverSalida("agente-claude", copia);
    assert.doesNotMatch(salida, /^timeoutMs:/m);
    assert.equal((salida.match(/^maxTurns:/gm) ?? []).length, 1);
    assert.match(salida, /^maxTurns: 150$/m);
  });
});
