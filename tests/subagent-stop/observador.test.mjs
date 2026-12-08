// Observador de término de Claude Code (A3–A5): la marca de lanzamiento de la transcripción decide plan y tramo.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { procesarSubagentStop } from "../../adapters/claude-code/subagent-stop-hook.mjs";
import { esperar } from "../../runtime/kit-await.mjs";

const PLAN = "changes/demo/plan.md";
const AJENO = "changes/ajeno/plan.md";
const DESDE = 1000;
const FECHA = "2026-12-08T12:00:00.000Z";

function conProyecto(planes, fn) {
  const raiz = mkdtempSync(join(tmpdir(), "observador-test-"));
  try {
    for (const [ruta, meta] of Object.entries(planes)) {
      mkdirSync(join(raiz, ruta, ".."), { recursive: true });
      writeFileSync(join(raiz, ruta), `---\n${meta}\n---\n# Plan\n`);
    }
    return fn(raiz);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
}

// Transcripción mínima de un subagente con la forma observada en Claude Code 2.1.339 (transcripcion.md).
function transcripcion(raiz, { marca = true, tramo = 2, desde = DESDE, handback, enSegundoPlano = false, notificacion = false } = {}) {
  const lineas = [{ type: "user", message: { role: "user", content: marca ? `Plan: ${PLAN}\nFLUCASTR-LAUNCH: plan=${PLAN}; segment=${tramo}; desde=${desde}` : "Revisa el diff" } }];
  if (enSegundoPlano) {
    lineas.push({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "Bash", input: { command: "./verify", run_in_background: true } }] } });
    lineas.push({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "Command running in background with ID: abc123. Output is being written to: x" }] } });
  }
  if (notificacion) {
    lineas.push({ type: "user", message: { role: "user", content: "<task-notification><task-id>abc123</task-id><status>completed</status></task-notification>" } });
  }
  if (handback !== undefined) {
    lineas.push({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t2", name: "SubagentHandback", input: { message: handback } }] } });
  }
  const ruta = join(raiz, "agente.jsonl");
  writeFileSync(ruta, lineas.map((l) => JSON.stringify(l)).join("\n") + "\n");
  return ruta;
}

const json = (ticket, status = "done", reason = null, note = "ok") => JSON.stringify({ ticket, status, reason, note });
const registros = (raiz, plan) => {
  const ruta = join(raiz, plan, "../runs.jsonl");
  return existsSync(ruta) ? readFileSync(ruta, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
};

// Silencia stderr mientras corre fn y devuelve sus avisos junto con su resultado.
function capturar(fn) {
  const avisos = [];
  const original = process.stderr.write;
  process.stderr.write = (m) => { avisos.push(String(m)); return true; };
  try { return { valor: fn(), avisos }; }
  finally { process.stderr.write = original; }
}

// Dos paradas, como hace Claude Code cuando el hook pide corrección.
function parar(raiz, entrada) {
  return capturar(() => {
    let resultado;
    for (const activo of [false, true]) {
      resultado = procesarSubagentStop({ agent_type: "builder", stop_hook_active: activo, ...entrada }, { cwd: raiz, ahora: FECHA });
      if (resultado.status === 0) break;
    }
    return resultado;
  }).valor;
}

test("A3: handback DONE registra un término con el tramo de la marca aunque haya otro plan activo", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2", [AJENO]: "status: partial\nsegment: 2" }, (raiz) => {
  const r = parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(PLAN) }) });
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, PLAN).map((x) => [x.terminacion.resultado, x.tramo, x.lanzamiento]), [["DONE", 2, DESDE]]);
  assert.deepEqual(registros(raiz, AJENO), []);
}));

test("A3: ruta absoluta del plan en el handback queda DONE", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(join(raiz, PLAN)) }) });
  assert.deepEqual(registros(raiz, PLAN).map((x) => x.terminacion.resultado), ["DONE"]);
}));

test("A3: texto con ruta relativa y sin handback queda DONE con el tramo de la marca", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: json(PLAN), agent_transcript_path: transcripcion(raiz) });
  assert.deepEqual(registros(raiz, PLAN).map((x) => [x.terminacion.resultado, x.tramo]), [["DONE", 2]]);
}));

test("A3: PAUSED del builder queda PAUSED con su motivo", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(PLAN, "blocked", "ENV", "falta token") }) });
  assert.deepEqual(registros(raiz, PLAN).map((x) => [x.terminacion.resultado, x.terminacion.motivo]), [["PAUSED", "access"]]);
}));

