import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner carries only selected backlog work into planning and preserves codes and scope', () => {
  assert.match(planning, /carry the selected work into planning/i);
  assert.match(planning, /preserving its agreed codes and scope/i);
  assert.match(planning, /do not (?:automatically )?create plans? for (?:the )?(?:remaining|unselected) work/i);
});

test('planner permits grouping selected parts and keeps unselected and deferred work visible', () => {
  assert.match(planning, /selected parts may be grouped in the same plan/i);
  assert.match(planning, /unselected (?:and )?deferred (?:parts|work).{0,100}(?:visible|backlog)/i);
});

test('deriving selected work does not change backlog permissions or plan-preparation procedure', () => {
  assert.match(planning, /do not edit the backlog without authorization/i);
  assert.match(planning, /follow the existing plan-preparation procedure/i);
});
