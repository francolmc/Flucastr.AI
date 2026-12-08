// Raíz del proyecto (A3): kit-run y kit-escalera, sin --root ni --raiz, usan la carpeta actual como raíz del
// proyecto; la opción explícita gana; sin plan en esa carpeta, salen con 2 (run) o 1 (escalera) y «no existe el plan».
// Sin modelos ni red: kit-run se detiene antes de lanzar el builder (plan en draft) y kit-escalera cierra con --resuelto.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const KIT_RUN = path.join(RAIZ, "runtime", "kit-run.mjs");
const KIT_ESCALERA = path.join(RAIZ, "runtime", "kit-escalera.mjs");

function correrSeguro(comando, args, opciones = {}) {
  return spawnSyncSeguro(comando, args, { encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024, ...opciones });
}

// HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales: ningún comando toca la configuración real.
function entornoAislado(base) {
  const home = path.join(base, "home");
  mkdirSync(home, { recursive: true });
  return { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi"), FLUCASTR_ORIGEN: "" };
}

// Proyecto con changes/demo/plan.md en status draft: kit-run se detiene antes de lanzar nada.
function proyectoConPlan(base, nombre) {
  const proyecto = path.join(base, nombre);
  mkdirSync(path.join(proyecto, "changes", "demo"), { recursive: true });
  writeFileSync(path.join(proyecto, "changes", "demo", "plan.md"), [
    "---", "status: draft", "format: 2", "branch: fix/demo", "base: main", "repos: [.]", "executor: builder", "segment: 1", "continuity: continuous", "---", "",
    "# Demo", "", "## Steps", "", "### Segment 1 — Story: demo", "", "TODO:", "- [ ] 1.1 Nada.", "",
  ].join("\n"));
  return proyecto;
}

test("A3: kit-run sin --root usa la carpeta actual: lee el plan del proyecto y avisa de su status", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-raiz-"));
  try {
    const proyecto = proyectoConPlan(base, "mi proyecto");
    const r = correrSeguro(process.execPath, [KIT_RUN, "changes/demo/plan.md"], { cwd: proyecto, env: entornoAislado(base) });
    assert.equal(r.status, 2, `kit-run salió ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, /el plan está en status «draft»/, r.stderr);
    assert.doesNotMatch(r.stderr, /no existe el plan/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("A3: kit-run con --root explícito gana sobre la carpeta actual", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-raiz-"));
  try {
    const proyecto = proyectoConPlan(base, "mi proyecto");
    const otra = path.join(base, "otra carpeta");
    mkdirSync(otra);
    const r = correrSeguro(process.execPath, [KIT_RUN, "changes/demo/plan.md", "--root", proyecto], { cwd: otra, env: entornoAislado(base) });
    assert.equal(r.status, 2, `kit-run salió ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, /el plan está en status «draft»/, r.stderr);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("A3: kit-run sin plan en la carpeta actual sale 2 con «no existe el plan»", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-raiz-"));
  try {
    const vacio = path.join(base, "sin plan");
    mkdirSync(vacio);
    const r = correrSeguro(process.execPath, [KIT_RUN, "changes/demo/plan.md"], { cwd: vacio, env: entornoAislado(base) });
    assert.equal(r.status, 2, `kit-run salió ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, /no existe el plan changes\/demo\/plan\.md/, r.stderr);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("A3: kit-escalera sin --raiz escribe su registro de corridas en la carpeta actual", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-raiz-"));
  try {
    const proyecto = proyectoConPlan(base, "mi proyecto");
    const r = correrSeguro(process.execPath, [KIT_ESCALERA, "changes/demo/plan.md", "--resuelto", "--revision-aprobada"], { cwd: proyecto, env: entornoAislado(base) });
    assert.equal(r.status, 0, `kit-escalera salió ${r.status}: ${r.stderr}${r.stdout}`);
    assert.ok(existsSync(path.join(proyecto, "changes", "demo", "runs.jsonl")), "el registro debe quedar en el proyecto");
    assert.ok(!existsSync(path.join(RAIZ, "changes", "demo", "runs.jsonl")), "el registro no debe caer en el kit");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("A3: kit-escalera con --raiz explícito gana sobre la carpeta actual", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-raiz-"));
  try {
    const proyecto = proyectoConPlan(base, "mi proyecto");
    const otra = path.join(base, "otra carpeta");
    mkdirSync(otra);
    const r = correrSeguro(process.execPath, [KIT_ESCALERA, "changes/demo/plan.md", "--resuelto", "--revision-aprobada", "--raiz", proyecto], { cwd: otra, env: entornoAislado(base) });
    assert.equal(r.status, 0, `kit-escalera salió ${r.status}: ${r.stderr}${r.stdout}`);
    assert.ok(existsSync(path.join(proyecto, "changes", "demo", "runs.jsonl")), "el registro debe quedar en la raíz indicada");
    assert.ok(!existsSync(path.join(otra, "changes")), "la carpeta actual no debe recibir nada");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("A3: kit-escalera sin plan en la carpeta actual sale 2 con «no existe el plan»", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-raiz-"));
  try {
    const vacio = path.join(base, "sin plan");
    mkdirSync(vacio);
    const r = correrSeguro(process.execPath, [KIT_ESCALERA, "changes/demo/plan.md", "--resuelto", "--revision-aprobada"], { cwd: vacio, env: entornoAislado(base) });
    assert.equal(r.status, 2, `kit-escalera salió ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, /no existe el plan changes\/demo\/plan\.md/, r.stderr);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
