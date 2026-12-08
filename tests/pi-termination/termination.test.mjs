import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import terminationExtension, { crearSolicitudCorreccion, extraerTexto, registrarCierre, leerMarcador } from "../../adapters/pi/termination.mjs";
import { incluirExtension } from "../../adapters/pi/install-termination.mjs";

const raiz = resolve(new URL("../..", import.meta.url).pathname);
const adaptador = join(raiz, "adapters/pi/termination.mjs");
const faux = join(raiz, "tests/pi-termination/faux-provider.mjs");

function entradas(plan, resultado, extras = "") {
  return [
    { type: "message", message: { role: "user", content: [{ type: "text", text: `FLUCASTR-LAUNCH: plan=${plan}; segment=4; desde=1\n${extras}` }] } },
    { type: "message", message: { role: "assistant", content: [{ type: "text", text: resultado }] } },
  ];
}

test("Pi observer correlates final return and observed abort", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-termination-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "changes/prueba"), { recursive: true });
  writeFileSync(join(dir, "changes/prueba/plan.md"), "---\nsegment: 4\n---\n");
  const marker = leerMarcador(entradas("changes/prueba/plan.md", "DONE: plan=changes/prueba/plan.md; segment=4; verify=pasa"));
  assert.deepEqual(marker, { plan: "changes/prueba/plan.md", tramo: 4, desde: 1 });

  registrarCierre({
    cwd: dir,
    entradas: entradas("changes/prueba/plan.md", "DONE: plan=changes/prueba/plan.md; segment=4; verify=pasa"),
    aborted: false,
  });
  registrarCierre({
    cwd: dir,
    entradas: entradas("changes/prueba/plan.md", "", "FLUCASTR-TEST-ABORT"),
    aborted: true,
  });
  const registros = readFileSync(join(dir, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.deepEqual(registros.map((registro) => registro.terminacion.resultado), ["DONE", "INTERRUMPIDO"]);
  assert.ok(registros.every((registro) => registro.plan === "changes/prueba/plan.md" && registro.tramo === 4));
});

test("Pi termination asks once to correct invalid or mismatched returns, but accepts matching returns", (t) => {
  const marker = entradas("changes/prueba/plan.md", "");
  const matching = "PAUSED: plan=changes/prueba/plan.md; segment=4; motivo=access; hecho=0/1; siguiente=validar; no_intentado=sin acceso";
  assert.equal(crearSolicitudCorreccion({ entradas: marker, retorno: matching }), null);

  const invalid = crearSolicitudCorreccion({ entradas: marker, retorno: "PAUSED: retorno incompleto" });
  assert.equal(invalid.continue, true);
  assert.equal(invalid.entries[0].display, false);
  assert.match(invalid.entries[0].content, /Corrígelo una sola vez/);
  assert.match(invalid.entries[0].content, /primer renglón una línea JSON válida del contrato del builder con las claves \{"ticket","status","reason","note"\} para ese plan/);
  assert.equal(crearSolicitudCorreccion({ entradas: marker, retorno: "PAUSED: retorno incompleto", correccionSolicitada: true }), null);

  const otherPlan = "DONE: plan=changes/otro/plan.md; segment=4; verify=pasa";
  assert.ok(crearSolicitudCorreccion({ entradas: marker, retorno: otherPlan }));
  const otherSegment = "DONE: plan=changes/prueba/plan.md; segment=5; verify=pasa";
  assert.ok(crearSolicitudCorreccion({ entradas: marker, retorno: otherSegment }));

  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-invalid-return-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "changes/prueba"), { recursive: true });
  writeFileSync(join(dir, "changes/prueba/plan.md"), "---\nsegment: 4\n---\n");
  registrarCierre({ cwd: dir, entradas: marker, aborted: false });
  const record = JSON.parse(readFileSync(join(dir, "changes/prueba/runs.jsonl"), "utf8"));
  assert.equal(record.terminacion.resultado, "INVALIDO");
  assert.match(record.terminacion.detalle, /no cumple el contrato/);
});

