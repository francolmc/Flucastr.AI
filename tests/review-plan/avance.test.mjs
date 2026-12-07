// Numeración que conversa (A4): con «avance: 1», scripts/review-plan.mjs exige pasos <tramo>.<posición>
// y que los A# definidos crezcan en orden de aparición. Sin la marca no hay avisos nuevos.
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
  const dir = await mkdtemp(path.join(os.tmpdir(), 'review-plan-avance-'));
  try { await callback(dir); } finally { await rm(dir, { recursive: true, force: true }); }
};

const PASOS_OK = [
  '1.1 Escribir `src/a.js` (A1). Check: `node --check src/a.js`; exit 0.',
  '1.2 Probar la lectura (A2). Check: `node --check src/a.js`; exit 0.',
];

const plan = ({ marca = true, pasos = PASOS_OK, acceptance = ['A1', 'A2'] } = {}) => `---
status: draft
format: 2
${marca ? 'avance: 1\n' : ''}branch: feature/avance-prueba
base: main
repos: [.]
segment: 1
type: code
---
# Cambio de prueba

## Goal
Guardar el cambio.

## Request
1. guardar el cambio

## Scope
Cambiar solo \`src/a.js\`.

## Verification
\`node --check src/a.js\` — define hecho.

## Steps
### Segment 1 — Story: save the change
As a user I want to save the change so that I keep my work.
Dependencies: none.
Scope: \`src/a.js\`.
Files: \`src/a.js\`
WHEN I save the change THEN it is available when I come back (A1).
Acceptance:
${acceptance.map((id) => `- ${id}: the change is saved and read back; \`node --check src/a.js\`; expect exit 0.`).join('\n')}
TODO:
${pasos.map((paso) => `- [ ] ${paso}`).join('\n')}
Segment verification: \`node --check src/a.js\` — level 1; exit 0; covers A1, A2.
Handoff: return the evidence for A1 and A2.
`;

const avisosAvance = (stdout) => stdout.split('\n').filter((line) => /debe empezar con|fuera de orden/.test(line));

test('con avance: 1 y pasos 1.N con A# en orden no hay avisos de numeración', async () => {
  await temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan());
    const result = run(file);
    assert.deepEqual(avisosAvance(result.stdout), []);
  });
});

test('con avance: 1 un paso sin <tramo>.<posición> se avisa', async () => {
  await temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan({ pasos: ['Escribir `src/a.js` (A1). Check: `node --check src/a.js`; exit 0.', PASOS_OK[1]] }));
    const avisos = avisosAvance(run(file).stdout);
    assert.equal(avisos.length, 1);
    assert.match(avisos[0], /debe empezar con 1\.<posición>/);
  });
});

test('con avance: 1 un paso de otro tramo se avisa', async () => {
  await temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan({ pasos: ['2.1 Escribir `src/a.js` (A1). Check: `node --check src/a.js`; exit 0.', PASOS_OK[1]] }));
    const avisos = avisosAvance(run(file).stdout);
    assert.equal(avisos.length, 1);
    assert.match(avisos[0], /debe empezar con 1\.<posición>/);
  });
});

test('con avance: 1 los A# fuera de orden se avisan', async () => {
  await temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan({ acceptance: ['A2', 'A1'] }));
    const avisos = avisosAvance(run(file).stdout);
    assert.equal(avisos.length, 1);
    assert.match(avisos[0], /fuera de orden: A1/);
  });
});

test('sin la marca avance no hay avisos de numeración nuevos', async () => {
  await temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan({
      marca: false,
      pasos: ['Escribir `src/a.js` (A1). Check: `node --check src/a.js`; exit 0.', 'Probar (A2). Check: `node --check src/a.js`; exit 0.'],
      acceptance: ['A2', 'A1'],
    }));
    assert.deepEqual(avisosAvance(run(file).stdout), []);
  });
});

test('un número 1.1 no cuenta como ruta de archivo', async () => {
  await temporary(async (dir) => {
    const file = path.join(dir, 'plan.md');
    await writeFile(file, plan({ pasos: ['1.1 Revisar la lectura (A1). Check: `node --check src/a.js`; exit 0.', PASOS_OK[1]] }));
    const result = run(file);
    assert.doesNotMatch(result.stdout, /1\.1/);
  });
});
