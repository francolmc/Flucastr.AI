// R05: con `tickets/` junto al plan, el builder recibe solo su ticket (A1); sin `tickets/` el prompt no cambia (A2).
// Corre runtime/kit-run.mjs en un repo git temporal con builder, verificación y revisor falsos, y lee el prompt que
// el builder recibe por stdin. Sin red, sin CLIs reales; el temporal se borra al salir, también si una prueba falla.
// D-14: el plan del ticket no lleva casilla marcada ni evidencia propia; la evidencia la escribe el builder en tickets/.
// Las pruebas de cierre (corte, puerta o revisor fallidos) fijan que un plan con ticket nunca queda en status done.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { promptBuilder, promptRevisor } from "../../tools/run/prompts.mjs";
import { leerMarcador } from "../../adapters/pi/termination.mjs";

const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const CONTRATO = readFileSync(fileURLToPath(new URL("../../core/agents/builder.md", import.meta.url)), "utf8")
  .replace(/^---\n[\s\S]*?\n---\n/, "").trim();
const SKILL = readFileSync(fileURLToPath(new URL("../../core/skills/execute-plan/SKILL.md", import.meta.url)), "utf8")
  .replace(/^---\n[\s\S]*?\n---\n/, "").trim();
const DETALLE = fileURLToPath(new URL("../../core/skills/execute-plan/references/detalle.md", import.meta.url));
const RAIZ_KIT = fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/, "");
const PROCEDIMIENTO = [
  "Skill execute-plan (included here; this is the procedure to follow, do not search for it):",
  SKILL,
  "",
  `Supporting file of the skill, read it when the skill says so: ${DETALLE}`,
  `Kit root: "${RAIZ_KIT}". Where the skill says \`node scripts/<x>\`, run \`node "${RAIZ_KIT}/scripts/<x>"\`.`,
].join("\n");
const PREFIJO_PROMPT = `Builder contract:\n${CONTRATO}\n\n---\n${PROCEDIMIENTO}\n\n---\n`;
const PLAN_REL = "changes/prueba/plan.md";
const TICKET_REL = "changes/prueba/tickets/ticket-1.md";
const EVIDENCIA_REL = "changes/prueba/tickets/evidencia-1.md";
const LINEA_PLAN = `Execute plan ${PLAN_REL} (segment: 1) using the execute-plan skill. Respond with the return line.`;
const LINEA_TICKET = `Execute ticket ${TICKET_REL} using the execute-plan skill. Launched by \`kit run\`: it gates approval, runs Verification and the gate, and owns the plan status. Write the check evidence to ${EVIDENCIA_REL} without labels. Respond with the return line.`;

const CHECK = "node -e \"process.exit(require('fs').existsSync('creado.txt')?0:1)\"";
// Variante lenta: la puerta tarda lo bastante para cortar kit run mientras corre.
const CHECK_LENTO = "node -e \"setTimeout(() => process.exit(require('fs').existsSync('creado.txt')?0:1), 2500)\"";

// Sin casilla marcada y sin sección Evidence: la evidencia del ticket llega solo por tickets/ (D-14).
const PLAN = `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: 1
---
# Prueba de ticket

## Scope
- \`creado.txt\`
Scope ampliable para registros del cambio: \`changes/prueba/decisions.md\`, \`changes/prueba/notes.md\`, \`changes/prueba/progress.jsonl\`, \`changes/prueba/progress-resumen.md\`, \`changes/prueba/runs.jsonl\`

## Steps
### Segment 1 — Story: prueba
Acceptance:
- A1: creado.txt existe; check with \`${CHECK}\`; expect exit 0.
TODO:
- [ ] crear creado.txt. Check: \`${CHECK}\`; expect exit 0.

## Verification
\`./verify\`
`;
// Mismo plan sin `segment:` ni cabecera de tramo: el ticket es el tramo 1 (D-15).
const PLAN_SIN_SEGMENTO = PLAN.replace("segment: 1\n", "").replace("### Segment 1 — Story: prueba\n", "");