test("Pi correlates JSON plan returns and rejects mismatched segments and plans", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-json-return-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const plan = "changes/prueba/plan.md";
  mkdirSync(join(dir, "changes/prueba"), { recursive: true });
  writeFileSync(join(dir, plan), "---\nsegment: 1\n---\n");
  const marker = [{ type: "message", message: { role: "user", content: `FLUCASTR-LAUNCH: plan=${plan}; segment=1; desde=1` } }];
  const report = "\n\n```acceptance-report\nA1: pasa\n```";
  const json = (ticket, status, reason, note) => JSON.stringify({ ticket, status, reason, note }) + report;
  const done = json(plan, "done", null, "Listo");
  const blocked = json(plan, "blocked", "DESIGN", "Revisar diseño");
  const otherSegment = `DONE: plan=${plan}; segment=2; verify=pasa`;
  const otherPlan = json("changes/otro/plan.md", "done", null, "Listo");
  assert.equal(crearSolicitudCorreccion({ entradas: marker, retorno: done }), null);
  assert.equal(crearSolicitudCorreccion({ entradas: marker, retorno: blocked }), null);
  assert.ok(crearSolicitudCorreccion({ entradas: marker, retorno: otherSegment }));
  assert.ok(crearSolicitudCorreccion({ entradas: marker, retorno: otherPlan }));
  for (const retorno of [done, blocked, otherSegment, otherPlan]) {
    registrarCierre({ cwd: dir, entradas: [...marker, { type: "message", message: { role: "assistant", content: retorno } }], aborted: false });
  }
  const records = readFileSync(join(dir, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.deepEqual(records.map((record) => record.terminacion.resultado), ["DONE", "PAUSED", "INVALIDO", "INVALIDO"]);
  assert.ok(records.every((record) => record.tramo === 1));
  assert.equal(records[1].terminacion.motivo, "design");
});

test("Pi termination extracts only text blocks and records valid and invalid returns", (t) => {
  const done = "DONE: plan=changes/prueba/plan.md; segment=4; verify=pasa";
  assert.equal(extraerTexto({ content: [{ type: "thinking" }, { type: "text", text: done }] }), done);
  assert.equal(extraerTexto({ content: [
    { type: "text", text: "primero" },
    { type: "thinking", text: "ignorado" },
    { type: "text", text: "segundo" },
  ] }), "primero\nsegundo");
  assert.equal(extraerTexto({ content: done }), done);

  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-extracted-return-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "changes/prueba"), { recursive: true });
  writeFileSync(join(dir, "changes/prueba/plan.md"), "---\nsegment: 4\n---\n");
  const lanzamiento = entradas("changes/prueba/plan.md", "")[0];
  const assistant = (content) => ({ type: "message", message: { role: "assistant", content } });

  registrarCierre({ cwd: dir, entradas: [lanzamiento, assistant([{ type: "thinking" }, { type: "text", text: done }])], aborted: false });
  registrarCierre({ cwd: dir, entradas: [lanzamiento, assistant([{ type: "thinking" }, { type: "text", text: "\n" + done }])], aborted: false });
  registrarCierre({ cwd: dir, entradas: [lanzamiento, assistant([{ type: "text", text: "DONE: retorno incompleto" }])], aborted: false });
  registrarCierre({ cwd: dir, entradas: [lanzamiento, assistant(done)], aborted: false });
  const registros = readFileSync(join(dir, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.deepEqual(registros.map((registro) => registro.terminacion.resultado), ["DONE", "INVALIDO", "INVALIDO", "DONE"]);
  assert.equal(registros[1].terminacion.retorno, "\n" + done);
  assert.equal(registros[2].terminacion.retorno, "DONE: retorno incompleto");
});

test("Pi termination correction limit resets at each session_start", async () => {
  const handlers = new Map();
  terminationExtension({ on: (event, handler) => handlers.set(event, handler) });
  const context = { contextMessages: entradas("changes/prueba/plan.md", "").map((entry) => entry.message) };
  const event = { context, entries: [] };
  const session = handlers.get("session_start");
  await session({}, { sessionManager: { getSessionId: () => "session-a" } });
  assert.ok(handlers.get("agent_before_settle")(event));
  assert.equal(handlers.get("agent_before_settle")(event), undefined);
  await session({}, { sessionManager: { getSessionId: () => "session-b" } });
  assert.ok(handlers.get("agent_before_settle")(event));
});

test("Pi installer adds only its marked builder extension and is idempotent", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-agent-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const agent = join(dir, "builder.md");
  writeFileSync(agent, "---\nname: builder\nskills: execute-plan\ninheritProjectContext: true\n---\nBuilder prompt.\n");
  incluirExtension(agent, adaptador);
  const once = readFileSync(agent, "utf8");
  incluirExtension(agent, adaptador);
  const twice = readFileSync(agent, "utf8");
  assert.equal(twice, once);
  assert.match(twice, /skills: execute-plan/);
  assert.match(twice, /inheritProjectContext: true/);
  assert.match(twice, /# flucastr-ai:termination-extension/);
  assert.match(twice, new RegExp(adaptador.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("actual Pi subagent records DONE and interruption without external providers", { timeout: 60_000 }, (t) => {
  const pi = process.env.PI_BIN || ["/home/franco/.local/bin/pi", "/usr/local/bin/pi", "/usr/bin/pi"].find(existsSync);
  const piAgent = process.env.PI_CODING_AGENT_DIR || join(homedir(), ".pi/agent");
  const subagents = join(piAgent, "npm/node_modules/pi-subagents/bundle/index.js");
  if (!pi || !existsSync(subagents)) return t.skip("Pi o pi-subagents no está instalado");

  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-e2e-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const agentDir = join(dir, "agent");
  mkdirSync(join(agentDir, "agents"), { recursive: true });

  const profile = join(agentDir, "agents/builder.md");
  writeFileSync(profile, "---\nname: builder\ndescription: test builder\n---\nReturn the task exactly.\n");
  incluirExtension(profile, adaptador);
  let profileText = readFileSync(profile, "utf8");
  profileText = profileText.replace("extensions:\n", `extensions:\n  - '${faux}'\n`);
  writeFileSync(profile, profileText);

  function run({ abort = false, mode = "valid" } = {}) {
    const cwd = join(dir, `${abort ? "abort" : mode}-project`);
    mkdirSync(join(cwd, "changes/prueba"), { recursive: true });
    writeFileSync(join(cwd, "changes/prueba/plan.md"), "---\nstatus: approved\nsegment: 4\n---\n");
    const env = {
      PATH: process.env.PATH,
      HOME: dir,
      XDG_DATA_HOME: dir,
      PI_CODING_AGENT_DIR: agentDir,
      PI_OFFLINE: "1",
      FLUCASTR_PI_E2E_ABORT: abort ? "1" : "0",
      FLUCASTR_PI_E2E_MODE: mode,
    };
    const result = spawnSync(pi, [
      "--offline", "--no-context-files", "--no-skills",
      "--extension", subagents, "--extension", faux,
      "--model", "faux/test", "--print",
      "Delegate to builder with the launch marker and report the result.",
    ], { cwd, env, encoding: "utf8", timeout: 45_000, stdio: ["ignore", "pipe", "pipe"] });
    if (result.error?.code === "EPERM") return t.skip("sandbox bloquea ejecutar Pi desde node --test; E2E se ejecuta directamente");
    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    const runs = readFileSync(join(cwd, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
    return runs.map((item) => item.terminacion.resultado);
  }

  const terminado = run({ mode: "valid" });
  if (!terminado) return;
  assert.deepEqual(terminado, ["DONE"]);
  assert.deepEqual(run({ abort: true }), ["INTERRUMPIDO"]);
  assert.deepEqual(run({ mode: "corrected" }), ["DONE"]);
  assert.deepEqual(run({ mode: "persistent-invalid" }), ["INVALIDO"]);
});

test("A2 Pi: dos agent_settled del mismo lanzamiento dejan un solo término", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "flucastr-pi-settled-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const plan = "changes/prueba/plan.md";
  mkdirSync(join(dir, "changes/prueba"), { recursive: true });
  writeFileSync(join(dir, plan), "---\nsegment: 4\n---\n");
  const rama = (desde) => [
    { type: "message", message: { role: "user", content: `FLUCASTR-LAUNCH: plan=${plan}; segment=4; desde=${desde}` } },
    { type: "message", message: { role: "assistant", content: `DONE: plan=${plan}; segment=4; verify=pasa` } },
  ];
  const handlers = new Map();
  terminationExtension({ on: (event, handler) => handlers.set(event, handler) });
  const settled = handlers.get("agent_settled");
  const ctx = (desde) => ({ cwd: dir, sessionManager: { getBranch: () => rama(desde) } });
  settled({ aborted: false }, ctx(1));
  settled({ aborted: false }, ctx(1));
  settled({ aborted: false }, ctx(2));
  const registros = readFileSync(join(dir, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert.deepEqual(registros.map((registro) => [registro.terminacion.resultado, registro.tramo]), [["DONE", 4], ["DONE", 4]]);
});
