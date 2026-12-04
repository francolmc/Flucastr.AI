import assert from "node:assert/strict";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const PROGRAMA = join(raiz, "tools", "resolver", "piso-pi.mjs");
const temporales = [];

function sesion(lineas) {
  const dir = mkdtempSync(join(tmpdir(), "piso-pi-"));
  temporales.push(dir);
  const archivo = join(dir, "sesion.jsonl");
  writeFileSync(archivo, lineas);
  return archivo;
}

after(() => {
  for (const dir of temporales) rmSync(dir, { recursive: true, force: true });
});

function ejecutar(archivo, args = ["--herramienta", "pi"]) {
  const env = { ...process.env, PI_SESSION_FILE: archivo };
  return spawnSyncSeguro("node", [PROGRAMA, ...args], {
    cwd: raiz,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 60000,
  });
}

const assistant = usage => JSON.stringify({ type: "message", message: { role: "assistant", usage, content: [{ type: "text", text: "contenido privado" }] } });

test("suma el uso de entrada de la primera respuesta asistente y no expone contenido ni salida", () => {
  const archivo = sesion(`${JSON.stringify({ type: "session" })}\n${assistant({ input: 100, cacheRead: 20, cacheWrite: 5, output: 999 })}\n${assistant({ input: 800 })}\n`);
  const r = ejecutar(archivo);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "piso de arranque aproximado: 125\n");
  assert.equal(r.stderr, "");
  assert.ok(!r.stdout.includes("contenido privado"));
});

test("una primera respuesta asistente inválida no permite usar otra posterior", () => {
  const archivo = sesion(`${assistant({ input: "secreto", cacheRead: 0, cacheWrite: 0 })}\n${assistant({ input: 100, cacheRead: 20, cacheWrite: 5 })}\n`);
  const r = ejecutar(archivo);
  assert.notEqual(r.status, 0);
  assert.equal(r.stdout, "");
  assert.match(r.stderr, /uso de entrada inválido/);
  assert.ok(!r.stderr.includes("secreto") && !r.stderr.includes(archivo));
});

test("ausencia de sesión, JSON inválido y ausencia de respuesta válida dan errores sin filtrar datos", () => {
  const ausente = ejecutar(join(tmpdir(), "no-existe-piso-pi.jsonl"));
  assert.notEqual(ausente.status, 0);
  assert.equal(ausente.stdout, "");
  assert.match(ausente.stderr, /no se encontró una sesión Pi/);

  const corrupta = ejecutar(sesion('{"message":\nRUTA_PRIVADA'));
  assert.notEqual(corrupta.status, 0);
  assert.equal(corrupta.stdout, "");
  assert.match(corrupta.stderr, /sesión Pi inválida/);
  assert.ok(!corrupta.stderr.includes("RUTA_PRIVADA") && !corrupta.stderr.includes("piso-pi-"));

  const sinRespuesta = ejecutar(sesion(`${JSON.stringify({ type: "message", message: { role: "user", content: "privado" } })}\n`));
  assert.notEqual(sinRespuesta.status, 0);
  assert.equal(sinRespuesta.stdout, "");
  assert.match(sinRespuesta.stderr, /no se encontró una primera respuesta/);
  assert.ok(!sinRespuesta.stderr.includes("privado"));
});
