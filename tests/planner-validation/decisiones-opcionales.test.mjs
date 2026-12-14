import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const skill = await readFile('core/skills/plan-change/SKILL.md', 'utf8');
const records = await readFile('core/skills/plan-change/references/records.md', 'utf8');

for (const [name, document] of [['planning skill', skill], ['records reference', records]]) {
  test(`${name} allows traceable decisions in a plan without IDs or a separate registry`, () => {
    assert.match(document, /without (?:decision )?IDs[\s\S]*?(?:in the plan )?under `Resuelto:`[\s\S]*?rationale and traceability/i);
    assert.match(document, /do not create `decisions\.md` solely for those decisions/i);
    assert.match(document, /Keep `notes\.md` for continuity and memory/i);
  });

  test(`${name} keeps ID citations tied to a registry and preserves decision history`, () => {
    assert.match(document, /IDs require a (?:corresponding|matching) `decisions\.md` record/i);
  });
}

test('the records reference retains superseded and revoked decision history', () => {
  assert.match(records, /superseded by D-NN/);
  assert.match(records, /revoked/);
});
