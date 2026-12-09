import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { registrar } from "../../tools/registro/eventos.mjs";

const KIT = fileURLToPath(new URL("../..", import.meta.url));
const HOOK = join(KIT, "scripts/permissions-hook.mjs");
const TOKEN = "abcdefghijklmnopqrstuvwxyz0123456789";
const UN_MEGA = 1024 * 1024;

function proyecto(t) {
  const raiz = mkdtempSync(join(tmpdir(), "registro eventos "));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  return raiz;
}

function decidir(raiz, entrada) {
  return spawnSyncSeguro(process.execPath, [HOOK, "decision", "--project", raiz], {
    cwd: raiz,
    input: JSON.stringify(entrada),
    encoding: "utf8",
    timeout: 10000,
  });
}

function bash(command) {
  return { tool_name: "Bash", tool_input: { command } };
}

function eventos(raiz) {
  const ruta = join(raiz, ".flucastr", "logs", "eventos.jsonl");
  if (!existsSync(ruta)) return [];
  return readFileSync(ruta, "utf8").split("\n").filter(Boolean).map(linea => JSON.parse(linea));
}

test("A1: un deny del hook anexa un evento con cmd, primer_comando y motivo", t => {
  const raiz = proyecto(t);
  const r = decidir(raiz, bash("git push origin x"));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "deny");
  const registro = eventos(raiz);
  assert.equal(registro.length, 1);
  const [e] = registro;
  assert.equal(e.evento, "deny");
  assert.equal(e.primer_comando, "git");
  assert.equal(e.cmd, "git push origin x");
  assert.equal(typeof e.motivo, "string");
  assert.ok(e.motivo.length > 0);
  assert.ok(!Number.isNaN(Date.parse(e.ts)), "ts debe ser una fecha");
});

test("A1: un ask del hook anexa un evento ask", t => {
  const raiz = proyecto(t);
  const r = decidir(raiz, { tool_name: "Bash", tool_input: {} });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask");
  const [e] = eventos(raiz);
  assert.equal(e.evento, "ask");
});

test("A1: el cmd se redacta y se acota a 200 caracteres", t => {
  const raiz = proyecto(t);
  decidir(raiz, bash(`git push origin x Authorization: Bearer ${TOKEN}`));
  const [redactado] = eventos(raiz);
  assert.ok(!redactado.cmd.includes(TOKEN), "el token no debe quedar en el registro");
  assert.ok(redactado.cmd.includes("[redactado]"));

  decidir(raiz, bash(`git push origin ${"a".repeat(500)}`));
  const largo = eventos(raiz)[1];
  assert.ok(largo.cmd.length <= 200, `cmd de ${largo.cmd.length} caracteres`);
});

test("A1: un comando sin decisión del hook no se registra", t => {
  const raiz = proyecto(t);
  const r = decidir(raiz, bash("ls"));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "");
  assert.deepEqual(eventos(raiz), []);
});

test("A1: al superar 1 MB el registro rota a eventos.1.jsonl", t => {
  const raiz = proyecto(t);
  const carpeta = join(raiz, ".flucastr", "logs");
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(join(carpeta, "eventos.jsonl"), "x".repeat(UN_MEGA + 10) + "\n");
  assert.equal(registrar(raiz, { evento: "deny", cmd: "git push", motivo: "m" }), true);
  assert.ok(statSync(join(carpeta, "eventos.1.jsonl")).size > UN_MEGA);
  const actual = eventos(raiz);
  assert.equal(actual.length, 1);
  assert.equal(actual[0].cmd, "git push");
});

test("A1: por debajo de 1 MB no hay rotación", t => {
  const raiz = proyecto(t);
  registrar(raiz, { evento: "deny", cmd: "git push", motivo: "m" });
  registrar(raiz, { evento: "deny", cmd: "git merge", motivo: "m" });
  assert.equal(existsSync(join(raiz, ".flucastr", "logs", "eventos.1.jsonl")), false);
  assert.equal(eventos(raiz).length, 2);
});

test("A2: una ruta no escribible no altera stdout ni exit del hook", t => {
  const libre = decidir(proyecto(t), bash("git push origin x"));
  const raiz = proyecto(t);
  writeFileSync(join(raiz, ".flucastr"), "no es carpeta\n");
  const r = decidir(raiz, bash("git push origin x"));
  assert.equal(libre.status, 0, libre.stderr);
  assert.equal(r.status, libre.status);
  assert.equal(r.stdout, libre.stdout);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "deny");
});

test("A2: registrar nunca lanza y devuelve false si no puede escribir", t => {
  const raiz = proyecto(t);
  writeFileSync(join(raiz, ".flucastr"), "no es carpeta\n");
  assert.doesNotThrow(() => registrar(raiz, { evento: "deny", cmd: "git push", motivo: "m" }));
  assert.equal(registrar(raiz, { evento: "deny", cmd: "git push", motivo: "m" }), false);
});
