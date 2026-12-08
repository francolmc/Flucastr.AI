import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSyncSeguro } from '../../tools/spawn/sync-seguro.mjs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/review-plan.mjs');
const fixture = path.join(root, 'tests/review-plan/fixtures/ticket-valid.md');
const run = (file) => spawnSyncSeguro(process.execPath, [script, file], { encoding: 'utf8' });
const temporary = async (callback) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'review-plan-tickets-'));
  try { await callback(dir); } finally { await rm(dir, { recursive: true, force: true }); }
};

// A1: un plan grande falla por tamaño. Antes se probaba con los planes archivados P15 y P16, pero su peso venía en buena parte de
// ## Evidence y ## Notes (los escribe el builder y ya no cuentan para el tope); por eso se usan planes sintéticos cuyo exceso es del planner.
test('A1 a plan above 12288 bytes fails even with its exception; above 8192 fails without a valid exception; Evidence and Notes do not count', async () => temporary(async (dir) => {
  const cuerpo = (relleno) => `## Steps\n- [ ] Editar \`src/a.js\`. Check: \`node --check src/a.js\`\n\n## Scope\n${'x'.repeat(relleno)}\n`;
  const conExcepcion = path.join(dir, 'plan.md');
  await writeFile(conExcepcion, `${cuerpo(12400)}\nExcepción de tamaño: plan de migración por diseño\n`);
  const p15 = run(conExcepcion);
  assert.equal(p15.status, 1, p15.stdout);
  assert.match(p15.stdout, /plan\.md:1:.*12288 bytes/);
  const sinExcepcion = path.join(dir, 'sin', 'plan.md');
  await mkdir(path.dirname(sinExcepcion));
  await writeFile(sinExcepcion, `${cuerpo(8300)}\nExcepción de tamaño:\n`);
  const p16 = run(sinExcepcion);
  assert.equal(p16.status, 1, p16.stdout);
  assert.match(p16.stdout, /plan\.md:1:.*8192 bytes/);
  // El mismo plan, con el exceso dentro de ## Evidence, queda bajo el tope.
  const construido = path.join(dir, 'construido', 'plan.md');
  await mkdir(path.dirname(construido));
  await writeFile(construido, `${cuerpo(100)}\n## Evidence\n${'x'.repeat(12400)}\n`);
  assert.equal(run(construido).status, 0);
}));

// A2: tickets (ticket-*.md) con los límites de D-04.
test('A2 a valid ticket that follows ticket.md passes', async () => temporary(async (dir) => {
  const file = path.join(dir, 'ticket-valid.md');
  await writeFile(file, await readFile(fixture, 'utf8'));
  // El ticket cita D-01: su decisions.md vecino debe existir con esa fila.
  await writeFile(path.join(dir, 'decisions.md'), '| ID | Decision | Reason | Date | Status |\n|----|----------|--------|------|--------|\n| D-01 | The ticket layout of plan.md is opt-in with `format: 3`. | Opt-in. | 2026-12-02 | active |\n');
  const result = run(file);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
}));

test('A2 a ticket over 2048 bytes fails', async () => temporary(async (dir) => {
  const file = path.join(dir, 'ticket-grande.md');
  const valid = await readFile(fixture, 'utf8');
  await writeFile(file, valid + ' '.repeat(2049 - Buffer.byteLength(valid)));
  assert.equal(Buffer.byteLength(await readFile(file, 'utf8')), 2049);
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /ticket-grande\.md:1: el ticket supera 2048 bytes/);
}));

test('A2 a ticket with 4 files in Files you may edit fails', async () => temporary(async (dir) => {
  const file = path.join(dir, 'ticket-cuatro-archivos.md');
  const valid = await readFile(fixture, 'utf8');
  await writeFile(file, valid.replace('- `tests/a.test.mjs`', '- `tests/a.test.mjs`\n- `src/b.js`\n- `src/c.js`'));
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Files you may edit lista 4 rutas \(máximo 3\)/);
}));

test('A2 a ticket with 4 checks in Acceptance fails', async () => temporary(async (dir) => {
  const file = path.join(dir, 'ticket-cuatro-checks.md');
  const valid = await readFile(fixture, 'utf8');
  await writeFile(file, valid.replace('- `node --check src/a.js`; expect exit 0.', '- `node --check src/a.js`; expect exit 0.\n- `node --check tests/a.test.mjs`; expect exit 0.')
    .replace('## Return', '- `npm run lint`; expect exit 0.\n\n## Return'));
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Acceptance lista 4 comprobaciones \(máximo 3\)/);
}));

test('A2 a ticket without a required heading fails', async () => temporary(async (dir) => {
  const file = path.join(dir, 'ticket-sin-return.md');
  const valid = await readFile(fixture, 'utf8');
  await writeFile(file, valid.replace('## Return', '## Notas'));
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /el ticket no tiene ## Return/);
}));

// A2: «format: 3» (D-01): sin ## Steps; Goal, Scope, Tickets (tabla) y Acceptance; Superficie en exploracion.md.
const format3Plan = `---
format: 3
type: code
---
# Plan de tickets

## Goal
Entregar tickets.

## Scope
\`scripts/review-plan.mjs\`.

## Tickets
| id | objetivo | depende de | A# |
|----|----------|------------|----|
| T1 | validar tickets | ninguna | A1 |

## Acceptance
- A1: \`node --test tests/review-plan/tickets.test.mjs\`; expect exit 0.
`;

