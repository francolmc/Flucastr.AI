import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const skill = await readFile('core/skills/plan-change/SKILL.md', 'utf8');

test('A16: plan-change describes normal plan handoff without claiming it is the only document', () => {
  assert.match(skill, /description:.*linked active segments; tickets via `kit run` only/i);
  assert.match(skill, /Normal handoff: plan/i);
  assert.doesNotMatch(skill, /the only document the builder receives/i);
});

test('A16: linked active segments are delivered with their plan', () => {
  assert.match(skill, /linked active `tramo-N\.md`/i);
  assert.match(skill, /references\/segments\.md/);
});

test('A16: tickets are exclusive to kit run and do not carry harness guarantees', () => {
  assert.match(skill, /ticket/i);
  assert.match(skill, /kit run/i);
  assert.match(skill, /harness, not tickets, guarantees approval, Verification, and status/i);
  assert.match(skill, /references\/ticket\.md/);
});
