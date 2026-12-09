import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

// A4: el hook de fallos se instala en settings.local.json del proyecto, sin duplicarse, y se quita sin tocar lo ajeno.
const INSTALA = fileURLToPath(new URL("../../adapters/claude-code/install-fallo-hook.sh", import.meta.url));
const MARCA = "fallo-hook.mjs";

function aislado(t) {
  const base = mkdtempSync(join(tmpdir(), "registro instalacion "));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const home = join(base, "home");
  const proyecto = join(base, "proyecto");
  mkdirSync(home, { recursive: true });
  mkdirSync(proyecto, { recursive: true });
  const entorno = { ...process.env, HOME: home, CODEX_HOME: join(home, ".codex"), PI_CODING_AGENT_DIR: join(home, ".pi") };
  return { proyecto, ajustes: join(proyecto, ".claude", "settings.local.json"), entorno };
}

function accion(ctx, nombre) {
  return spawnSyncSeguro("bash", [INSTALA, nombre, ctx.proyecto], { encoding: "utf8", env: ctx.entorno, timeout: 30000 });
}

function leer(ctx) {
  return JSON.parse(readFileSync(ctx.ajustes, "utf8"));
}

function entradasMarcadas(config) {
  const lista = config.hooks?.PostToolUseFailure ?? [];
  return lista.filter(e => (e.hooks ?? []).some(h => typeof h.command === "string" && h.command.includes(MARCA)));
}

test("A4: instalar fija una entrada PostToolUseFailure con matcher Bash", t => {
  const ctx = aislado(t);
  const r = accion(ctx, "instalar");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "fijado");
  const entradas = entradasMarcadas(leer(ctx));
  assert.equal(entradas.length, 1);
  assert.equal(entradas[0].matcher, "Bash");
});

test("A4: reinstalar no duplica la entrada", t => {
  const ctx = aislado(t);
  accion(ctx, "instalar");
  const r = accion(ctx, "instalar");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "ya-estaba");
  assert.equal(entradasMarcadas(leer(ctx)).length, 1);
  assert.equal(accion(ctx, "comprobar").stdout.trim(), "instalado");
});

test("A4: quitar deja ninguna entrada marcada y comprobar lo confirma", t => {
  const ctx = aislado(t);
  accion(ctx, "instalar");
  const r = accion(ctx, "quitar");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "quitado");
  assert.equal(entradasMarcadas(leer(ctx)).length, 0);
  assert.equal(accion(ctx, "comprobar").stdout.trim(), "ausente");
  assert.equal(accion(ctx, "quitar").stdout.trim(), "omitido");
});

test("A4: instalar y quitar conservan los hooks ajenos del proyecto", t => {
  const ctx = aislado(t);
  mkdirSync(join(ctx.proyecto, ".claude"), { recursive: true });
  const ajeno = { matcher: "Bash", hooks: [{ type: "command", command: "echo ajeno" }] };
  writeFileSync(ctx.ajustes, JSON.stringify({ permisos: { x: 1 }, hooks: { PostToolUseFailure: [ajeno] } }));
  assert.equal(accion(ctx, "instalar").status, 0);
  assert.equal(accion(ctx, "quitar").status, 0);
  const config = leer(ctx);
  assert.deepEqual(config.permisos, { x: 1 });
  assert.deepEqual(config.hooks.PostToolUseFailure, [ajeno]);
});

test("A4: un settings.local.json que no es JSON no se toca", t => {
  const ctx = aislado(t);
  mkdirSync(join(ctx.proyecto, ".claude"), { recursive: true });
  writeFileSync(ctx.ajustes, "{no es json");
  const r = accion(ctx, "instalar");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no es JSON válido/);
  assert.equal(readFileSync(ctx.ajustes, "utf8"), "{no es json");
});

test("A4: comprobar sin ajustes informa ausente y no crea el archivo", t => {
  const ctx = aislado(t);
  const r = accion(ctx, "comprobar");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "ausente");
  assert.equal(existsSync(ctx.ajustes), false);
});
