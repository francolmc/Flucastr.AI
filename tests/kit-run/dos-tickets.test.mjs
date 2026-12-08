// Modo ticket (A2): dos tickets del mismo plan corren seguidos con kit run, sin re-sellar el plan y sin que el
// ticket 2 rechace los archivos del 1. Herramientas falsas (builder, verify, revisor); sin red ni CLIs reales.
// Los temporales se borran al salir, también si una prueba falla.
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { execFileSyncSeguro, spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { sellarPlan, verificarSello } from "../../tools/run/preflight.mjs";

const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const CHECK_A = "node -e \"process.exit(require('fs').existsSync('creado-a.txt')?0:1)\"";
const CHECK_B = "node -e \"process.exit(require('fs').existsSync('creado-b.txt')?0:1)\"";
const CABECERA = `#!${process.execPath}\n`;

const dir = mkdtempSync(join(tmpdir(), "kit-run-dos-tickets-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);

// Builder simulado: lee el ticket de la línea de ejecución, crea su archivo y escribe su evidencia en tickets/.
const BUILDER = `${CABECERA}import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.DT_LOG, JSON.stringify({ prompt }) + "\\n");
const m = prompt.match(/Execute ticket changes\\/prueba\\/tickets\\/ticket-([12])\\.md/);
if (!m) { console.log("BLOCKED: sin ticket"); process.exit(1); }
const n = m[1];
const archivo = n === "1" ? "creado-a.txt" : "creado-b.txt";
const check = n === "1" ? ${JSON.stringify(CHECK_A)} : ${JSON.stringify(CHECK_B)};
writeFileSync(join(process.cwd(), archivo), "hecho\\n");
writeFileSync(join(process.cwd(), "changes/prueba/tickets/evidencia-" + n + ".md"), "$ " + check + "\\nexit 0\\n");
console.log("DONE: plan=${PLAN_REL}; segment=" + n + "; verify=pasa");
`;
const VERIFICACION = `${CABECERA}console.log("verify: ok");\n`;
const REVISOR = `${CABECERA}import { readFileSync } from "node:fs";
readFileSync(0, "utf8");
console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));
`;
for (const [nombre, cuerpo] of Object.entries({ "builder.mjs": BUILDER, "verify.mjs": VERIFICACION, "revisor.mjs": REVISOR })) {
  writeFileSync(join(bin, nombre), cuerpo);
  chmodSync(join(bin, nombre), 0o755);
}

const plan = (segmento) => `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: ${segmento}
---
# Prueba de dos tickets

## Scope
- \`creado-a.txt\`
- \`creado-b.txt\`
Scope ampliable para registros del cambio: \`changes/prueba/decisions.md\`, \`changes/prueba/notes.md\`, \`changes/prueba/progress.jsonl\`, \`changes/prueba/progress-resumen.md\`, \`changes/prueba/runs.jsonl\`

## Steps
### Segment 1 — Story: prueba
Acceptance:
- A1: creado-a.txt existe; check with \`${CHECK_A}\`; expect exit 0.
TODO:
- [ ] crear creado-a.txt. Check: \`${CHECK_A}\`; expect exit 0.

### Segment 2 — Story: prueba
Acceptance:
- A2: creado-b.txt existe; check with \`${CHECK_B}\`; expect exit 0.
TODO:
- [ ] crear creado-b.txt. Check: \`${CHECK_B}\`; expect exit 0.

## Verification
\`./verify\`
`;

const ticket = (n, archivo, check) => `# Ticket ${n}: crear ${archivo}

## Goal
El archivo ${archivo} existe al terminar.

## Files you may edit
- \`${archivo}\`

## Context
- \`${archivo}\`: único archivo de este tramo.

## Acceptance
- \`${check}\`; expect exit 0.

## Return
The first line is the JSON return, with the ticket path as \`ticket\`: \`{"ticket":"changes/prueba/tickets/ticket-${n}.md","status":"done|blocked","reason":null|"<REASON>","note":"<one line>"}\`. Then the changed paths and the tail of the check output.
`;

function git(raiz, ...a) {
  execFileSyncSeguro("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", ...a], { cwd: raiz, encoding: "utf8" });
}

// Repo con el plan en segment 1 y los dos tickets; el plan queda sellado antes de la primera corrida.
function repo(nombre) {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), plan(1));
  writeFileSync(join(raiz, "changes/prueba/tickets/ticket-1.md"), ticket(1, "creado-a.txt", CHECK_A));
  writeFileSync(join(raiz, "changes/prueba/tickets/ticket-2.md"), ticket(2, "creado-b.txt", CHECK_B));
  sellarPlan(join(raiz, PLAN_REL));
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");
  return raiz;
}

function correr(raiz, log) {
  const env = {
    ...process.env,
    KIT_PROGRESO: "0",
    KIT_RUN_BUILDER: join(bin, "builder.mjs"),
    KIT_RUN_REVIEWER: join(bin, "revisor.mjs"),
    KIT_RUN_VERIFY: join(bin, "verify.mjs"),
    DT_LOG: log,
  };
  delete env.FLUCASTR_MODELOS;
  return spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz], { encoding: "utf8", env });
}

const estadoDe = (raiz) => readFileSync(join(raiz, PLAN_REL), "utf8").match(/^status: (.+)$/m)?.[1];

describe("dos tickets seguidos con kit run (A2)", () => {
  test("el ticket 1 y el ticket 2 terminan DONE sin re-sellar el plan", () => {
    const raiz = repo("dos");
    const planPath = join(raiz, PLAN_REL);
    const log = join(dir, "dos.log");
    writeFileSync(log, "");

    const primera = correr(raiz, log);
    assert.equal(primera.status, 0, primera.stdout + primera.stderr);
    assert.match(primera.stdout, /^DONE: /);
    assert.ok(existsSync(join(raiz, "creado-a.txt")), "el ticket 1 crea creado-a.txt");
    assert.equal(verificarSello(planPath).estado, "ok", "la evidencia del ticket 1 no debe romper el sello");

    // El planner avanza el tramo y deja el plan aprobado para el ticket 2; no vuelve a sellar.
    writeFileSync(planPath, readFileSync(planPath, "utf8").replace(/^segment: 1$/m, "segment: 2").replace(/^status: done$/m, "status: approved"));

    const segunda = correr(raiz, log);
    assert.equal(segunda.status, 0, segunda.stdout + segunda.stderr);
    assert.match(segunda.stdout, /^DONE: /);
    assert.ok(existsSync(join(raiz, "creado-b.txt")), "el ticket 2 crea creado-b.txt");

    const prompts = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).prompt);
    assert.equal(prompts.length, 2, "un builder por ticket");
    assert.ok(prompts[0].includes("Execute ticket changes/prueba/tickets/ticket-1.md"));
    assert.ok(prompts[1].includes("Execute ticket changes/prueba/tickets/ticket-2.md"));
    assert.equal(estadoDe(raiz), "done");
  });
});
