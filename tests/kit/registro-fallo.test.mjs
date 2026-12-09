import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

// A3: el hook de fallos de Bash anexa un evento `fallo` redactado y truncado. Nunca bloquea.
const HOOK = fileURLToPath(new URL("../../adapters/claude-code/fallo-hook.mjs", import.meta.url));
const TOKEN = "abcdefghijklmnopqrstuvwxyz0123456789";
const UN_MEGA = 1024 * 1024;

function proyecto(t) {
  const raiz = mkdtempSync(join(tmpdir(), "registro fallo "));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  return raiz;
}

function correr(raiz, entrada) {
  const input = typeof entrada === "string" ? entrada : JSON.stringify(entrada);
  return spawnSyncSeguro(process.execPath, [HOOK], { cwd: raiz, input, encoding: "utf8", timeout: 10000 });
}

function fallo(raiz, command, error, extra = {}) {
  return { hook_event_name: "PostToolUseFailure", tool_name: "Bash", tool_input: { command }, tool_use_id: "t1", error, cwd: raiz, ...extra };
}

function eventos(raiz) {
  const ruta = join(raiz, ".flucastr", "logs", "eventos.jsonl");
  if (!existsSync(ruta)) return [];
  return readFileSync(ruta, "utf8").split("\n").filter(Boolean).map(linea => JSON.parse(linea));
}

test("A3: un Bash fallido anexa un evento fallo con cmd y error", t => {
  const raiz = proyecto(t);
  const r = correr(raiz, fallo(raiz, "npm test", "exit status 1"));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "");
  const [e] = eventos(raiz);
  assert.equal(e.evento, "fallo");
  assert.equal(e.primer_comando, "npm");
  assert.equal(e.cmd, "npm test");
  assert.equal(e.error, "exit status 1");
  assert.equal(e.causa, undefined, "sin patrón de sandbox no hay causa");
});

test("A3: un EPERM se marca como causa fuera_sandbox", t => {
  const raiz = proyecto(t);
  const r = correr(raiz, fallo(raiz, "cat /etc/shadow", "EPERM: operation not permitted"));
  assert.equal(r.status, 0, r.stderr);
  const [e] = eventos(raiz);
  assert.equal(e.causa, "fuera_sandbox");
});

test("A3: el error se redacta y se acota a 300 caracteres; cmd a 200", t => {
  const raiz = proyecto(t);
  correr(raiz, fallo(raiz, `curl x Authorization: Bearer ${TOKEN}`, `rechazado ${TOKEN} ${"e".repeat(500)}`));
  const [e] = eventos(raiz);
  assert.ok(!e.error.includes(TOKEN), "el token no debe quedar en error");
  assert.ok(!e.cmd.includes(TOKEN), "el token no debe quedar en cmd");
  assert.ok(e.error.length <= 300, `error de ${e.error.length} caracteres`);
  assert.ok(e.cmd.length <= 200, `cmd de ${e.cmd.length} caracteres`);
});

test("A3: solo registra fallos de Bash", t => {
  const raiz = proyecto(t);
  const r = correr(raiz, { hook_event_name: "PostToolUseFailure", tool_name: "Edit", tool_input: { file_path: "a.mjs" }, error: "EPERM", cwd: raiz });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(eventos(raiz), []);
});

test("A3: stdin inválido sale 0 sin escribir", t => {
  const raiz = proyecto(t);
  const r = correr(raiz, "{no es json");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "");
  assert.deepEqual(eventos(raiz), []);
});

test("A3: stdin enorme sale 0 sin escribir", t => {
  const raiz = proyecto(t);
  const r = correr(raiz, "x".repeat(UN_MEGA + 10));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(eventos(raiz), []);
});
