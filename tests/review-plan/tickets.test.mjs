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
