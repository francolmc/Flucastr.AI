// R05: con `tickets/` junto al plan, el builder recibe solo su ticket (A1); sin `tickets/` el prompt no cambia (A2).
// Corre runtime/kit-run.mjs en un repo git temporal con builder, verificación y revisor falsos, y lee el prompt que
// el builder recibe por stdin. Sin red, sin CLIs reales; el temporal se borra al salir, también si una prueba falla.

import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { promptBuilder } from "../../tools/run/prompts.mjs";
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
  `Kit root: ${RAIZ_KIT}. Where the skill says \`node scripts/<x>\`, run \`node ${RAIZ_KIT}/scripts/<x>\`.`,
].join("\n");
const PREFIJO_PROMPT = `Builder contract:\n${CONTRATO}\n\n---\n${PROCEDIMIENTO}\n\n---\n`;
const PLAN_REL = "changes/prueba/plan.md";
const TICKET_REL = "changes/prueba/tickets/ticket-1.md";
const LINEA_PLAN = `Execute plan ${PLAN_REL} (segment: 1) using the execute-plan skill. Respond with the return line.`;
const LINEA_TICKET = `Execute ticket ${TICKET_REL} using the execute-plan skill. Respond with the return line.`;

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
- A1: creado.txt existe; check with \`node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"\`; expect exit 0.
TODO:
- [x] crear creado.txt. Check: \`node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"\`; expect exit 0.

## Verification
\`./verify\`

## Evidence
A1:
$ node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"
exit 0
`;

const CABECERA = `#!${process.execPath}\n`;
// Builder simulado de ticket: guarda el prompt, no abre ni modifica el plan y crea solo el archivo autorizado.
// Con TK_PAUSA=1 la primera corrida pausa; la segunda termina.
const BUILDER = `${CABECERA}
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.TK_LOG, JSON.stringify({ prompt }) + "\\n");
const corridas = readFileSync(process.env.TK_LOG, "utf8").split("\\n").filter(Boolean).length;
if (corridas === 1 && process.env.TK_PAUSA === "1") {
  console.log("PAUSED: plan=${PLAN_REL}; segment=1; motivo=verify; hecho=0/1; siguiente=crear creado.txt; no_intentado=verify falló");
  process.exit(0);
}
writeFileSync(join(process.cwd(), "creado.txt"), "hecho\\n");
console.log("DONE: plan=${PLAN_REL}; segment=1; verify=pasa");
`;
const VERIFICACION = `${CABECERA}console.log("verify: ok");\n`;
const REVISOR = `${CABECERA}console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));\n`;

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

// Repo con el plan commiteado; `conTicket` crea tickets/ con ticket-1.md, `soloCarpeta` crea tickets/ sin él.
function correr(nombre, { conTicket = false, soloCarpeta = false, pausa = false, status = "approved" } = {}) {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), PLAN.replace("status: approved", `status: ${status}`));
  if (conTicket || soloCarpeta) mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  if (conTicket) writeFileSync(join(raiz, TICKET_REL), `# Ticket 1: crear archivo\n\n## Goal\nEl archivo creado.txt existe al terminar.\n\n## Files you may edit\n- \`creado.txt\`\n\n## Context\n- \`creado.txt\`: único archivo que debe quedar creado; no hay API previa.\n\n## Acceptance\n- \`node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"\`; expect exit 0.\n\n## Return\nThe first line is the JSON return, with the ticket path as \`ticket\`, so the builder does not open \`plan.md\`: \`{"ticket":"changes/prueba/tickets/ticket-1.md","status":"done|blocked","reason":null|"<REASON>","note":"<one line>"}\`. Then the changed paths and the tail of the check output.\n`);
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");
  const log = join(dir, `${nombre}.log`);
  writeFileSync(log, "");
  const entorno = {
    ...process.env,
    KIT_PROGRESO: "0",
    KIT_RUN_BUILDER: join(bin, "builder.mjs"),
    KIT_RUN_REVIEWER: join(bin, "revisor.mjs"),
    KIT_RUN_VERIFY: join(bin, "verify.mjs"),
    TK_LOG: log,
    TK_PAUSA: pausa ? "1" : "0",
  };
  delete entorno.FLUCASTR_MODELOS;
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz], { encoding: "utf8", env: entorno });
  const prompts = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).prompt);
  return {
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    prompts,
    archivoCreado: existsSync(join(raiz, "creado.txt")),
    estadoPlan: readFileSync(join(raiz, PLAN_REL), "utf8").match(/^status: (.+)$/m)?.[1],
    intento: existsSync(join(raiz, "changes/prueba/runs.jsonl"))
      ? JSON.parse(readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").trim().split("\n").at(-1))
      : null,
  };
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
