// Hook de término del builder en Claude Code (casos A1 y A4 de changes/P08a-adapters-claude-code/plan.md).
// A1: install.sh --project fija SubagentStop (matcher builder) en .claude/settings.local.json sin borrar lo ajeno,
// --dry-run no escribe, reinstalar no duplica, y el CLI sirve con espacios en la ruta.
// HOME temporal y proyectos temporales; no toca el HOME real ni el .claude del repo.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const creados = [];

function temporal(prefijo) {
  const dir = mkdtempSync(join(tmpdir(), prefijo));
  creados.push(dir);
  return dir;
}

after(() => {
  for (const dir of creados) rmSync(dir, { recursive: true, force: true });
});

// Ejecuta sin shell y sin pipe en stdin (paso 19 de ./verify).
function correr(comando, args, env = {}, cwd = raiz) {
  const base = { ...process.env };
  for (const k of ["FLUCASTR_MODELOS", "CLAUDE_CODE_AUTO_COMPACT_WINDOW", "CLAUDE_AUTOCOMPACT_PCT_OVERRIDE", "PI_CODING_AGENT_DIR"]) {
    delete base[k];
  }
  return spawnSync(comando, args, {
    cwd,
    env: { ...base, ...env },
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 100000,
  });
}

function modelosCon() {
  const m = JSON.parse(readFileSync(join(raiz, "models.json"), "utf8"));
  const archivo = join(temporal("termino-modelos-"), "models.json");
  writeFileSync(archivo, JSON.stringify(m));
  return archivo;
}

function nuevoHome() {
  const home = temporal("termino-home-");
  mkdirSync(join(home, ".local", "bin"), { recursive: true });
  return home;
}

function ajustes(p) {
  return join(p, ".claude", "settings.local.json");
}

function leerAjustes(p) {
  return JSON.parse(readFileSync(ajustes(p), "utf8"));
}

function manifiesto(home) {
  return readFileSync(join(home, ".flucastr-ai", "manifiesto.txt"), "utf8");
}

function instalarEn(home, extra = []) {
  return correr("bash", ["install.sh", "--copy", ...extra], {
    HOME: home,
    CODEX_HOME: join(home, ".codex"),
    FLUCASTR_MODELOS: modelosCon(),
  });
}

function afirmarOk(r) {
  assert.equal(r.status, 0, (r.stderr || r.stdout).slice(-800));
}

// Entradas SubagentStop del kit (marca subagent-stop-hook.mjs) en el archivo del proyecto.
function entradasTermino(p) {
  const lista = leerAjustes(p).hooks?.SubagentStop ?? [];
  return lista.filter((e) => JSON.stringify(e).includes("subagent-stop-hook.mjs"));
}

describe("A1: hook de término del builder con --project", () => {
  test("--dry-run nombra SubagentStop y no escribe el proyecto", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    const r = instalarEn(home, ["--project", p, "--dry-run"]);
    afirmarOk(r);
    assert.match(r.stdout, /SubagentStop/);
    assert.equal(existsSync(ajustes(p)), false);
  });

  test("instalación real conserva hooks ajenos, hooks del kit, compactación, env previo y no agrega el fork", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    afirmarOk(instalarEn(home, ["--project", p]));
    const previo = leerAjustes(p);
    // Lo ajeno que la persona tenía antes de volver a instalar.
    previo.env = { ...(previo.env ?? {}), MI_VARIABLE: "1" };
    previo.hooks.SubagentStop = [
      ...(previo.hooks.SubagentStop ?? []),
      { matcher: "otro", hooks: [{ type: "command", command: "node /ajeno/hook.mjs" }] },
    ];
    writeFileSync(ajustes(p), JSON.stringify(previo, null, 2));

    afirmarOk(instalarEn(home, ["--project", p]));
    const config = leerAjustes(p);
    assert.equal(config.env.MI_VARIABLE, "1");
    assert.equal(config.env.CLAUDE_CODE_FORK_SUBAGENT, undefined);
    assert.ok(config.hooks.SubagentStop.some((e) => JSON.stringify(e).includes("/ajeno/hook.mjs")), "se borró un SubagentStop ajeno");
    for (const e of previo.hooks.PreToolUse ?? []) {
      assert.ok(config.hooks.PreToolUse.some((n) => JSON.stringify(n) === JSON.stringify(e)), "se borró un hook de PreToolUse");
    }
    assert.equal(config.autoCompactWindow, 300000, "se perdió la compactación");
    assert.equal(entradasTermino(p).length, 1);
    assert.equal(entradasTermino(p)[0].matcher, "builder");
    assert.match(manifiesto(home), /hook-termino\t.*\tclaude/);
  });

  test("reinstalar no duplica el hook de término ni su línea del registro", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    afirmarOk(instalarEn(home, ["--project", p]));
    const r = instalarEn(home, ["--project", p]);
    afirmarOk(r);
    assert.equal(entradasTermino(p).length, 1);
    assert.equal(manifiesto(home).split("\n").filter((l) => l.startsWith("hook-termino\t")).length, 1);
  });

  test("con espacios en la ruta del CLI, comprobar responde ausente y no sale vacío", () => {
    const dir = temporal("termino con espacio ");
    mkdirSync(join(dir, "kit"), { recursive: true });
    const cli = join(dir, "kit", "subagent-stop-install.mjs");
    const hook = join(dir, "kit", "subagent-stop-hook.mjs");
    copyFileSync(join(raiz, "adapters", "claude-code", "subagent-stop-install.mjs"), cli);
    copyFileSync(join(raiz, "adapters", "claude-code", "subagent-stop-hook.mjs"), hook);
    const p = temporal("termino-proyecto-");
    const r = correr(process.execPath, [cli, "comprobar", p, hook], {}, dir);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), "ausente");
  });
});

