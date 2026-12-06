// R06b (A1): cada herramienta de kit run arma su comando y el registro de intentos trae herramienta y comando sin secretos.
// Casos unitarios (crearComando, comandoRegistro) y de extremo a extremo: runtime/kit-run.mjs corre con un ejecutable
// falso (claude, pi o codex) en el PATH que anota sus argumentos y devuelve PAUSED, así no hace falta verify ni revisor.
// Sin red, sin CLIs reales; el temporal se borra al salir, también si una prueba falla.

import assert from "node:assert/strict";
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { comandoRegistro, crearComando, redactarArgs } from "../../tools/run/commands.mjs";

const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const HOOK = fileURLToPath(new URL("../../scripts/permissions-hook.mjs", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const PAUSA = `PAUSED: plan=${PLAN_REL}; segment=1; motivo=ambiguous; hecho=0/1; siguiente=revisar; no_intentado=nada`;

const PLAN = `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: 1
---
# Prueba de lanzador

## Scope
- \`creado.txt\`

## Steps
### Segment 1 — Story: prueba
Acceptance:
- A1: creado.txt existe; check with \`node -e "process.exit(0)"\`; expect exit 0.
TODO:
- [ ] crear creado.txt. Check: \`node -e "process.exit(0)"\`; expect exit 0.

## Verification
\`./verify\`
`;

// Ejecutable falso: anota exe, argumentos y prompt (stdin) en LANZ_LOG y devuelve PAUSED motivo=ambiguous.
const FALSO = (nombre) => `#!${process.execPath}
import { appendFileSync, readFileSync } from "node:fs";
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.LANZ_LOG, JSON.stringify({ exe: ${JSON.stringify(nombre)}, args: process.argv.slice(2), prompt }) + "\\n");
console.log(${JSON.stringify(PAUSA)});
`;

const dir = mkdtempSync(join(tmpdir(), "kit-run-lanzador-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);
for (const nombre of ["claude", "pi", "codex"]) {
  writeFileSync(join(bin, nombre), FALSO(nombre));
  chmodSync(join(bin, nombre), 0o755);
}

// Resolutores de prueba: los mismos valores que models.json daría para cada herramienta (sin llamar a resolver.mjs).
const resolutores = {
  resolverAgente: (sub, agente, herramienta) => (sub === "effort" ? "high" : `modelo-${herramienta}-${agente}`),
  resolverRevisorKit: (herramienta) => ({ modelo: `revisor-${herramienta}`, esfuerzo: "low" }),
  resolverCompactacion: () => "",
};

describe("crearComando por herramienta", () => {
  const comando = crearComando(resolutores);

  test("claude builder: -p, acceptEdits, modelo y esfuerzo (el prompt va por stdin)", () => {
    const c = comando("BUILDER", "claude", "/raiz", "");
    assert.equal(c.exe, "claude");
    assert.deepEqual(c.args, ["-p", "--permission-mode", "acceptEdits", "--permission-prompts", "none", "--model", "modelo-claude-builder", "--effort", "high"]);
  });

  test("claude revisor: modo plan (solo lectura), sin acceptEdits", () => {
    const c = comando("REVIEWER", "claude", "/raiz", "");
    assert.equal(c.exe, "claude");
    assert.deepEqual(c.args, ["-p", "--permission-mode", "plan", "--permission-prompts", "none", "--model", "revisor-claude", "--effort", "low"]);
    assert.ok(!c.args.includes("--dangerously-skip-permissions") && !c.args.includes("acceptEdits"));
  });

  test("pi builder: -p, --no-session, modelo y thinking; pi revisor solo con herramientas de lectura", () => {
    const b = comando("BUILDER", "pi", "/raiz", "");
    assert.deepEqual(b.args, ["-p", "--no-session", "--model", "modelo-pi-builder", "--thinking", "high"]);
    const r = comando("REVIEWER", "pi", "/raiz", "");
    assert.deepEqual(r.args, ["-p", "--no-session", "--model", "revisor-pi", "--thinking", "low", "--tools", "read,grep,find,ls"]);
  });

  test("codex conserva sus flags (builder workspace-write, revisor read-only con esquema)", () => {
    const b = comando("BUILDER", "codex", "/raiz", "");
    assert.deepEqual(b.args, ["exec", "--sandbox", "workspace-write", "-c", 'approval_policy="on-request"', "-m", "modelo-codex-builder", "-c", 'model_reasoning_effort="high"', "-C", "/raiz", "-"]);
    const r = comando("REVIEWER", "codex", "/raiz", "/tmp/esquema.json");
    assert.deepEqual(r.args.slice(0, 7), ["exec", "--sandbox", "read-only", "-c", 'approval_policy="on-request"', "-m", "revisor-codex"]);
    assert.deepEqual(r.args.slice(-3), ["--output-schema", "/tmp/esquema.json", "-"]);
  });

  test("KIT_RUN_BUILDER reemplaza solo el ejecutable de claude y de pi", () => {
    const antes = process.env.KIT_RUN_BUILDER;
    try {
      process.env.KIT_RUN_BUILDER = "/ruta/falsa";
      assert.equal(comando("BUILDER", "claude", "/raiz", "").exe, "/ruta/falsa");
      assert.equal(comando("BUILDER", "claude", "/raiz", "").args[0], "-p");
      assert.equal(comando("BUILDER", "pi", "/raiz", "").exe, "/ruta/falsa");
    } finally {
      if (antes === undefined) delete process.env.KIT_RUN_BUILDER; else process.env.KIT_RUN_BUILDER = antes;
    }
  });
});

describe("registro del comando sin secretos", () => {
  test("valores tras --api-key, --token y --password salen como ***", () => {
    assert.deepEqual(redactarArgs(["--api-key", "abc", "--token=xyz", "--password", "p1", "-m", "modelo"]), ["--api-key", "***", "--token=***", "--password", "***", "-m", "modelo"]);
  });

  test("NAME=valor con nombre secreto sale como NAME=***; los demás no cambian", () => {
    assert.deepEqual(redactarArgs(["API_KEY=abc", "MI_TOKEN=x", "MODO=rapido", "--effort", "high"]), ["API_KEY=***", "MI_TOKEN=***", "MODO=rapido", "--effort", "high"]);
  });

  test("comandoRegistro une ejecutable y argumentos, sin el prompt", () => {
    assert.equal(comandoRegistro({ exe: "claude", args: ["-p", "--model", "m"] }), "claude -p --model m");
    assert.equal(comandoRegistro({ exe: "x", args: ["--token", "s3cr3t"] }), "x --token ***");
  });
});

// Repo temporal con el plan y ejecutable falso en el PATH. Devuelve el registro de intentos del plan.
function correrLanzador(nombre, herramienta, { env = {}, claudeHook = false } = {}) {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), PLAN);
  if (claudeHook) {
    const r = spawnSyncSeguro(process.execPath, [HOOK, "instalar", raiz], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  }
  const log = join(dir, `${nombre}.log`);
  writeFileSync(log, "");
  const entorno = { ...process.env, LANZ_LOG: log, PATH: `${bin}${delimiter}${process.env.PATH}`, ...env };
  if (!("KIT_RUN_BUILDER" in env)) delete entorno.KIT_RUN_BUILDER;
  delete entorno.KIT_RUN_REVIEWER;
  delete entorno.KIT_RUN_TOPE_MS;
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--herramienta", herramienta, "--root", raiz], { encoding: "utf8", env: entorno });
  const llamadas = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const registro = readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  return { status: r.status, stderr: r.stderr, llamadas, intento: registro.at(-1) };
}

describe("kit run con cada herramienta (A1)", () => {
  test("claude: el builder recibe sus flags y el registro guarda herramienta y comando sin el prompt", () => {
    const r = correrLanzador("claude", "claude", { claudeHook: true });
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.llamadas.length, 1);
    assert.equal(r.llamadas[0].exe, "claude");
    assert.deepEqual(r.llamadas[0].args.slice(0, 6), ["-p", "--permission-mode", "acceptEdits", "--permission-prompts", "none", "--model"]);
    assert.match(r.llamadas[0].prompt, /Execute plan/);
    assert.equal(r.intento.herramienta, "claude");
    assert.match(r.intento.comando, /^claude -p --permission-mode acceptEdits --permission-prompts none --model \S+/);
    assert.ok(!r.intento.comando.includes("Execute plan"));
  });

  test("pi: el registro trae herramienta pi y su comando", () => {
    const r = correrLanzador("pi", "pi");
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.llamadas[0].exe, "pi");
    assert.equal(r.intento.herramienta, "pi");
    assert.match(r.intento.comando, /^pi -p --no-session --model \S+/);
  });

  test("codex: el registro trae herramienta codex y su comando", () => {
    const r = correrLanzador("codex", "codex");
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.llamadas[0].exe, "codex");
    assert.equal(r.intento.herramienta, "codex");
    assert.match(r.intento.comando, /^codex exec --sandbox workspace-write /);
  });

  test("--tool sigue válido como alias de --herramienta", () => {
    const raiz = join(dir, "alias");
    mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
    writeFileSync(join(raiz, PLAN_REL), PLAN);
    const log = join(dir, "alias.log");
    writeFileSync(log, "");
    const entorno = { ...process.env, LANZ_LOG: log, PATH: `${bin}${delimiter}${process.env.PATH}` };
    delete entorno.KIT_RUN_BUILDER;
    delete entorno.KIT_RUN_REVIEWER;
    const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--tool", "pi", "--root", raiz], { encoding: "utf8", env: entorno });
    assert.equal(r.status, 1, r.stderr);
    const registro = readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").at(-1);
    assert.equal(JSON.parse(registro).herramienta, "pi");
  });
});

