// R07 (A1): con tickets/ junto al plan, kit-scope contrasta contra `## Files you may edit` del ticket (D-01) y
// kit-check ejecuta el `## Acceptance` del ticket como filas A# (D-02). Sin tickets/ el comportamiento no cambia.
// Repos git temporales en $TMPDIR; se borran al salir, también si una prueba falla.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { execFileSyncSeguro, spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const KIT_SCOPE = fileURLToPath(new URL("../../scripts/kit-scope.mjs", import.meta.url));
const KIT_CHECK = fileURLToPath(new URL("../../scripts/kit-check.mjs", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const TICKET_REL = "changes/prueba/tickets/ticket-1.md";
const dir = mkdtempSync(join(tmpdir(), "kit-scope-ticket-"));
after(() => rmSync(dir, { recursive: true, force: true }));

// El plan autoriza a.txt y b.txt; el ticket solo a.txt. Con ticket manda el ticket.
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
- \`a.txt\`
- \`b.txt\`

## Steps
### Segment 1 — Story: prueba
Acceptance:
- A1: a.txt existe; check with \`node -e "process.exit(0)"\`; expect exit 0.
TODO:
- [ ] escribir a.txt.

## Verification
\`./verify\`
`;

const ticket = (acceptance = "- `node -e \"process.exit(0)\"`; expect exit 0.") => `# Ticket 1: prueba

## Goal
Escribir a.txt.

## Files you may edit
- \`a.txt\`

## Acceptance
${acceptance}

## Return
DONE
`;

// Repo con el plan (y opcionalmente el ticket) commiteado; después se crean los cambios de cada caso.
function repo(nombre, { conTicket, ticketTexto } = {}) {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), PLAN);
  if (conTicket) {
    mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
    writeFileSync(join(raiz, TICKET_REL), ticketTexto ?? ticket());
  }
  const git = (...a) => execFileSyncSeguro("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", ...a], { cwd: raiz, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-q", "-m", "base");
  return raiz;
}

function kitScope(raiz) {
  const r = spawnSyncSeguro(process.execPath, [KIT_SCOPE, PLAN_REL, "--json"], { cwd: raiz, encoding: "utf8" });
  return { status: r.status, filas: JSON.parse(r.stdout).filas };
}

describe("kit-scope con ticket (A1, D-01)", () => {
  test("un archivo fuera del ticket se rechaza aunque el plan lo autorice", () => {
    const raiz = repo("fuera", { conTicket: true });
    writeFileSync(join(raiz, "a.txt"), "ok\n");
    writeFileSync(join(raiz, "b.txt"), "fuera\n");
    const r = kitScope(raiz);
    assert.equal(r.status, 1);
    assert.ok(r.filas.some(f => f.nivel === "error" && f.elemento === "b.txt" && /fuera de Scope/.test(f.mensaje)), JSON.stringify(r.filas));
    assert.ok(r.filas.some(f => f.nivel === "ok" && f.elemento === "a.txt"), JSON.stringify(r.filas));
  });

  test("archivos dentro del ticket y los registros del cambio pasan", () => {
    const raiz = repo("dentro", { conTicket: true });
    writeFileSync(join(raiz, "a.txt"), "ok\n");
    writeFileSync(join(raiz, "changes/prueba/runs.jsonl"), "{}\n");
    const r = kitScope(raiz);
    assert.equal(r.status, 0, JSON.stringify(r.filas));
  });

  test("sin tickets/ el Scope del plan manda como antes (A1, no cambia)", () => {
    const raiz = repo("sin-ticket", { conTicket: false });
    writeFileSync(join(raiz, "b.txt"), "del plan\n");
    const r = kitScope(raiz);
    assert.equal(r.status, 0, JSON.stringify(r.filas));
  });
});

describe("kit-check con ticket (A1, D-02)", () => {
  test("una comprobación roja del ticket bloquea con comando y cola", () => {
    const raiz = repo("rojo", { conTicket: true, ticketTexto: ticket("- `node -e \"console.log('falta algo'); process.exit(1)\"`; expect exit 0.") });
    const r = spawnSyncSeguro(process.execPath, [KIT_CHECK, PLAN_REL, "--json"], { cwd: raiz, encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    const { filas } = JSON.parse(r.stdout);
    assert.equal(filas.length, 1);
    assert.equal(filas[0].id, "A1");
    assert.equal(filas[0].estado, "falla");
    assert.match(filas[0].comando, /process\.exit\(1\)/);
    assert.match(filas[0].cola, /falta algo/);
  });

  test("una comprobación verde del ticket pasa con su A# (D-02)", () => {
    const raiz = repo("verde", { conTicket: true });
    const r = spawnSyncSeguro(process.execPath, [KIT_CHECK, PLAN_REL, "--json"], { cwd: raiz, encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(JSON.parse(r.stdout).filas[0].estado, "pasa");
  });
});

// Dos tickets: el ticket N acepta la unión de los archivos de los tickets 1..N; el 1 no acepta los del 2 (A3, D-02).
describe("kit-scope con dos tickets: alcance acumulado (A3, D-02)", () => {
  const planDos = (segmento) => `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: ${segmento}
---
# Prueba de dos tickets

## Scope
- \`a.txt\`
- \`b.txt\`
- \`c.txt\`

## Steps
### Segment 1 — Story: prueba
TODO:
- [ ] escribir a.txt.

### Segment 2 — Story: prueba
TODO:
- [ ] escribir b.txt.

## Verification
\`./verify\`
`;
  const ticketDe = (n, archivo) => `# Ticket ${n}: prueba

## Goal
Escribir ${archivo}.

## Files you may edit
- \`${archivo}\`

## Acceptance
- \`node -e "process.exit(0)"\`; expect exit 0.

## Return
DONE
`;

  function repoDos(nombre, segmento) {
    const raiz = join(dir, nombre);
    mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
    writeFileSync(join(raiz, PLAN_REL), planDos(segmento));
    writeFileSync(join(raiz, "changes/prueba/tickets/ticket-1.md"), ticketDe(1, "a.txt"));
    writeFileSync(join(raiz, "changes/prueba/tickets/ticket-2.md"), ticketDe(2, "b.txt"));
    const git = (...a) => execFileSyncSeguro("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", ...a], { cwd: raiz, encoding: "utf8" });
    git("init", "-q", "-b", "main");
    git("add", "-A");
    git("commit", "-q", "-m", "base");
    return raiz;
  }

  const scopeConSegmento = (raiz) => {
    const r = spawnSyncSeguro(process.execPath, [KIT_SCOPE, PLAN_REL, "--json"], { cwd: raiz, encoding: "utf8" });
    return { status: r.status, filas: JSON.parse(r.stdout).filas };
  };

  test("el ticket 2 acepta archivos de 1 y 2 y rechaza otros", () => {
    const raiz = repoDos("dos-tickets-2", 2);
    writeFileSync(join(raiz, "a.txt"), "del ticket 1\n");
    writeFileSync(join(raiz, "b.txt"), "del ticket 2\n");
    writeFileSync(join(raiz, "c.txt"), "ni de uno ni de otro\n");
    const r = scopeConSegmento(raiz);
    assert.equal(r.status, 1, JSON.stringify(r.filas));
    assert.ok(!r.filas.some(f => f.nivel === "error" && f.elemento === "a.txt"), JSON.stringify(r.filas));
    assert.ok(!r.filas.some(f => f.nivel === "error" && f.elemento === "b.txt"), JSON.stringify(r.filas));
    assert.ok(r.filas.some(f => f.nivel === "error" && f.elemento === "c.txt" && /fuera de Scope/.test(f.mensaje)), JSON.stringify(r.filas));
  });

  test("el ticket 1 rechaza los archivos del ticket 2", () => {
    const raiz = repoDos("dos-tickets-1", 1);
    writeFileSync(join(raiz, "a.txt"), "del ticket 1\n");
    writeFileSync(join(raiz, "b.txt"), "del ticket 2\n");
    const r = scopeConSegmento(raiz);
    assert.equal(r.status, 1, JSON.stringify(r.filas));
    assert.ok(r.filas.some(f => f.nivel === "error" && f.elemento === "b.txt" && /fuera de Scope/.test(f.mensaje)), JSON.stringify(r.filas));
    assert.ok(!r.filas.some(f => f.nivel === "error" && f.elemento === "a.txt"), JSON.stringify(r.filas));
  });

  test("un ticket anterior sin Files you may edit no aporta rutas: sus archivos quedan fuera de Scope", () => {
    const raiz = join(dir, "previo-sin-alcance");
    mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
    writeFileSync(join(raiz, PLAN_REL), planDos(2));
    writeFileSync(join(raiz, "changes/prueba/tickets/ticket-1.md"), "# Ticket 1: prueba\n\n## Goal\nEscribir a.txt.\n\n## Acceptance\n- `node -e \"process.exit(0)\"`; expect exit 0.\n\n## Return\nDONE\n");
    writeFileSync(join(raiz, "changes/prueba/tickets/ticket-2.md"), ticketDe(2, "b.txt"));
    const git = (...a) => execFileSyncSeguro("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", ...a], { cwd: raiz, encoding: "utf8" });
    git("init", "-q", "-b", "main");
    git("add", "-A");
    git("commit", "-q", "-m", "base");
    writeFileSync(join(raiz, "a.txt"), "del ticket 1\n");
    writeFileSync(join(raiz, "b.txt"), "del ticket 2\n");
    const r = scopeConSegmento(raiz);
    assert.equal(r.status, 1, JSON.stringify(r.filas));
    assert.ok(r.filas.some(f => f.nivel === "error" && f.elemento === "a.txt" && /fuera de Scope/.test(f.mensaje)), JSON.stringify(r.filas));
    assert.ok(!r.filas.some(f => f.nivel === "error" && f.elemento === "b.txt"), JSON.stringify(r.filas));
  });
});