const CABECERA = `#!${process.execPath}\n`;
// Builder simulado. Con ticket crea su archivo y su evidencia en tickets/ y no abre el plan; sin ticket crea su archivo
// y pone status done en el plan, como el real. TK_PAUSA=1 pausa la primera corrida; TK_CUELGA=1 no termina nunca;
// TK_SIN_EVIDENCIA=1 no escribe la evidencia del ticket.
const BUILDER = `${CABECERA}
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.TK_LOG, JSON.stringify({ prompt }) + "\\n");
const corridas = readFileSync(process.env.TK_LOG, "utf8").split("\\n").filter(Boolean).length;
if (process.env.TK_CUELGA === "1") setInterval(() => {}, 1000);
if (corridas === 1 && process.env.TK_PAUSA === "1") {
  console.log("PAUSED: plan=${PLAN_REL}; segment=1; motivo=verify; hecho=0/1; siguiente=crear creado.txt; no_intentado=verify falló");
  process.exit(0);
}
writeFileSync(join(process.cwd(), "creado.txt"), "hecho\\n");
if (prompt.includes("Execute ticket ${TICKET_REL} using")) {
  if (process.env.TK_SIN_EVIDENCIA !== "1") writeFileSync(join(process.cwd(), "${EVIDENCIA_REL}"), "$ " + process.env.TK_CHECK + "\\nexit 0\\n");
} else {
  const plan = join(process.cwd(), "${PLAN_REL}");
  writeFileSync(plan, readFileSync(plan, "utf8").replace(/^status: approved$/m, "status: done"));
}
console.log("DONE: plan=${PLAN_REL}; segment=1; verify=pasa");
`;
const VERIFICACION = `${CABECERA}console.log("verify: ok");\n`;
// Revisor simulado: APPROVED salvo TK_REVISOR=PAUSED. Con TK_LOG_REVISOR guarda el prompt que recibe por stdin (D-14).
const REVISOR = `${CABECERA}import { appendFileSync, readFileSync } from "node:fs";
const prompt = readFileSync(0, "utf8");
if (process.env.TK_LOG_REVISOR) appendFileSync(process.env.TK_LOG_REVISOR, JSON.stringify({ prompt }) + "\\n");
console.log(JSON.stringify({ veredicto: process.env.TK_REVISOR ?? "APPROVED", defectos: [], menores: [] }));
`;

const dir = mkdtempSync(join(tmpdir(), "kit-run-ticket-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);
for (const [nombre, cuerpo] of Object.entries({ "builder.mjs": BUILDER, "verify.mjs": VERIFICACION, "revisor.mjs": REVISOR })) {
  writeFileSync(join(bin, nombre), cuerpo);
  chmodSync(join(bin, nombre), 0o755);
}

function git(raiz, ...a) {
  const r = spawnSyncSeguro("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", ...a], { cwd: raiz, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout;
}

const estadoDe = (raiz) => readFileSync(join(raiz, PLAN_REL), "utf8").match(/^status: (.+)$/m)?.[1];

// Repo con el plan commiteado y el entorno de kit run. `conTicket` crea tickets/ con ticket-1.md, `soloCarpeta` crea tickets/ sin él.
function preparar(nombre, { conTicket = false, soloCarpeta = false, pausa = false, status = "approved", plan = PLAN, lento = false, entorno = {} } = {}) {
  const raiz = join(dir, nombre);
  const check = lento ? CHECK_LENTO : CHECK;
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), plan.split(CHECK).join(check).replace("status: approved", `status: ${status}`));
  if (conTicket || soloCarpeta) mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  if (conTicket) writeFileSync(join(raiz, TICKET_REL), `# Ticket 1: crear archivo\n\n## Goal\nEl archivo creado.txt existe al terminar.\n\n## Files you may edit\n- \`creado.txt\`\n\n## Context\n- \`creado.txt\`: único archivo que debe quedar creado; no hay API previa.\n\n## Acceptance\n- \`${CHECK}\`; expect exit 0.\n\n## Return\nThe first line is the JSON return, with the ticket path as \`ticket\`, so the builder does not open \`plan.md\`: \`{"ticket":"changes/prueba/tickets/ticket-1.md","status":"done|blocked","reason":null|"<REASON>","note":"<one line>"}\`. Then the changed paths and the tail of the check output.\n`);
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");
  const log = join(dir, `${nombre}.log`);
  writeFileSync(log, "");
  const env = {
    ...process.env,
    KIT_PROGRESO: "0",
    KIT_RUN_BUILDER: join(bin, "builder.mjs"),
    KIT_RUN_REVIEWER: join(bin, "revisor.mjs"),
    KIT_RUN_VERIFY: join(bin, "verify.mjs"),
    TK_LOG: log,
    TK_PAUSA: pausa ? "1" : "0",
    TK_CHECK: check,
    ...entorno,
  };
  delete env.FLUCASTR_MODELOS;
  return { raiz, log, env };
}

function leerResultado(raiz, log, r) {
  const prompts = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).prompt);
  return {
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    prompts,
    archivoCreado: existsSync(join(raiz, "creado.txt")),
    estadoPlan: estadoDe(raiz),
    intento: existsSync(join(raiz, "changes/prueba/runs.jsonl"))
      ? JSON.parse(readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").at(-1))
      : null,
  };
}