// R06b, segundo tramo (A2): un builder falso que se cuelga. FAKE_MODO: «pregunta» pide entrada y calla;
// «silencio» no da señales; «escribe» escribe en changes/prueba/progress.jsonl cada 300 ms durante 4 s y luego devuelve PAUSED.
// Cada proceso anota su pid en LANZ_PID para comprobar después que no quedó ninguno vivo.
const COLGADO = `#!${process.execPath}
import { appendFileSync } from "node:fs";
const modo = process.env.FAKE_MODO;
appendFileSync(process.env.LANZ_PID, process.pid + "\\n");
if (modo === "escribe") {
  const fin = Date.now() + 4000;
  const t = setInterval(() => {
    appendFileSync("changes/prueba/progress.jsonl", JSON.stringify({ tipo: "tic", t: Date.now() }) + "\\n");
    if (Date.now() >= fin) { clearInterval(t); console.log(${JSON.stringify(PAUSA)}); }
  }, 300);
} else {
  if (modo === "pregunta") process.stdout.write("¿Continuar? [y/N]");
  setInterval(() => {}, 1 << 30);
}
`;

function vivo(pid) {
  try { process.kill(Number(pid), 0); return true; } catch { return false; }
}

// Repo temporal con un codex falso que se cuelga según FAKE_MODO. Devuelve el registro del plan y los pids usados.
function correrColgado(nombre, modo, env = {}) {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), PLAN);
  const binColgado = join(dir, `bin-${nombre}`);
  mkdirSync(binColgado);
  writeFileSync(join(binColgado, "codex"), COLGADO);
  chmodSync(join(binColgado, "codex"), 0o755);
  const pids = join(dir, `${nombre}.pids`);
  writeFileSync(pids, "");
  const entorno = { ...process.env };
  for (const clave of Object.keys(entorno)) if (clave.startsWith("KIT_RUN_")) delete entorno[clave];
  Object.assign(entorno, { PATH: `${binColgado}${delimiter}${process.env.PATH}`, FAKE_MODO: modo, LANZ_PID: pids }, env);
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--herramienta", "codex", "--root", raiz], { encoding: "utf8", env: entorno, timeout: 120000 });
  const registro = readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const procesos = readFileSync(pids, "utf8").split("\n").filter(Boolean);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, registro, procesos };
}

