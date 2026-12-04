import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const raiz = fileURLToPath(new URL("../..", import.meta.url));
const kit = join(raiz, "scripts/kit");
const secreto = "NO-MOSTRAR-CONTENIDO-DEL-TEST";

function caso(contenido, args = ["piso", "--herramienta", "pi"], archivo = true) {
  const dir = mkdtempSync(join(tmpdir(), "piso-kit-"));
  try {
    const ruta = join(dir, "sesion.jsonl");
    if (archivo) writeFileSync(ruta, contenido);
    const r = spawnSyncSeguro(kit, args, {
      cwd: raiz, env: { ...process.env, PI_SESSION_FILE: ruta },
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 10000,
    });
    assert.ok(!`${r.stdout}${r.stderr}`.includes(secreto));
    assert.ok(!`${r.stdout}${r.stderr}`.includes(ruta));
    return r;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const assistant = (usage) => JSON.stringify({ type: "message", message: { role: "assistant", content: secreto, usage } });

test("primera respuesta, suma de entrada y caché, sin output", () => {
  const datos = [JSON.stringify({ type: "message", message: { role: "user", content: secreto } }), assistant({ input: 100, cacheRead: 20, cacheWrite: 5, output: 99 }), assistant({ input: 999, cacheRead: 0, cacheWrite: 0 })].join("\n");
  const r = caso(datos);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), "piso de arranque aproximado: 125");
  assert.equal(r.stderr, "");
});

test("rechaza errores sin exponer el contenido o la ruta", () => {
  for (const [contenido, existe] of [["", false], [secreto, true], ["", true], [assistant({ input: 0, cacheRead: 0, cacheWrite: 0 }), true], [assistant({ input: -1, cacheRead: 20, cacheWrite: 0 }), true], [assistant({ input: 1, cacheRead: "2", cacheWrite: 0 }), true], [[assistant(null), assistant({ input: 4, cacheRead: 0, cacheWrite: 0 })].join("\n"), true]]) {
    const r = caso(contenido, undefined, existe);
    assert.notEqual(r.status, 0);
    assert.equal(r.stdout, "");
    assert.ok(r.stderr.trim().length > 0);
  }
});

test("rechaza una sesión no disponible en el entorno", () => {
  const env = { ...process.env };
  delete env.PI_SESSION_FILE;
  const r = spawnSyncSeguro(kit, ["piso", "--herramienta", "pi"], {
    cwd: raiz, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 10000,
  });
  assert.notEqual(r.status, 0);
  assert.equal(r.stdout, "");
  assert.match(r.stderr, /falta la sesión/);
});

test("rechaza argumentos o herramienta desconocidos", () => {
  for (const args of [["piso"], ["piso", "--herramienta", "codex"], ["piso", "--herramienta", "pi", "extra"]]) {
    const r = caso(assistant({ input: 1, cacheRead: 0, cacheWrite: 0 }), args);
    assert.notEqual(r.status, 0);
    assert.equal(r.stdout, "");
    assert.ok(r.stderr.trim().length > 0);
  }
});