function correr(nombre, opciones = {}) {
  const { raiz, log, env } = preparar(nombre, opciones);
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz], { encoding: "utf8", env });
  return leerResultado(raiz, log, r);
}

// Lanza kit run en proceso aparte y lo corta con SIGKILL cuando la puerta empieza: un corte durante la puerta.
function cortarDurantePuerta(nombre) {
  const { raiz, log, env } = preparar(nombre, { conTicket: true, lento: true });
  return new Promise((resolver) => {
    const hijo = spawn(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz], { env, stdio: ["ignore", "ignore", "pipe"] });
    let salida = "";
    let cortado = false;
    hijo.stderr.on("data", (t) => {
      salida += t;
      if (!cortado && salida.includes("kit-run: puerta mecánica")) {
        cortado = true;
        hijo.kill("SIGKILL");
      }
    });
    hijo.on("close", (codigo, senal) => resolver({ cortado, codigo, senal, estadoPlan: estadoDe(raiz), log, raiz }));
  });
}

describe("promptBuilder con ticket (A1, A2)", () => {
  test("con ticket nombra el ticket y nunca la ruta del plan, también en el relanzamiento", () => {
    const primero = promptBuilder(PLAN_REL, 1, null, TICKET_REL);
    assert.equal(primero, `${PREFIJO_PROMPT}${LINEA_TICKET}`);
    assert.ok(!primero.includes(PLAN_REL));
    const ajuste = `Builder paused (motivo=verify): PAUSED: plan=${PLAN_REL}; segment=1`;
    const relanza = promptBuilder(PLAN_REL, 1, ajuste, TICKET_REL);
    assert.equal(relanza, `${PREFIJO_PROMPT}${LINEA_TICKET}\n\nFix before continuing:\nBuilder paused (motivo=verify): PAUSED: plan=(plan); segment=1`);
    assert.ok(!relanza.includes(PLAN_REL));
  });

  test("sin ticket el prompt es el de siempre, con y sin relanzamiento", () => {
    const base = promptBuilder(PLAN_REL, 1, null);
    assert.equal(base, `${PREFIJO_PROMPT}${LINEA_PLAN}`);
    const relanza = promptBuilder(PLAN_REL, 1, "ajuste");
    assert.equal(relanza, `${PREFIJO_PROMPT}${LINEA_PLAN}\n\nFix before continuing:\najuste`);
  });
});