describe("kit run corta al builder que no avanza (A2)", () => {
  test("interrumpido: espera de entrada es entorno, no relanza y el proceso muere", () => {
    const r = correrColgado("pregunta", "pregunta", { KIT_RUN_INACTIVIDAD_MS: "1500" });
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.registro.length, 1, JSON.stringify(r.registro));
    const x = r.registro[0];
    assert.equal(x.clase, "entorno");
    assert.equal(x.senal, "esperando_entrada");
    assert.equal(x.terminacion.resultado, "INTERRUMPIDO");
    assert.equal(x.terminacion.detalle, "causa=esperando_entrada");
    assert.match(r.stdout, /^PAUSED: /);
    assert.ok(r.procesos.every((pid) => !vivo(pid)), `procesos vivos: ${r.procesos}`);
  });

  test("interrumpido: silencio sin pregunta es inactividad (infra) y agota la escalera", () => {
    const r = correrColgado("silencio", "silencio", { KIT_RUN_INACTIVIDAD_MS: "1500" });
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.registro.length, 2, JSON.stringify(r.registro));
    assert.equal(r.registro[0].resultado, "devuelto");
    assert.equal(r.registro[0].motivo_relanzamiento, "infra");
    assert.equal(r.registro[0].senal, "inactividad");
    assert.equal(r.registro[1].terminacion.resultado, "INTERRUMPIDO");
    assert.equal(r.registro[1].terminacion.detalle, "causa=inactividad");
    assert.equal(r.registro[1].relanzamientos, 1);
    assert.ok(r.procesos.every((pid) => !vivo(pid)), `procesos vivos: ${r.procesos}`);
  });

  test("interrumpido: el tope de 25 min con KIT_RUN_TOPE_MS deja causa=tope", () => {
    const r = correrColgado("tope", "silencio", { KIT_RUN_TOPE_MS: "800", KIT_RUN_INACTIVIDAD_MS: "60000" });
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.registro.at(-1).terminacion.resultado, "INTERRUMPIDO");
    assert.equal(r.registro.at(-1).terminacion.detalle, "causa=tope");
    assert.ok(r.procesos.every((pid) => !vivo(pid)), `procesos vivos: ${r.procesos}`);
  });

  test("sensibilidad: un builder que escribe progreso no se corta aunque supere el umbral", () => {
    const r = correrColgado("escribe", "escribe", { KIT_RUN_INACTIVIDAD_MS: "1500" });
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.registro.length, 1, JSON.stringify(r.registro));
    assert.equal(r.registro[0].terminacion.resultado, "PAUSED");
    assert.equal(r.registro[0].terminacion.motivo, "ambiguous");
    assert.equal(r.registro[0].senal, "motivo=ambiguous");
  });
});

