// Cobertura de alcance (A1–A3): scripts/review-plan.mjs revisa Request y Coverage con «cobertura: 1»,
// escribe la nota en stderr y no cuenta los tramos hechos (enlaces «done») para el tope de 3.
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { spawnSyncSeguro } from '../../tools/spawn/sync-seguro.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/review-plan.mjs');
const run = (file) => spawnSyncSeguro(process.execPath, [script, file], { encoding: 'utf8' });
const temporary = async (callback) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'review-plan-cobertura-'));
  try { await callback(dir); } finally { await rm(dir, { recursive: true, force: true }); }
};

// Historia válida en el vocabulario nuevo (format: 2), igual a la de las demás pruebas de review-plan.
const HISTORIA = `### Segment 1 — Story: save the change
As a user I want to save the change so that I keep my work.
Dependencies: none.
Scope: \`src/a.js\`.
Files: \`src/a.js\`
WHEN I save the change THEN it is available when I come back (A1).
Acceptance:
- A1: the change is saved and read back; \`node --test tests/feature.test.mjs\`; expect exit 0.
TODO:
- [ ] Update \`src/a.js\` (A1). Check: \`node --check src/a.js\`; exit 0.
Segment verification: \`node --test tests/feature.test.mjs\` — level 1; exit 0; covers A1.
Handoff: use the agreed base and return the evidence for A1.`;

const COBERTURA_OK = `## Request
1. guardar el cambio
2. revisar el historial

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1 | in segment | segment 1 |
| 2 | — | pending | segment 2 |`;

const plan = ({ marcador = true, cobertura = COBERTURA_OK, pasos = '' } = {}) => `---
status: in progress
format: 2
${marcador ? 'cobertura: 1\n' : ''}continuity: continuous
---
# Cambio de prueba

## Scope
Cambiar solo el archivo de producto declarado por historia.

${cobertura}

## Steps
${pasos}${HISTORIA}

## Evidence
Pendiente.
`;

const lineasCobertura = (salida) => salida.split('\n').filter((linea) => linea.includes('cobertura:'));

// Cada caso escribe un plan, lo revisa y comprueba el aviso esperado (A1).
const casosAvisos = [
  ['ítem huérfano', `## Request
1. guardar el cambio
2. revisar el historial

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1 | in segment | segment 1 |`, 'ítem 2 de Request sin fila'],
  ['estado inválido', `## Request
1. guardar el cambio

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1 | wip | segment 1 |`, 'estado no válido («wip»'],
  ['A# huérfano', `## Request
1. guardar el cambio

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | — | in segment | segment 1 |`, 'A1 sin fila en Coverage'],
  ['fila in segment con A# inexistente', `## Request
1. guardar el cambio

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A9 | in segment | segment 1 |`, 'ítem 1 cita A9, que el plan no define'],
  ['dropped sin motivo', `## Request
1. guardar el cambio
2. revisar el historial

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1 | in segment | segment 1 |
| 2 | — | dropped | |`, 'ítem 2 dropped sin motivo en where'],
  ['sección faltante', `## Request
1. guardar el cambio`, 'falta ## Coverage'],
];

test('A1: el plan completo sale 0 sin avisos y con la nota de totales en stderr', () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan());
  const r = run(file);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /^nota: cobertura 2 ítems · 1 in segment · 0 done · 1 pending: 2$/m);
}));

for (const [nombre, cobertura, esperado] of casosAvisos) {
  test(`A1: aviso cobertura por ${nombre}`, () => temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan({ cobertura }));
    const r = run(file);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    const avisos = lineasCobertura(r.stdout);
    assert.ok(avisos.length > 0, r.stdout);
    assert.ok(avisos.some((linea) => linea.includes(esperado)), `esperado «${esperado}» en:\n${r.stdout}`);
  }));
}

test('A2: con el marcador la nota sale en stderr aunque haya avisos', () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cobertura: casosAvisos[0][1] }));
  const r = run(file);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^nota: cobertura 2 ítems · 1 in segment · 0 done · 0 pending: ninguno$/m);
}));

test('A2: sin el marcador no hay nota ni avisos cobertura:', () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ marcador: false, cobertura: casosAvisos[0][1] }));
  const r = run(file);
  assert.doesNotMatch(r.stderr, /nota: cobertura/);
  assert.deepEqual(lineasCobertura(r.stdout), []);
}));

// Cuatro enlaces a tramos: tres cerrados (done) y uno en curso.
const PASOS_CUATRO_TRAMOS = `- tramo-1.md — done
- tramo-2.md — done
- tramo-3.md — done
- tramo-4.md — in segment

`;

test('A3: enlaces a tramo-N.md en líneas done no cuentan para el tope de 3 con el marcador', () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ pasos: PASOS_CUATRO_TRAMOS }));
  const r = run(file);
  assert.doesNotMatch(r.stdout, /tramos \(máximo 3\)/);
}));

test('A3: sin el marcador el mismo plan avisa del tope de tramos', () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ marcador: false, pasos: PASOS_CUATRO_TRAMOS }));
  const r = run(file);
  assert.match(r.stdout, /el plan tiene 4 tramos \(máximo 3\)/);
}));
