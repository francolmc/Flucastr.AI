// Reproducciones previas al plan: cada prueba "S…" describe el comportamiento deseado y hoy debe fallar.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { procesarSubagentStop } from "../../../adapters/claude-code/subagent-stop-hook.mjs";
import { registrarCierre } from "../../../adapters/pi/termination.mjs";
import { esperar } from "../../../runtime/kit-await.mjs";

const PLAN = "changes/demo/plan.md";
const AJENO = "changes/ajeno/plan.md";
const DESDE = 1000;

function conProyecto(planes, fn) {
  const raiz = mkdtempSync(join(tmpdir(), "observador-repro-"));
  try {
    for (const [ruta, meta] of Object.entries(planes)) {
      mkdirSync(join(raiz, ruta, ".."), { recursive: true });
      writeFileSync(join(raiz, ruta), `---\n${meta}\n---\n# Plan\n`);
    }
    return fn(raiz);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
}

// Transcripción mínima de un subagente, con la forma observada en Claude Code 2.1.339.
function transcripcion(raiz, { marcador = true, handback, enSegundoPlano = false, tramo = 2 } = {}) {
  const lineas = [{ type: "user", message: { role: "user", content: marcador ? `Plan: ${PLAN}\nFLUCASTR-LAUNCH: plan=${PLAN}; segment=${tramo}; desde=${DESDE}` : "Revisa el diff" } }];
  if (enSegundoPlano) {
    lineas.push({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "Bash", input: { command: "./verify", run_in_background: true } }] } });
    lineas.push({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "Command running in background with ID: abc123. Output is being written to: x" }] } });
  }
  if (handback) lineas.push({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "t2", name: "SubagentHandback", input: { message: handback } }] } });
  const ruta = join(raiz, "agente.jsonl");
  writeFileSync(ruta, lineas.map((l) => JSON.stringify(l)).join("\n") + "\n");
  return ruta;
}

const json = (ticket) => JSON.stringify({ ticket, status: "done", reason: null, note: "ok" });
const registros = (raiz, plan) => {
  const ruta = join(raiz, plan, "../runs.jsonl");
  return existsSync(ruta) ? readFileSync(ruta, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
};
// Dos paradas, como hace Claude Code cuando el hook pide corrección.
function parar(raiz, extra) {
  const original = process.stderr.write;
  process.stderr.write = () => true;
  try {
    for (const activo of [false, true]) {
      const r = procesarSubagentStop({ agent_type: "builder", stop_hook_active: activo, ...extra }, { cwd: raiz });
      if (r.status === 0) break;
    }
  } finally { process.stderr.write = original; }
}

test("S1: ruta absoluta del plan en ticket queda DONE", () => conProyecto({ [PLAN]: "status: in progress" }, (raiz) => {
  parar(raiz, { last_assistant_message: json(join(raiz, PLAN)), agent_transcript_path: transcripcion(raiz, { tramo: 1 }) });
  assert.deepEqual(registros(raiz, PLAN).map((r) => r.terminacion.resultado), ["DONE"]);
}));

test("S1-pi: Pi también acepta la ruta absoluta", () => conProyecto({ [PLAN]: "status: in progress" }, (raiz) => {
  const entradas = [
    { type: "message", message: { role: "user", content: `FLUCASTR-LAUNCH: plan=${PLAN}; segment=1; desde=${DESDE}` } },
    { type: "message", message: { role: "assistant", content: json(join(raiz, PLAN)) } },
  ];
  registrarCierre({ cwd: raiz, entradas });
  assert.equal(registros(raiz, PLAN)[0].terminacion.resultado, "DONE");
}));

test("S2: plan con segment: y retorno JSON queda DONE con su tramo", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: json(PLAN), agent_transcript_path: transcripcion(raiz) });
  assert.deepEqual(registros(raiz, PLAN).map((r) => [r.terminacion.resultado, r.tramo]), [["DONE", 2]]);
}));

test("S3: parada con retorno vacío no escribe en el plan de otro", () => conProyecto({ [PLAN]: "status: done\nsegment: 2", [AJENO]: "status: partial\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(PLAN) }) });
  assert.deepEqual(registros(raiz, AJENO), []);
}));

test("S3: builder sin marcador de lanzamiento no escribe en ningún plan", () => conProyecto({ [AJENO]: "status: partial\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "Revisión terminada.", agent_transcript_path: transcripcion(raiz, { marcador: false }) });
  assert.deepEqual(registros(raiz, AJENO), []);
}));

test("S4: informe entregado por SubagentHandback deja DONE y kit-await sale con 0", async () => {
  const raiz = mkdtempSync(join(tmpdir(), "observador-repro-"));
  const original = console.log;
  try {
    for (const [ruta, meta] of [[PLAN, "status: in progress\nsegment: 2"], [AJENO, "status: partial"]]) {
      mkdirSync(join(raiz, ruta, ".."), { recursive: true });
      writeFileSync(join(raiz, ruta), `---\n${meta}\n---\n`);
    }
    parar(raiz, { last_assistant_message: "", agent_transcript_path: transcripcion(raiz, { handback: json(PLAN) }) });
    const salida = [];
    console.log = (m) => salida.push(m);
    const codigo = await esperar({ plan: PLAN, raiz, desde: DESDE, tramo: 2, limite: 20 });
    console.log = original;
    assert.equal(codigo, 0, salida.join(" "));
  } finally { console.log = original; rmSync(raiz, { recursive: true, force: true }); }
});

test("S5: parada mientras espera un proceso en segundo plano no registra término", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "verify sigue corriendo; espero.", agent_transcript_path: transcripcion(raiz, { enSegundoPlano: true }) });
  assert.deepEqual(registros(raiz, PLAN), []);
}));

test("S6: dos paradas con el mismo informe dejan un solo término", () => conProyecto({ [PLAN]: "status: in progress" }, (raiz) => {
  const extra = { last_assistant_message: `DONE: plan=${PLAN}; verify=pasa`, agent_transcript_path: transcripcion(raiz, { tramo: 1 }) };
  parar(raiz, extra);
  parar(raiz, extra);
  assert.equal(registros(raiz, PLAN).length, 1);
}));

test("control: un retorno que incumple el contrato sigue quedando INVALIDO", () => conProyecto({ [PLAN]: "status: in progress\nsegment: 2" }, (raiz) => {
  parar(raiz, { last_assistant_message: "todo listo", agent_transcript_path: transcripcion(raiz) });
  assert.deepEqual(registros(raiz, PLAN).map((r) => r.terminacion.resultado), ["INVALIDO"]);
}));
