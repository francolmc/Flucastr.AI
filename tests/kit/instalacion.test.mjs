// Instalación remota (A5): la función real `copiar_permitidas` de install-remote.sh arma una copia del kit
// bajo una ruta con espacios y accedida por enlace simbólico; desde esa copia install.sh --dry-run sale 0 y
// las rutas viejas imprimen su uso con su código de salida.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const INSTALADOR = path.join(RAIZ, "install-remote.sh");

// Texto exacto de una función de install-remote.sh, desde su cabecera hasta el «}» de cierre en columna 0.
function extraerFuncion(texto, nombre) {
  const lineas = texto.split("\n");
  const inicio = lineas.findIndex(l => l.startsWith(`${nombre}() {`));
  assert.notEqual(inicio, -1, `no encuentro ${nombre}() en install-remote.sh`);
  const fin = lineas.findIndex((l, i) => i > inicio && l === "}");
  assert.notEqual(fin, -1, `${nombre} no cierra en columna 0`);
  return lineas.slice(inicio, fin + 1).join("\n");
}

function correrSeguro(comando, args, opciones = {}) {
  return spawnSyncSeguro(comando, args, { encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024, ...opciones });
}

// Copia del kit con copiar_permitidas, en <base>/mi kit (con espacios). Devuelve la ruta del enlace.
function prepararCopia(base) {
  const funcion = extraerFuncion(readFileSync(INSTALADOR, "utf8"), "copiar_permitidas");
  const script = path.join(base, "copiar.sh");
  writeFileSync(script, `#!/usr/bin/env bash\nset -euo pipefail\n${funcion}\ncopiar_permitidas "$1" "$2"\n`);
  const destino = path.join(base, "mi kit");
  mkdirSync(destino, { recursive: true });
  const r = correrSeguro("bash", [script, RAIZ, destino]);
  assert.equal(r.status, 0, `copiar_permitidas falló: ${r.stderr}`);
  const enlace = path.join(base, "enlace-kit");
  symlinkSync(destino, enlace, "dir");
  return enlace;
}

function entornoAislado(base) {
  const home = path.join(base, "home");
  mkdirSync(home, { recursive: true });
  return { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi"), FLUCASTR_ORIGEN: "" };
}

test("copiar_permitidas copia runtime, guardrails, observability, memory y templates además de scripts, tools, adapters y core", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-inst-"));
  try {
    const enlace = prepararCopia(base);
    for (const carpeta of ["scripts", "tools", "adapters", "core", "runtime", "guardrails", "observability", "memory", "templates"]) {
      assert.ok(existsSync(path.join(enlace, carpeta)), `falta ${carpeta}/ en la copia`);
    }
    for (const archivo of ["install.sh", "uninstall.sh", "models.json", "install-remote.sh"]) {
      assert.ok(existsSync(path.join(enlace, archivo)), `falta ${archivo} en la copia`);
    }
    assert.ok(!existsSync(path.join(enlace, "tests")), "tests/ no debe copiarse");
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("desde la copia con espacios y enlace simbólico, install.sh --dry-run sale 0 con HOME temporal", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-inst-"));
  try {
    const enlace = prepararCopia(base);
    const r = correrSeguro("bash", [path.join(enlace, "install.sh"), "--dry-run"], { env: entornoAislado(base), cwd: base, stdio: ["ignore", "pipe", "pipe"] });
    assert.equal(r.status, 0, `install.sh --dry-run salió ${r.status}: ${(r.stderr || r.stdout).slice(-600)}`);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

// Rutas viejas: uso impreso y código de salida (A5). --help sale 0; sin argumentos, 2.
const RUTAS_VIEJAS = [
  { ruta: "scripts/kit-check.mjs", args: ["--help"], codigo: 0 },
  { ruta: "scripts/kit-scope.mjs", args: ["--help"], codigo: 0 },
  { ruta: "scripts/kit-close.mjs", args: ["--help"], codigo: 0 },
  { ruta: "scripts/kit-run.mjs", args: [], codigo: 2 },
  { ruta: "scripts/kit-await.mjs", args: [], codigo: 2 },
  { ruta: "scripts/kit-escalera.mjs", args: [], codigo: 2 },
];

test("las seis rutas viejas, invocadas desde la copia con espacios y enlace, imprimen su uso con su código", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-inst-"));
  try {
    const enlace = prepararCopia(base);
    for (const { ruta, args, codigo } of RUTAS_VIEJAS) {
      const r = correrSeguro(process.execPath, [path.join(enlace, ruta), ...args], { cwd: base, env: entornoAislado(base), stdio: ["ignore", "pipe", "pipe"] });
      assert.equal(r.status, codigo, `${ruta} ${args.join(" ")}: código ${r.status}, esperado ${codigo}`);
      assert.match(`${r.stdout}${r.stderr}`, /uso/i, `${ruta} no imprimió su uso`);
    }
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
