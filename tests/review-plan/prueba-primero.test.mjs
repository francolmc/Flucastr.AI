import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSyncSeguro } from '../../tools/spawn/sync-seguro.mjs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/review-plan.mjs');
const run = (file) => spawnSyncSeguro(process.execPath, [script, file], { encoding: 'utf8' });
const temporary = async (callback) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'review-plan-first-failure-'));
  try { await callback(path.join(dir, 'plan.md')); } finally { await rm(dir, { recursive: true, force: true }); }
};
const plan = (acceptance, marker = true) => `---\nformat: 2\ntype: docs\n${marker ? 'prueba-primero: 1\n' : ''}---
# Plan
## Scope
\`docs/a.md\`.
## Steps
### Segment 1 — Story: test first
Files: \`docs/a.md\`
WHEN checked THEN acceptance works (A1)
Acceptance:
${acceptance}
TODO:
- [ ] Edit \`docs/a.md\` (A1). Check: \`node --check docs/a.md\`; exit 0.
Segment verification: \`node --test tests/feature.test.mjs\` — level 1; exit 0; covers A1.
`;

test('prueba-primero exige Falla antes para pruebas node --test, salvo revisión manual y suite general declarada', async () => temporary(async (file) => {
  const negativeCases = [
    '- A1: comportamiento correcto; check `node --test tests/new.test.mjs`; expect exit 0.',
    '- A1: comportamiento correcto; check `node --test tests/new.test.mjs`; expect exit 0. Falla antes: ; esperado exit distinto de 0.',
    '- A1: comportamiento correcto; check `node --test tests/new.test.mjs`; expect exit 0. Falla antes: `node --test tests/new.test.mjs`; esperado exit 0.',
  ];
  for (const acceptance of negativeCases) {
    await writeFile(file, plan(acceptance));
    const result = run(file);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /A1.*Falla antes/i);
  }

  const valid = '- A1: comportamiento correcto; check `node --test tests/new.test.mjs`; expect exit 0. Falla antes: `node --test tests/new.test.mjs`; esperado exit distinto de 0.';
  await writeFile(file, plan(valid));
  assert.equal(run(file).status, 0, run(file).stdout);

  await writeFile(file, plan('- A1: revisar el resultado; check `node --test tests/new.test.mjs`; expect exit 0; revisión manual.', true));
  assert.equal(run(file).status, 0, run(file).stdout);
  await writeFile(file, plan('- A1: suite general sin pruebas nuevas o modificadas; check `node --test`; expect exit 0.', true));
  assert.equal(run(file).status, 0, run(file).stdout);
  await writeFile(file, plan('- A1: validar todos los flujos; check `./verify`; expect VERIFY OK.', true));
  assert.equal(run(file).status, 0, run(file).stdout, 'verify general no requiere Falla antes');

  await writeFile(file, `---\nformat: 1\ntype: docs\nprueba-primero: 1\n---\n# Plan\n## Scope\n\`docs/a.md\`.\n## Acceptance\n- A1: comportamiento; check \`node --test tests/new.test.mjs\`; expect exit 0.\n`);
  const oldFormat = run(file);
  assert.equal(oldFormat.status, 1, oldFormat.stdout);
  assert.match(oldFormat.stdout, /A1.*Falla antes/i);

  await writeFile(file, plan('- A1: suite general declarada; check `node --test`; expect exit 0.\n  suite general sin pruebas nuevas o modificadas'));
  const continuationException = run(file);
  assert.equal(continuationException.status, 1, continuationException.stdout);
  assert.match(continuationException.stdout, /A1.*Falla antes/i);
  await writeFile(file, plan('- A1: suite general sin pruebas nuevas o modificadas; check `node --test`; expect exit 0.', true));
  assert.equal(run(file).status, 0, run(file).stdout);

  await writeFile(file, `---\nformat: 3\ntype: docs\nprueba-primero: 1\n---\n# Plan\n## Goal\nEjemplo\n## Scope\nEjemplo\n## Tickets\n| id | objetivo | depende de | A# |\n## Acceptance\n- A1: check \`node --test tests/new.test.mjs\`; expect exit 0.\n`);
  const format3 = run(file);
  assert.equal(format3.status, 1, format3.stdout);
  assert.match(format3.stdout, /A1.*Falla antes/i);

  await writeFile(file, plan(negativeCases[0], false));
  assert.equal(run(file).status, 0, run(file).stdout);
}));
