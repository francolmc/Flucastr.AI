import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner agrees the useful outcome, limits, and priority of chosen backlog work before planning', () => {
  assert.match(planning, /before planning a selected backlog task.{0,100}agree with the person.{0,100}useful outcome, limits, and priority/is);
});

test('planner reuses clear or already-agreed information and asks only about what is missing or contradictory', () => {
  assert.match(planning, /reuse what is clear or already agreed/i);
  assert.match(planning, /ask only about missing or contradictory information/i);
});

test('planner preserves the current priority and does not impose a new format', () => {
  assert.match(planning, /keep the current priority unless the person authorizes a change/i);
  assert.match(planning, /do not impose new formats/i);
});