describe("promptRevisor con la evidencia del ticket (D-14)", () => {
  const sinEvidencia = promptRevisor(PLAN_REL, "diff", { tipo: "x" }, undefined, undefined);

  test("con ticket el revisor recibe la ruta de tickets/evidencia-<n>.md", () => {
    const con = promptRevisor(PLAN_REL, "diff", { tipo: "x" }, undefined, undefined, EVIDENCIA_REL);
    assert.ok(con.includes(EVIDENCIA_REL), "la ruta de la evidencia aparece en el prompt del revisor");
  });

  test("sin ticket el prompt del revisor no cambia", () => {
    assert.equal(promptRevisor(PLAN_REL, "diff", { tipo: "x" }, undefined, undefined, undefined), sinEvidencia);
    assert.ok(!sinEvidencia.includes("evidencia-"));
  });
});

// Prompts que el revisor falso recibió por stdin, en el orden de lanzamiento.
function promptsDelRevisor(log) {
  return existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).prompt) : [];
}

describe("kit run entrega al revisor la evidencia del ticket (D-14, A2)", () => {
  test("con ticket el revisor recibe la ruta de tickets/evidencia-<n>.md por el flujo real", () => {
    const log = join(dir, "stdin-revisor-con-ticket.jsonl");
    const r = correr("revisor-con-ticket", { conTicket: true, entorno: { TK_LOG_REVISOR: log } });
    assert.equal(r.status, 0, r.stderr);
    const prompts = promptsDelRevisor(log);
    assert.equal(prompts.length, 1, "un revisor");
    assert.ok(prompts[0].includes(`Ticket evidence: ${EVIDENCIA_REL}`), "el prompt del revisor nombra la evidencia del ticket");
  });

  test("sin ticket el revisor no recibe evidencia del ticket", () => {
    const log = join(dir, "stdin-revisor-sin-ticket.jsonl");
    const r = correr("revisor-sin-ticket", { entorno: { TK_LOG_REVISOR: log } });
    assert.equal(r.status, 0, r.stderr);
    const prompts = promptsDelRevisor(log);
    assert.equal(prompts.length, 1, "un revisor");
    assert.ok(!prompts[0].includes("Ticket evidence:"), "sin ticket el prompt del revisor no lleva evidencia");
  });
});

describe("kit run con tickets/ (A1, A2)", () => {
  test("primer lanzamiento y relanzamiento reciben solo el ticket", () => {
    const r = correr("con-ticket", { conTicket: true, pausa: true });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.prompts.length, 2, "un lanzamiento y un relanzamiento");
    for (const prompt of r.prompts) {
      assert.ok(prompt.includes(LINEA_TICKET), "la línea de ejecución nombra el ticket");
      assert.ok(!prompt.includes(PLAN_REL), "el prompt no contiene la ruta del plan");
      assert.ok(prompt.includes("`kit run` gates approval"), "el procedimiento comunica garantías reales de kit run");
      assert.ok(prompt.includes("uses repo root"), "el runtime establece el repositorio de trabajo");
      assert.ok(prompt.includes("owns status"), "el runtime conserva la propiedad del estado");
      assert.ok(prompt.includes("others guarantee none"), "no presume garantías de otros lanzadores");
      assert.ok(prompt.includes("it gates approval"), "la línea declara la garantía de la puerta");
      assert.ok(prompt.includes("owns the plan status"), "la línea declara que kit run conserva el estado");
    }
    assert.equal(r.archivoCreado, true, "el builder termina creando solo el artefacto del ticket");
    assert.equal(r.estadoPlan, "done", "kit run gestiona el estado del plan después del builder");
    assert.match(r.stdout, /^DONE: /, "kit run devuelve éxito solo después de completar sus puertas");
    assert.equal(r.intento.resultado, "DONE");
    assert.equal(r.intento.puerta, "pasa");
    assert.ok(r.intento.verify_ms >= 0, "kit run registra la verificación posterior");
    assert.ok(r.prompts[1].includes("Fix before continuing:"));
  });

  test("tickets/ sin el ticket del tramo sale con 2 y no lanza al builder", () => {
    const r = correr("sin-ticket", { soloCarpeta: true });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /falta changes\/prueba\/tickets\/ticket-1\.md/);
    assert.equal(r.prompts.length, 0);
  });

  test("un plan no aprobado sale con 2 y no lanza al builder, aun con ticket", () => {
    const r = correr("no-aprobado", { conTicket: true, status: "in progress" });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /solo se ejecuta con «approved»/);
    assert.equal(r.prompts.length, 0);
  });

  test("sin tickets/ el primer prompt es el de siempre", () => {
    const r = correr("sin-carpeta");
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.prompts.length, 1);
    assert.equal(r.prompts[0], `${PREFIJO_PROMPT}${LINEA_PLAN}`);
    assert.equal(r.estadoPlan, "done", "sin ticket el builder pone done y kit run lo confirma tras APPROVED");
  });
});

