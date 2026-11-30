// Flujo de aceptación «structure»: envuelve las pruebas estructurales A1/A2.
// Corre una vez la suite nueva, sin editar las suites existentes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { fileURLToPath } from "node:url";

const SUITE = fileURLToPath(new URL("../structure/", import.meta.url));
const RAIZ = fileURLToPath(new URL("../..", import.meta.url));

test("structure: las comprobaciones de estructura y wrappers pasan", () => {
  const r = spawnSyncSeguro(process.execPath, ["--test", SUITE], { cwd: RAIZ, encoding: "utf8", timeout: 300000 });
  const salida = `${r.stdout ?? ""}${r.stderr ?? ""}`.split("\n");
  const cola = salida.slice(-40).join("\n");
  assert.equal(
    r.status,
    0,
    `flujo structure falló (exit ${r.status ?? r.signal}):\n${cola}`,
  );
});
