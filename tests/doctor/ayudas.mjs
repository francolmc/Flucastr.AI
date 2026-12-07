// Ayudas de las pruebas del doctor: arman una instalación real con install.sh en un HOME y un proyecto temporales.
// Nunca tocan el HOME real ni el proyecto del kit. Cada archivo de prueba llama a `limpiar` en su `after`.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

export const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
export const DOCTOR = path.join(RAIZ, "runtime", "kit-doctor.mjs");
const INSTALADOR = path.join(RAIZ, "install.sh");
const TEMPORALES = [];

export function temporal(prefijo) {
  const d = mkdtempSync(path.join(os.tmpdir(), prefijo));
  TEMPORALES.push(d);
  return d;
}

export function limpiar() {
  for (const d of TEMPORALES) rmSync(d, { recursive: true, force: true });
}
after(limpiar);

// Entorno con HOME, CODEX_HOME y PI_CODING_AGENT_DIR dentro de `home`: nunca toca ~/.codex ni ~/.pi reales.
export function entornoAislado(home) {
  return { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi", "agent") };
}

export function correr(comando, args, env, cwd) {
  return spawnSyncSeguro(comando, args, { encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024, cwd, env, stdio: ["ignore", "pipe", "pipe"] });
}

export function instalar(home, proyecto) {
  const r = correr("bash", [INSTALADOR, "--only", "claude", "--project", proyecto], entornoAislado(home), RAIZ);
  assert.equal(r.status, 0, `install.sh falló: ${r.stderr}`);
}

// Proyecto con AGENTS.md y verify, instalado de verdad. `repos` declara subcarpetas que también se instalan.
export function caso({ repos } = {}) {
  const base = temporal("doctor-");
  const home = path.join(base, "home");
  const proyecto = path.join(base, "proyecto");
  mkdirSync(path.join(home, ".claude"), { recursive: true });
  mkdirSync(proyecto);
  const agentes = `# Proyecto de prueba\n\n- Comprobación rápida: \`./verify --help\`\n${repos ? `\nrepos: [${repos.join(", ")}]\n` : ""}`;
  writeFileSync(path.join(proyecto, "AGENTS.md"), agentes);
  writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  for (const r of repos ?? []) {
    mkdirSync(path.join(proyecto, r));
    writeFileSync(path.join(proyecto, r, "AGENTS.md"), `# ${r}\n\n- Comprobación rápida: \`./verify\`\n`);
    writeFileSync(path.join(proyecto, r, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
    instalar(home, path.join(proyecto, r));
  }
  if (!repos) instalar(home, proyecto);
  return { home, proyecto, ajustes: path.join(proyecto, ".claude", "settings.local.json"), marca: path.join(proyecto, ".claude", "flucastr.lock.json") };
}

// Corre el doctor con el HOME del caso. Devuelve código, salida y líneas de la salida.
export function doctor(c, args = []) {
  const r = correr(process.execPath, [DOCTOR, ...args], entornoAislado(c.home), RAIZ);
  return { codigo: r.status, salida: r.stdout ?? "", error: r.stderr ?? "", lineas: (r.stdout ?? "").trimEnd().split("\n") };
}

export function leerJson(ruta) {
  return JSON.parse(readFileSync(ruta, "utf8"));
}
export function escribirJson(ruta, valor) {
  writeFileSync(ruta, `${JSON.stringify(valor, null, 2)}\n`);
}
export const hashValor = (texto) => createHash("sha256").update(texto).digest("hex").slice(0, 16);

// Contenido de todos los archivos de un árbol: para comprobar que el doctor no escribió nada.
export function fotografia(dir) {
  const out = {};
  const recorrer = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) recorrer(p);
      else out[path.relative(dir, p)] = readFileSync(p, "utf8");
    }
  };
  recorrer(dir);
  return out;
}