// Desinstalación del hook de término (caso A4): solo la entrada del kit, con --dry-run y --keep-settings
// sin tocar nada, y un proyecto borrado no aborta la desinstalación global.
describe("A4: desinstalación del hook de término", () => {
  function desinstalarCon(home, extra = []) {
    return correr("bash", ["uninstall.sh", ...extra], { HOME: home, CODEX_HOME: join(home, ".codex") });
  }

  function instaladoConAjeno(home, p) {
    afirmarOk(instalarEn(home, ["--project", p]));
    const config = leerAjustes(p);
    config.env = { ...(config.env ?? {}), MI_VARIABLE: "1" };
    config.hooks.SubagentStop = [
      ...(config.hooks.SubagentStop ?? []),
      { matcher: "otro", hooks: [{ type: "command", command: "node /ajeno/hook.mjs" }] },
    ];
    writeFileSync(ajustes(p), JSON.stringify(config, null, 2));
    assert.equal(entradasTermino(p).length, 1);
  }

  test("uninstall --project quita solo la entrada del kit y conserva lo ajeno", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    instaladoConAjeno(home, p);
    afirmarOk(desinstalarCon(home, ["--project", p]));
    const config = leerAjustes(p);
    assert.equal(entradasTermino(p).length, 0);
    assert.equal(config.env.MI_VARIABLE, "1");
    assert.ok(config.hooks.SubagentStop.some((e) => JSON.stringify(e).includes("/ajeno/hook.mjs")));
    assert.doesNotMatch(manifiesto(home), /^hook-termino\t/m);
  });

  test("uninstall --project --dry-run no quita el hook", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    instaladoConAjeno(home, p);
    afirmarOk(desinstalarCon(home, ["--project", p, "--dry-run"]));
    assert.equal(entradasTermino(p).length, 1);
  });

  test("uninstall global quita el hook del proyecto", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    instaladoConAjeno(home, p);
    afirmarOk(desinstalarCon(home));
    assert.equal(entradasTermino(p).length, 0);
    assert.equal(leerAjustes(p).env.MI_VARIABLE, "1");
  });

  test("uninstall global con --dry-run o --keep-settings conserva el hook del proyecto", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    instaladoConAjeno(home, p);
    afirmarOk(desinstalarCon(home, ["--dry-run"]));
    assert.equal(entradasTermino(p).length, 1);
    afirmarOk(desinstalarCon(home, ["--keep-settings"]));
    assert.equal(entradasTermino(p).length, 1);
  });

  test("un proyecto borrado no aborta la desinstalación global", () => {
    const home = nuevoHome();
    const p = temporal("termino-proyecto-");
    afirmarOk(instalarEn(home, ["--project", p]));
    rmSync(p, { recursive: true, force: true });
    const r = desinstalarCon(home);
    afirmarOk(r);
    assert.match(r.stdout, /el proyecto ya no existe/);
  });
});
