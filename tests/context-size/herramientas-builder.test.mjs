// A1 (builder-ligero): el builder de Claude Code declara solo las herramientas que usa; el planner de Claude
// y el builder de Pi no declaran `tools:`. Copia builder.md y planner.md a un directorio temporal, genera con el
// resolver real (`agente-claude` y `agente-pi`) y compara la cabecera. No instala nada ni toca el HOME.

import assert from "node:assert/strict";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const resolverJs = join(raiz, "scripts", "resolver.mjs");
const LINEA_HERRAMIENTAS_BUILDER = "tools: Bash, Read, Edit, Write, Monitor, TaskStop";

// Copia el agente real a un directorio temporal (con su nombre) y devuelve la salida del resolver.
function generado(agente, orden) {
  const dir = mkdtempSync(join(tmpdir(), "builder-ligero-"));
  try {
    const archivo = join(dir, `${agente}.md`);
    copyFileSync(join(raiz, "core", "agents", `${agente}.md`), archivo);
    const r = spawnSyncSeguro(process.execPath, [resolverJs, orden, archivo], { cwd: raiz, encoding: "utf8" });
    assert.equal(r.status, 0, `resolver ${orden} sale ${r.status}: ${r.stderr}`);
    return r.stdout;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("herramientas declaradas por agente (A1)", () => {
  test("builder de Claude Code declara la lista cerrada de herramientas", () => {
    const salida = generado("builder", "agente-claude");
    assert.match(salida, /^tools: Bash, Read, Edit, Write, Monitor, TaskStop$/m, "falta la línea exacta de tools");
    assert.equal(salida.split(LINEA_HERRAMIENTAS_BUILDER).length - 1, 1, "la línea de tools aparece más de una vez");
  });

  test("planner de Claude Code no declara tools", () => {
    const salida = generado("planner", "agente-claude");
    assert.doesNotMatch(salida, /^tools:/m, "agente-claude del planner declara tools");
  });

  test("builder de Pi no declara tools", () => {
    const salida = generado("builder", "agente-pi");
    assert.doesNotMatch(salida, /^tools:/m, "agente-pi del builder declara tools");
  });
});