test('A2 a valid format 3 plan with a neighbor exploracion.md that has Superficie passes without Steps', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, format3Plan);
  await writeFile(path.join(dir, 'exploracion.md'), '## Findings\n- Superficie: `scripts/review-plan.mjs`\n');
  const result = run(file);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
  assert.doesNotMatch(result.stderr, /formato anterior/);
}));

test('A2 a format 3 plan of code without Superficie in exploracion.md warns', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, format3Plan);
  await writeFile(path.join(dir, 'exploracion.md'), '## Findings\nsin superficie\n');
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /plan de código: falta «Superficie:» en exploracion\.md/);
}));

test('A2 a format 3 plan without the Tickets table header warns', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, format3Plan.replace('| id | objetivo | depende de | A# |', '| id | objetivo |'));
  await writeFile(path.join(dir, 'exploracion.md'), '- Superficie: `scripts/review-plan.mjs`\n');
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /## Tickets necesita una tabla con cabecera «id \| objetivo \| depende de \| A#»/);
}));

test('A2 a format 3 plan without Scope warns', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, format3Plan.replace('## Scope', '## Alcance'));
  await writeFile(path.join(dir, 'exploracion.md'), '- Superficie: `scripts/review-plan.mjs`\n');
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /format: 3 requiere ## Scope/);
}));

// A4 (D-04): con tickets/ junto al plan, cada `check with` del tramo debe copiarse literal en el Acceptance de su ticket.
const planDeTramo = `---
status: approved
format: 2
type: code
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: 1
continuity: continuous
---
# Plan de prueba

## Goal
Escribir src/a.mjs.

## Exploration
- Superficie: \`src/a.mjs\`

## Scope
- \`src/a.mjs\`

## Steps
### Segment 1 — Story: a
Files: \`src/a.mjs\`
Acceptance:
- A1: \`src/a.mjs\` corre; check with \`node src/a.mjs\`; expect exit 0.
TODO:
- [ ] 1.1 Escribe \`src/a.mjs\`. Check: \`node src/a.mjs\`; expect exit 0.
Segment verification: \`node src/a.mjs\` — level 1; exit 0; covers A1.

## Verification
\`./verify\`
`;
const ticketConAcceptance = (acceptance) => `# Ticket 1: escribir a

## Goal
Escribir src/a.mjs.

## Files you may edit
- \`src/a.mjs\`

## Acceptance
${acceptance}

## Return
DONE or PAUSED, with the changed paths and the check output tail.
`;

test('A4 un comando del tramo que su ticket no copia literal avisa con el A# y el ticket', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, planDeTramo);
  await mkdir(path.join(dir, 'tickets'));
  await writeFile(path.join(dir, 'tickets', 'ticket-1.md'), ticketConAcceptance('- `node ./src/a.mjs`; expect exit 0.'));
  const result = run(file);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /A1/);
  assert.match(result.stdout, /ticket-1\.md/);
  assert.match(result.stdout, /node src\/a\.mjs/);
}));

test('A4 la copia literal del comando del tramo sale 0', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, planDeTramo);
  await mkdir(path.join(dir, 'tickets'));
  await writeFile(path.join(dir, 'tickets', 'ticket-1.md'), ticketConAcceptance('- `node src/a.mjs`; expect exit 0.'));
  const result = run(file);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
}));

test('A4 un A# sin check with en el tramo avisa cuando hay tickets/', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, planDeTramo.replace('; check with `node src/a.mjs`; expect exit 0.', '; expect exit 0.'));
  await mkdir(path.join(dir, 'tickets'));
  await writeFile(path.join(dir, 'tickets', 'ticket-1.md'), ticketConAcceptance('- `node src/a.mjs`; expect exit 0.'));
  const result = run(file);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /A1/);
  assert.match(result.stdout, /check with/);
}));

test('A4 sin tickets/ el plan no añade avisos de comandos', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, planDeTramo);
  const result = run(file);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
}));

test('A4 un tramo sin ticket no avisa', async () => temporary(async (dir) => {
  const dos = planDeTramo.replace('## Verification', `### Segment 2 — Story: b
Files: \`src/b.mjs\`
Acceptance:
- A2: \`src/b.mjs\` corre; check with \`node src/b.mjs\`; expect exit 0.
TODO:
- [ ] 2.1 Escribe \`src/b.mjs\`. Check: \`node src/b.mjs\`; expect exit 0.
Segment verification: \`node src/b.mjs\` — level 1; exit 0; covers A2.

## Verification`).replace('- `src/a.mjs`\n\n## Steps', '- `src/a.mjs`\n- `src/b.mjs`\n\n## Steps');
  const file = path.join(dir, 'plan.md');
  await writeFile(file, dos);
  await mkdir(path.join(dir, 'tickets'));
  await writeFile(path.join(dir, 'tickets', 'ticket-1.md'), ticketConAcceptance('- `node src/a.mjs`; expect exit 0.'));
  const result = run(file);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
}));

// A5: format: 3 con carpeta tickets/ avisa que aún no cierra; sin ella, igual que hoy.
test('A5 format 3 con carpeta tickets/ avisa que aún no cierra', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, format3Plan);
  await writeFile(path.join(dir, 'exploracion.md'), '- Superficie: `scripts/review-plan.mjs`\n');
  await mkdir(path.join(dir, 'tickets'));
  await writeFile(path.join(dir, 'tickets', 'ticket-1.md'), await readFile(fixture, 'utf8'));
  const result = run(file);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /format: 3 con tickets\/ aún no cierra/);
}));

test('A5 format 3 sin carpeta tickets/ sigue igual', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, format3Plan);
  await writeFile(path.join(dir, 'exploracion.md'), '- Superficie: `scripts/review-plan.mjs`\n');
  const result = run(file);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, '');
}));