describe("kit run con ticket: la puerta, el corte y el revisor nunca dejan done (D-14, A2)", () => {
  test("un plan con tickets y sin segment: corre como tramo 1 y la puerta pasa", () => {
    const r = correr("ticket-sin-segmento", { conTicket: true, plan: PLAN_SIN_SEGMENTO });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^DONE: /);
    assert.equal(r.intento.puerta, "pasa", "la puerta en modo ticket corre con segment 1, no como no verificable");
    assert.equal(r.estadoPlan, "done");
    assert.ok(r.prompts[0].includes(LINEA_TICKET));
  });

  test("sin evidencia en tickets/ la puerta bloquea y el plan no queda done", () => {
    const r = correr("ticket-sin-evidencia", { conTicket: true, entorno: { TK_SIN_EVIDENCIA: "1" } });
    assert.equal(r.status, 1, r.stdout);
    assert.notEqual(r.estadoPlan, "done", "una puerta fallida nunca deja done");
    assert.equal(r.intento.puerta, "falla");
    assert.ok(r.prompts.length > 1, "la falla de la puerta relanza al builder con el ticket");
  });

  test("un corte del builder por tope antes de la aprobación no deja done", () => {
    const r = correr("ticket-corte-builder", { conTicket: true, entorno: { TK_CUELGA: "1", KIT_RUN_TOPE_MS: "1500" } });
    assert.equal(r.status, 1, r.stdout);
    assert.notEqual(r.estadoPlan, "done", "un corte antes de APPROVED no deja done");
  });

  test("un corte de kit run durante la puerta no deja done", async () => {
    const r = await cortarDurantePuerta("ticket-corte-puerta");
    assert.equal(r.cortado, true, "la puerta llegó a empezar");
    assert.notEqual(r.estadoPlan, "done", "un corte durante la puerta no deja falso éxito");
  });

  test("un revisor que pausa no deja done", () => {
    const r = correr("ticket-revisor-pausa", { conTicket: true, entorno: { TK_REVISOR: "PAUSED" } });
    assert.equal(r.status, 1, r.stdout);
    assert.notEqual(r.estadoPlan, "done", "un revisor que no aprueba no deja done");
    assert.match(r.stdout, /^PAUSED: /);
  });
});

describe("marcador de Pi con ticket= (A2)", () => {
  const entradas = (texto) => [{ type: "message", message: { role: "user", content: [{ type: "text", text: texto }] } }];

  test("sin ticket= sigue leyendo plan, tramo y desde", () => {
    const m = leerMarcador(entradas("FLUCASTR-LAUNCH: plan=changes/prueba/plan.md; segment=1; desde=7"));
    assert.deepEqual(m, { plan: "changes/prueba/plan.md", tramo: 1, desde: 7 });
  });

  test("con ticket= devuelve la misma forma", () => {
    const m = leerMarcador(entradas(`Task: FLUCASTR-LAUNCH: plan=changes/prueba/plan.md; segment=1; ticket=${TICKET_REL}; desde=7`));
    assert.deepEqual(m, { plan: "changes/prueba/plan.md", tramo: 1, desde: 7 });
  });
});
