// Comandos que el kit imprime (A4): desde un proyecto y una copia del kit con espacios en la ruta, el «Siguiente:»
// de preflight, el error de sello de kit-run, el comando_pendiente del registro y la línea «Kit root:» del prompt
// llevan la ruta completa entre comillas; el comando de preflight impreso, ejecutado en el proyecto, sella.
// Sin modelos ni red: un codex falso escribe EPERM y sale 1 (fallo de sandbox, no se relanza).
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const INSTALADOR_REMOTO = path.join(RAIZ, "install-remote.sh");

function extraerFuncion(texto, nombre) {
  const lineas = texto.split("\n");
  const inicio = lineas.findIndex(l => l.startsWith(`${nombre}() {`));
  if (inicio === -1) throw new Error(`no encuentro ${nombre}() en install-remote.sh`);
  const fin = lineas.findIndex((l, i) => i > inicio && l === "}");
  if (fin === -1) throw new Error(`${nombre} no cierra en columna 0`);
  return lineas.slice(inicio, fin + 1).join("\n");
}

function correrSeguro(comando, args, opciones = {}) {
  return spawnSyncSeguro(comando, args, { encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024, ...opciones });
}

// Copia del kit en <base>/mi kit (con espacios) mediante copiar_permitidas de install-remote.sh.
function prepararCopia(base) {
  const funcion = extraerFuncion(readFileSync(INSTALADOR_REMOTO, "utf8"), "copiar_permitidas");
  const script = path.join(base, "copiar.sh");
  writeFileSync(script, `#!/usr/bin/env bash\nset -euo pipefail\n${funcion}\ncopiar_permitidas "$1" "$2"\n`);
  const destino = path.join(base, "mi kit");
  mkdirSync(destino, { recursive: true });
  const r = correrSeguro("bash", [script, RAIZ, destino]);
  assert.equal(r.status, 0, `copiar_permitidas falló: ${r.stderr}`);
  return destino;
}

// HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales; PATH con un codex falso que escribe EPERM y sale 1.
function entorno(base, bin) {
  const home = path.join(base, "home");
  mkdirSync(home, { recursive: true });
  return { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi"), FLUCASTR_ORIGEN: "", PATH: `${bin}${path.delimiter}${process.env.PATH}` };
}

function prepararCaso() {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-impresos-"));
  try {
    return armarCaso(base);
  } catch (error) {
    rmSync(base, { recursive: true, force: true });
    throw error;
  }
}

function armarCaso(base) {
  const kit = prepararCopia(base);
  const bin = path.join(base, "bin");
  mkdirSync(bin, { recursive: true });
  // El codex falso guarda el prompt que recibe por stdin y falla con EPERM (causa de sandbox).
  const codex = path.join(bin, "codex");
  writeFileSync(codex, `#!/bin/sh\ncat > "${path.join(base, "prompt.txt")}"\necho "EPERM: operation not permitted" >&2\nexit 1\n`);
  chmodSync(codex, 0o755);
  const proyecto = path.join(base, "mi proyecto");
  mkdirSync(path.join(proyecto, "changes", "demo"), { recursive: true });
  mkdirSync(path.join(proyecto, "src"), { recursive: true });
  writeFileSync(path.join(proyecto, "src", "demo.js"), "x = 1\n");
  // Plan válido para review-plan (sin avisos): así el «Siguiente» de preflight es el del sello.
  writeFileSync(path.join(proyecto, "changes", "demo", "plan.md"), [
    "---", "status: approved", "format: 2", "branch: fix/demo", "base: main", "repos: [.]", "executor: builder", "segment: 1", "continuity: continuous", "---", "",
    "# Demo", "", "## Goal", "", "Guardar el cambio de demo.", "", "## Scope", "", "Cambiar solo `src/demo.js`.", "",
    "## Verification", "", "- Check: `node --check src/demo.js`; exit 0.", "",
    "## Steps", "", "### Segment 1 — Story: guardar el cambio", "As a user I want to save the change so that I keep my work.", "Dependencies: none.",
    "Scope: `src/demo.js`.", "Files: `src/demo.js`",
    "WHEN I save the change THEN it is available when I come back (A1).", "Acceptance:",
    "- A1: the change is saved; check `node --check src/demo.js`; exit 0.",
    "TODO:", "- [ ] Update `src/demo.js` (A1). Check: `node --check src/demo.js`; exit 0.",
    "Segment verification: `node --check src/demo.js` — level 1; exit 0; covers A1.",
    "Handoff: use the agreed base and return the evidence for A1.", "",
  ].join("\n"));
  return { base, kit, proyecto, bin, env: entorno(base, bin) };
}

const reales = (c) => ({ kit: realpathSync(c.kit), proyecto: realpathSync(c.proyecto) });

test("A4: el Siguiente de preflight lleva la ruta del kit entre comillas, y el comando impreso sella en el proyecto", () => {
  const c = prepararCaso();
  try {
    const { kit } = reales(c);
    const r = correrSeguro(process.execPath, [path.join(c.kit, "scripts", "kit-preflight.mjs"), "changes/demo/plan.md"], { cwd: c.proyecto, env: c.env });
    const texto = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    assert.ok(texto.includes(`node "${kit}/scripts/kit-preflight.mjs" sellar`), `Siguiente sin ruta entre comillas: ${texto.slice(-600)}`);
    const sellar = correrSeguro("node", [path.join(kit, "scripts", "kit-preflight.mjs"), "sellar", "changes/demo/plan.md"], { cwd: c.proyecto, env: c.env });
    assert.equal(sellar.status, 0, `sellar salió ${sellar.status}: ${sellar.stderr}${sellar.stdout}`);
    assert.match(readFileSync(path.join(c.proyecto, "changes", "demo", "plan.md"), "utf8"), /approved_hash:/, "el plan debe quedar sellado");
  } finally {
    rmSync(c.base, { recursive: true, force: true });
  }
});

test("A4: el error de sello de kit-run imprime el comando con la ruta del kit entre comillas", () => {
  const c = prepararCaso();
  try {
    const { kit } = reales(c);
    const sellar = correrSeguro("node", [path.join(kit, "scripts", "kit-preflight.mjs"), "sellar", "changes/demo/plan.md"], { cwd: c.proyecto, env: c.env });
    assert.equal(sellar.status, 0, `sellar salió ${sellar.status}: ${sellar.stderr}${sellar.stdout}`);
    const plan = path.join(c.proyecto, "changes", "demo", "plan.md");
    writeFileSync(plan, `${readFileSync(plan, "utf8")}\nCambio después de sellar.\n`);
    const r = correrSeguro("node", [path.join(kit, "runtime", "kit-run.mjs"), "changes/demo/plan.md"], { cwd: c.proyecto, env: c.env });
    assert.equal(r.status, 2, `kit-run salió ${r.status}: ${r.stderr}`);
    assert.ok(r.stderr.includes(`node "${kit}/scripts/kit-preflight.mjs" sellar changes/demo/plan.md`), `error de sello sin ruta entre comillas: ${r.stderr}`);
  } finally {
    rmSync(c.base, { recursive: true, force: true });
  }
});

test("A4: kit-run con fallo de sandbox guarda comando_pendiente con --root entre comillas y el prompt lleva Kit root entre comillas", () => {
  const c = prepararCaso();
  try {
    const { kit, proyecto } = reales(c);
    correrSeguro("node", [path.join(kit, "scripts", "kit-preflight.mjs"), "sellar", "changes/demo/plan.md"], { cwd: c.proyecto, env: c.env });
    correrSeguro("node", [path.join(kit, "runtime", "kit-run.mjs"), "changes/demo/plan.md"], { cwd: c.proyecto, env: c.env, timeout: 300_000 });
    const registro = path.join(c.proyecto, "changes", "demo", "runs.jsonl");
    assert.ok(existsSync(registro), "kit-run debe dejar runs.jsonl en el proyecto");
    const filas = readFileSync(registro, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
    const pendiente = filas.map((f) => f.comando_pendiente).find((v) => typeof v === "string");
    assert.equal(pendiente, `"${kit}/scripts/kit" run --root "${proyecto}" changes/demo/plan.md`, `comando_pendiente: ${pendiente}`);
    const prompt = readFileSync(path.join(c.base, "prompt.txt"), "utf8");
    assert.ok(prompt.split("\n").includes(`Kit root: "${kit}". Where the skill says \`node scripts/<x>\`, run \`node "${kit}/scripts/<x>"\`.`), "la línea Kit root debe llevar la ruta entre comillas");
  } finally {
    rmSync(c.base, { recursive: true, force: true });
  }
});
