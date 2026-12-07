// Diagnóstico por herramienta (P14, A3): el doctor revisa Claude Code, Codex y Pi, y dice «no instalada» cuando falta una.
// Cada prueba arma su HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales; nunca usa los reales del usuario.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { DOCTOR, RAIZ, correr, limpiar, temporal } from "./ayudas.mjs";
import { huellasDeArbol } from "../../runtime/doctor/herramientas.mjs";

after(limpiar);

const INSTALADOR = path.join(RAIZ, "install.sh");

// Entorno aislado: HOME, CODEX_HOME y PI_CODING_AGENT_DIR dentro de temporales.
function entorno(home, { codex, pi } = {}) {
  const env = { ...process.env, HOME: home, CODEX_HOME: codex ?? path.join(home, ".codex"), PI_CODING_AGENT_DIR: pi ?? path.join(home, ".pi", "agent") };
  delete env.FLUCASTR_MODELOS;
  return env;
}

// Instala con las tres herramientas (con sus carpetas) o solo con Claude Code (`solo: true`).
function instalar({ copia = false, solo = false, codex } = {}) {
  const base = temporal("doctor-herr-");
  const home = path.join(base, "home");
  const proyecto = path.join(base, "proyecto");
  const env = entorno(home, { codex });
  mkdirSync(path.join(home, ".claude"), { recursive: true });
  mkdirSync(proyecto, { recursive: true });
  if (!solo) for (const d of [env.CODEX_HOME, env.PI_CODING_AGENT_DIR]) mkdirSync(d, { recursive: true });
  writeFileSync(path.join(proyecto, "AGENTS.md"), "# Proyecto de prueba\n\n- Comprobación rápida: `./verify --help`\n");
  writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  const args = [INSTALADOR, ...(copia ? ["--copy"] : []), ...(solo ? ["--only", "claude"] : []), "--project", proyecto];
  const r = correr("bash", args, env, RAIZ);
  assert.equal(r.status, 0, `install.sh falló: ${r.stderr}`);
  return { home, proyecto, env };
}

function doctor(c) {
  return correr(process.execPath, [DOCTOR, c.proyecto], c.env, RAIZ);
}

test("A3 sana: con las tres herramientas instaladas, el informe da sana por herramienta, sale 0 y cabe en 40 líneas", () => {
  const c = instalar();
  const r = doctor(c);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /OK\s+proyecto: instalación sana/);
  assert.match(r.stdout, /OK\s+Codex: instalación sana/);
  assert.match(r.stdout, /OK\s+Pi: instalación sana/);
  assert.ok(r.stdout.trimEnd().split("\n").length <= 40, "el informe cabe en 40 líneas");
});

test("A3 no instalada: sin carpetas de Codex ni de Pi, el informe dice «Codex: no instalada» y «Pi: no instalada» y sale 0", () => {
  const c = instalar({ solo: true });
  const r = doctor(c);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Codex: no instalada/);
  assert.match(r.stdout, /Pi: no instalada/);
});

test("A3 FALTANTE: falta un agente de Codex y el hallazgo lo nombra con su ruta, sale 1", () => {
  const c = instalar();
  rmSync(path.join(c.env.CODEX_HOME, "agents", "planner.toml"));
  const r = doctor(c);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FALTANTE\s+Codex: falta archivo en ~\/\.codex\/agents\/planner\.toml/);
});

test("A3 ROTO: un enlace de skill de Pi a un destino que no existe sale ROTO con Pi, sale 1", () => {
  const c = instalar();
  const enlace = path.join(c.home, ".pi", "agent", "skills", "doctor");
  rmSync(enlace);
  symlinkSync(path.join(c.home, "no-existe"), enlace);
  const r = doctor(c);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /ROTO\s+Pi: enlace: apunta a .*no-existe, que no existe/);
});

test("A3 EDITADO: la compactación de Pi que cambió la persona sale EDITADO con Pi y sale 3", () => {
  const c = instalar();
  const ajustes = path.join(c.home, ".pi", "agent", "settings.json");
  const j = JSON.parse(readFileSync(ajustes, "utf8"));
  j.compaction.modelOverrides["openai/gpt-6.1-sol"].reserveTokens = 50000;
  writeFileSync(ajustes, `${JSON.stringify(j, null, 2)}\n`);
  const r = doctor(c);
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /EDITADO\s+Pi: compactación automática/);
});

test("A3 descarga: una copia de skill de Codex borrada sale FALTANTE con Codex", () => {
  const c = instalar({ copia: true });
  const copia = path.join(c.home, ".agents", "skills", "doctor");
  assert.ok(existsSync(copia), "install.sh --copy dejó la copia de Codex");
  rmSync(copia, { recursive: true, force: true });
  const r = doctor(c);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /FALTANTE\s+Codex: falta copia de skill en ~\/\.agents\/skills\/doctor/);
});

test("A3 CODEX_HOME propio: el hallazgo nombra la carpeta de esa variable, no ~/.codex", () => {
  const codex = path.join(temporal("doctor-herr-codex-"), "otro-codex");
  const c = instalar({ codex });
  rmSync(path.join(codex, "agents", "builder.toml"));
  const r = doctor(c);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(r.stdout.includes(`Codex: falta archivo en ${codex}/agents/builder.toml`), r.stdout);
});

test("A6 aviso: con el kit solo en Claude y la carpeta de Codex presente, avisa «presente sin el kit», sin hallazgo, y sale 0", () => {
  const c = instalar({ solo: true });
  mkdirSync(c.env.CODEX_HOME, { recursive: true });
  const r = doctor(c);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Codex: presente sin el kit \(instalar: bash install\.sh\)/);
  assert.doesNotMatch(r.stdout, /Codex: no instalada/);
  assert.doesNotMatch(r.stdout, /^(FALTANTE|ROTO|EDITADO|SIN VERSIÓN)/m);
});

test("A6 aviso de Pi: con la carpeta de Pi presente y sin el kit, avisa «presente sin el kit» y sale 0", () => {
  const c = instalar({ solo: true });
  mkdirSync(c.env.PI_CODING_AGENT_DIR, { recursive: true });
  const r = doctor(c);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Pi: presente sin el kit \(instalar: bash install\.sh\)/);
  assert.doesNotMatch(r.stdout, /Pi: no instalada/);
});

test("A6 --fix: con Codex presente sin el kit, no lo instala ni escribe en su carpeta", () => {
  const c = instalar({ solo: true });
  mkdirSync(c.env.CODEX_HOME, { recursive: true });
  writeFileSync(path.join(c.env.CODEX_HOME, "config.toml"), "# configuración propia\n");
  const antes = huellasDeArbol(c.env.CODEX_HOME);
  const r = correr(process.execPath, [DOCTOR, c.proyecto, "--fix"], c.env, RAIZ);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(huellasDeArbol(c.env.CODEX_HOME), antes, "--fix no cambió la carpeta de Codex");
  assert.equal(existsSync(path.join(c.env.CODEX_HOME, "agents")), false, "--fix no instaló agentes de Codex");
});