test("A3: handback inválido queda INVALIDO sin pedir corrección", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  const r = capturar(() => procesarSubagentStop({ agent_type: "builder", stop_hook_active: false, last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: "todo listo" }) }, { cwd: raiz, ahora: FECHA })).valor;
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, PLAN).map((x) => x.terminacion.resultado), ["INVALIDO"]);
}));

test("A5: handback de otro plan queda INVALIDO", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2", [AJENO]: "status: partial\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(AJENO) }) });
  assert.deepEqual(registros(raiz, PLAN).map((x) => x.terminacion.resultado), ["INVALIDO"]);
  assert.deepEqual(registros(raiz, AJENO), []);
}));

test("A5: handback de otro tramo queda INVALIDO", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: "DONE: plan=changes/demo/plan.md; segment=3; verify=pasa" }) });
  assert.deepEqual(registros(raiz, PLAN).map((x) => [x.terminacion.resultado, x.tramo]), [["INVALIDO", 2]]);
}));

test("A4: sin marca de lanzamiento no se escribe en ningún plan", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2", [AJENO]: "status: partial\nsegment: 2" }, (raiz) => {
  const r = parar(raiz, { last_assistant_message: json(PLAN), agent_transcript_path: transcripcion(raiz, { marca: false }) });
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, PLAN), []);
  assert.deepEqual(registros(raiz, AJENO), []);
}));

test("A4: sin agent_transcript_path no se escribe ni se usa el único plan activo", () => conProyecto({ [AJENO]: "status: partial\nsegment: 2" }, (raiz) => {
  const r = parar(raiz, { last_assistant_message: json(AJENO) });
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, AJENO), []);
}));

test("A4: transcripción ilegible no escribe ni bloquea", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  const r = parar(raiz, { last_assistant_message: json(PLAN), agent_transcript_path: join(raiz, "no-existe.jsonl") });
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, PLAN), []);
}));

test("A4: texto vacío sin handback no registra nada (D-06)", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  const r = parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz) });
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, PLAN), []);
}));

test("A5: parada mientras espera un proceso en segundo plano no registra ni bloquea (D-07)", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  const ruta = transcripcion(raiz, { enSegundoPlano: true });
  const r = capturar(() => procesarSubagentStop({ agent_type: "builder", stop_hook_active: true, last_assistant_message: "verify sigue corriendo; espero.", agent_transcript_path: ruta }, { cwd: raiz, ahora: FECHA })).valor;
  assert.equal(r.status, 0);
  assert.deepEqual(registros(raiz, PLAN), []);
}));

test("A5: tarea en segundo plano ya notificada vuelve a exigir retorno", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  const ruta = transcripcion(raiz, { enSegundoPlano: true, notificacion: true });
  const r = capturar(() => procesarSubagentStop({ agent_type: "builder", stop_hook_active: false, last_assistant_message: "verify terminó; reviso.", agent_transcript_path: ruta }, { cwd: raiz, ahora: FECHA }));
  assert.equal(r.valor.status, 2);
  assert.match(r.avisos.join("\n"), /builder-return-invalid:/);
  assert.deepEqual(registros(raiz, PLAN), []);
}));

test("A5: texto inválido sin tareas pendientes queda INVALIDO a la segunda parada", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "todo listo", agent_transcript_path: transcripcion(raiz) });
  assert.deepEqual(registros(raiz, PLAN).map((x) => x.terminacion.resultado), ["INVALIDO"]);
}));

test("A5: dos paradas con el mismo informe dejan un solo término", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  const entrada = { last_assistant_message: json(PLAN), agent_transcript_path: transcripcion(raiz) };
  parar(raiz, entrada);
  parar(raiz, entrada);
  assert.equal(registros(raiz, PLAN).length, 1);
}));

test("A3: kit-await sale 0 con DONE tras la entrega por SubagentHandback", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "observador-test-"));
  try {
    for (const [ruta, meta] of [[PLAN, "status: in progress\nsegment: 2"], [AJENO, "status: partial\nsegment: 2"]]) {
      mkdirSync(join(raiz, ruta, ".."), { recursive: true });
      writeFileSync(join(raiz, ruta), `---\n${meta}\n---\n# Plan\n`);
    }
    parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(PLAN) }) });
    const salida = [];
    const original = console.log;
    console.log = (m) => salida.push(m);
    let codigo;
    try { codigo = await esperar({ plan: PLAN, raiz, desde: DESDE, tramo: 2, limite: 20 }); }
    finally { console.log = original; }
    assert.equal(codigo, 0, salida.join(" "));
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});
