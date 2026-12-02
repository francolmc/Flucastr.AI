// Pruebas del revisor de memory/lessons.md (A1, D-02, D-03): sin run id, con menos de 2 cambios, con más de 30
// lecciones, y un archivo válido. Ejercita el revisor real y su CLI; el temporal se borra también al fallar.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { MAXIMO_LECCIONES, revisarLecciones } from "../../tools/check/lecciones.mjs";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CHECKER = join(RAIZ, "tools", "check", "lecciones.mjs");
const LECCIONES = join(RAIZ, "memory", "lessons.md");

const CORRIDA = "corrida: kit-run/2@2026-12-02T04:00:48.552Z";
const REPETIDA = "repetida en: kit-run, R08-reintentos";

const leccion = (n, cuerpo = [CORRIDA, REPETIDA]) => [`- Lección ${n}: un fallo repetido.`, ...cuerpo.map((l) => `  ${l}`)].join("\n");

function correrCli(argumentos) {
  return spawnSyncSeguro(process.execPath, [CHECKER, ...argumentos], {
    encoding: "utf8",
    timeout: 60_000,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

describe("revisor de lecciones: reglas de cada lección", () => {
  test("una lección con run id y dos cambios es válida", () => {
    const r = revisarLecciones(`# Lecciones\n\n## Lecciones\n${leccion(1)}\n`);
    assert.equal(r.total, 1);
    assert.deepEqual(r.errores, []);
  });

  test("sin `corrida:` falla y nombra la línea de la lección", () => {
    const r = revisarLecciones(`# Lecciones\n\n${leccion(1, [REPETIDA])}\n`);
    assert.equal(r.errores.length, 1);
    assert.equal(r.errores[0].linea, 3);
    assert.match(r.errores[0].mensaje, /falta `corrida:/);
  });

  test("un `corrida:` sin <cambio>/<tramo>@<fecha ISO> falla", () => {
    const r = revisarLecciones(`${leccion(1, ["corrida: kit-run sin fecha", REPETIDA])}\n`);
    assert.equal(r.errores.length, 1);
    assert.match(r.errores[0].mensaje, /no sigue/);
  });

  test("con un solo cambio en `repetida en:` falla", () => {
    const r = revisarLecciones(`${leccion(1, [CORRIDA, "repetida en: kit-run"])}\n`);
    assert.equal(r.errores.length, 1);
    assert.match(r.errores[0].mensaje, /2 o más cambios distintos \(tiene 1\)/);
  });

  test("repetir el mismo cambio no cuenta como dos", () => {
    const r = revisarLecciones(`${leccion(1, [CORRIDA, "repetida en: kit-run, kit-run"])}\n`);
    assert.equal(r.errores.length, 1);
    assert.match(r.errores[0].mensaje, /tiene 1/);
  });

  test("sin `repetida en:` falla", () => {
    const r = revisarLecciones(`${leccion(1, [CORRIDA])}\n`);
    assert.equal(r.errores.length, 1);
    assert.match(r.errores[0].mensaje, /falta `repetida en:/);
  });
});

describe("revisor de lecciones: límite de 30", () => {
  test("30 lecciones válidas pasan", () => {
    const cuerpo = Array.from({ length: MAXIMO_LECCIONES }, (_, i) => leccion(i + 1)).join("\n");
    const r = revisarLecciones(`${cuerpo}\n`);
    assert.equal(r.total, 30);
    assert.deepEqual(r.errores, []);
  });

  test("la 31.ª lección falla y nombra su línea", () => {
    const todas = Array.from({ length: MAXIMO_LECCIONES + 1 }, (_, i) => leccion(i + 1));
    const r = revisarLecciones(`${todas.join("\n")}\n`);
    const exceso = r.errores.filter((e) => /más de 30/.test(e.mensaje));
    assert.equal(exceso.length, 1);
    assert.equal(exceso[0].linea, 1 + MAXIMO_LECCIONES * 3);
    assert.match(exceso[0].mensaje, /esta es la 31/);
  });
});

describe("revisor de lecciones: archivo y CLI", () => {
  test("un archivo sin lecciones (solo cabecera) pasa", () => {
    const r = revisarLecciones("# Lecciones\n\nLas reglas van en prosa, no en viñetas.\n");
    assert.equal(r.total, 0);
    assert.deepEqual(r.errores, []);
  });

  test("memory/lessons.md del kit pasa el revisor", () => {
    const r = revisarLecciones(readFileSync(LECCIONES, "utf8"));
    assert.deepEqual(r.errores, []);
  });

  test("la CLI sale con 1 y nombra archivo y línea ante un hallazgo", () => {
    const dir = mkdtempSync(join(tmpdir(), "lecciones-"));
    try {
      const archivo = join(dir, "lessons.md");
      writeFileSync(archivo, `# Lecciones\n\n${leccion(1, [REPETIDA])}\n`);
      const r = correrCli([archivo]);
      assert.equal(r.status, 1);
      assert.match(r.stderr, new RegExp(`${archivo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:3: falta \`corrida:`));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("la CLI sale con 0 sobre memory/lessons.md", () => {
    const r = correrCli([LECCIONES]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /lecciones: 0 de 30 ok/);
  });

  test("sin argumentos la CLI sale con 2", () => {
    const r = correrCli([]);
    assert.equal(r.status, 2);
  });
});
