import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const MAPA = "docs/decisions/estructura-objetivo.md";
const EXCEPCIONES = new Set(["harness/", "runtime/"]);

function extraerCarpetas(mapa) {
  const filas = mapa.match(/^\|[^\n]*\|$/gm) ?? [];
  const encabezado = filas.findIndex((fila) => /^\|\s*Carpeta de destino\s*\|/.test(fila));
  assert.notEqual(encabezado, -1, "el mapa no contiene la columna Carpeta de destino");
  const separador = filas[encabezado + 1];
  assert.ok(separador && /^\|\s*:?-+\s*\|/.test(separador), "la tabla del mapa no tiene separador válido");
  const rutas = filas.slice(encabezado + 2).map((fila) => {
    const celda = fila.split("|")[1]?.trim();
    const ruta = celda?.match(/^`([^`]+)`$/)?.[1];
    assert.ok(ruta, `primera columna inválida en tabla del mapa: ${fila}`);
    assert.ok(!ruta.startsWith("/") && !ruta.split("/").includes(".."), `ruta no relativa segura: ${ruta}`);
    return ruta;
  });
  assert.ok(rutas.length > 0, "la tabla de carpetas del mapa está vacía");
  assert.equal(new Set(rutas).size, rutas.length, "la tabla repite carpetas");
  return rutas;
}

function comprobarEstructura(raiz, mapa) {
  const rutas = extraerCarpetas(mapa);
  for (const ruta of rutas) {
    if (EXCEPCIONES.has(ruta)) continue;
    const destino = path.join(raiz, ruta);
    assert.ok(requireDirectory(destino), `falta carpeta exigida por el mapa: ${ruta}`);
  }
}

function requireDirectory(destino) {
  try {
    return (awaitStat(destino)).isDirectory();
  } catch {
    return false;
  }
}

function awaitStat(destino) {
  // síncrono deliberadamente: las fixtures temporales son pequeñas y aisladas.
  return (requireFsStatSync)(destino);
}

import { statSync as requireFsStatSync } from "node:fs";

test("lee estrictamente la primera columna y exige cada destino salvo excepciones exactas", () => {
  const mapa = readFileSync(path.join(RAIZ, MAPA), "utf8");
  const rutas = extraerCarpetas(mapa);
  assert.ok(rutas.includes("core/agents/"));
  assert.ok(EXCEPCIONES.has("harness/") && EXCEPCIONES.has("runtime/"));
  comprobarEstructura(RAIZ, mapa);
});

test("un destino requerido ausente falla nombrando la ruta", () => {
  const raiz = mkdtempSync(path.join(os.tmpdir(), "kit-estructura-"));
  try {
    const mapa = "| Carpeta de destino | Estado |\n| --- | --- |\n| `core/agents/` | Existe |\n";
    assert.throws(() => comprobarEstructura(raiz, mapa), /falta carpeta exigida.*core\/agents\//);
    mkdirSync(path.join(raiz, "core/agents"), { recursive: true });
    assert.doesNotThrow(() => comprobarEstructura(raiz, mapa));
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test("mapa ausente, vacío, ilegible o tabla sin filas falla", () => {
  for (const mapa of ["", "texto sin tabla", "| Carpeta de destino | Estado |\n| --- | --- |\n"]) {
    assert.throws(() => extraerCarpetas(mapa), /mapa|tabla/i);
  }
  const raiz = mkdtempSync(path.join(os.tmpdir(), "kit-estructura-"));
  try {
    assert.throws(() => readFileSync(path.join(raiz, MAPA), "utf8"), /ENOENT/);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});
