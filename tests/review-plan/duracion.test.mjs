// P19 (A6): scripts/review-plan.mjs avisa si las líneas «Duración verify: +N s» del plan suman más de 30 s.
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
  const dir = await mkdtemp(path.join(os.tmpdir(), 'review-plan-duracion-'));
  try { await callback(dir); } finally { await rm(dir, { recursive: true, force: true }); }
};

// Plan de historia en el vocabulario nuevo, igual al que las pruebas de review-plan aceptan sin avisos.
const plan = (evidencia) => `# Cambio de prueba

## Scope
Cambiar solo el archivo de producto declarado por historia.

## Steps
### Segment 1 — Story: save the change
As a user I want to save the change so that I keep my work.
Dependencies: none.
Scope: \`src/a.js\`.
Files: \`src/a.js\`
WHEN I save the change THEN it is available when I come back (A1).
Acceptance:
- A1: the change is saved; check that it can be read back.
TODO:
- [ ] Update \`src/a.js\` (A1). Check: \`node --check src/a.js\`; exit 0.
Segment verification: \`node --test tests/feature.test.mjs\` — level 1; exit 0; covers A1.
Handoff: use the agreed base and return the evidence for A1.

## Evidence
${evidencia}
`;

test('dos líneas Duración verify que suman más de 30 s producen un aviso con la primera línea', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan('- A1: verify en 12 s. Duración verify: +12 s (tramo 1).\n- A2: verify en 19 s. Duración verify: +19 s (tramo 2).'));
  const result = run(file);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /plan\.md:\d+: las líneas Duración verify suman 31 s; el máximo es 30 s/);
}));

test('líneas Duración verify que suman 30 s o menos no producen aviso', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan('- A1: verify en 10 s. Duración verify: +10 s.\n- A2: verify en 15 s. Duración verify: +15 s.'));
  const result = run(file);
  assert.doesNotMatch(result.stdout, /Duración verify/);
}));