// R06b, tercer tramo (A3): un builder falso que sale 0. FAKE_SALIDA va a stdout tal cual y FAKE_ERR a stderr.
const SALE_CERO = `#!${process.execPath}
import { readFileSync } from "node:fs";
readFileSync(0, "utf8");
process.stdout.write(process.env.FAKE_SALIDA ?? "");
if (process.env.FAKE_ERR) process.stderr.write(process.env.FAKE_ERR);
process.exit(0);
`;

// Repo temporal con un codex falso que sale 0 con la salida dada. Devuelve el registro, el plan y la salida de kit run.
function correrSalida(nombre, salida, error = "") {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), PLAN);
  const binSalida = join(dir, `bin-${nombre}`);
  mkdirSync(binSalida);
  writeFileSync(join(binSalida, "codex"), SALE_CERO);
  chmodSync(join(binSalida, "codex"), 0o755);
  const entorno = { ...process.env };
  for (const clave of Object.keys(entorno)) if (clave.startsWith("KIT_RUN_")) delete entorno[clave];
  Object.assign(entorno, { PATH: `${binSalida}${delimiter}${process.env.PATH}`, FAKE_SALIDA: salida, FAKE_ERR: error });
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--herramienta", "codex", "--root", raiz], { encoding: "utf8", env: entorno, timeout: 120000 });
  const registro = readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, registro, plan: readFileSync(join(raiz, PLAN_REL), "utf8"), raiz };
}

describe("kit run registra la bitácora y el término INVALIDO (A3)", () => {
  test("invalido: exit 0 sin línea de retorno relanza dentro del cupo y, agotado, da INVALIDO, exit 1, partial y nunca done", () => {
    // Cada corrida sin retorno es falla de tarea; se agota el cupo tras un relanzamiento.
    const r = correrSalida("invalido", "hecho\n");
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, /^INVALIDO: plan=changes\/prueba\/plan\.md; segment=1; detalle=retorno_invalido; log=changes\/prueba\/builder-1-2\.log\n$/);
    assert.equal(r.registro.length, 2, JSON.stringify(r.registro));
    assert.equal(r.registro[0].resultado, "devuelto");
    assert.equal(r.registro[0].motivo_relanzamiento, "retorno_invalido");
    const x = r.registro[1];
    assert.equal(x.terminacion.resultado, "INVALIDO");
    assert.equal(x.terminacion.detalle, "retorno_invalido; log=changes/prueba/builder-1-2.log");
    assert.equal(x.clase, "tarea");
    assert.equal(x.senal, "retorno_invalido");
    assert.match(r.plan, /^status: partial$/m);
    assert.doesNotMatch(r.plan, /^status: done$/m);
  });

  test("bitacora: el log tiene la salida completa; el registro solo la cola de 1500 caracteres y la ruta", () => {
    const salida = `${"a".repeat(3000)}\nhecho\n`;
    const r = correrSalida("bitacora", salida, "aviso del builder\n");
    assert.equal(r.status, 1, r.stderr);
    const x = r.registro[0];
    assert.equal(x.builder_log, "changes/prueba/builder-1-1.log");
    assert.equal(readFileSync(join(r.raiz, x.builder_log), "utf8"), `${salida}\n--- stderr ---\naviso del builder\n`);
    assert.equal(x.builder_cola, (salida + "aviso del builder\n").slice(-1500));
    assert.equal(x.builder_cola.length, 1500);
    assert.ok(!x.builder_cola.includes("a".repeat(1501)));
  });
});
