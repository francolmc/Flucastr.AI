import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner decomposes only when useful and preserves every known part without invention', () => {
  assert.match(planning, /split a topic only when.{0,100}helps/i);
  assert.match(planning, /all known parts.{0,120}including deferred parts/i);
  assert.match(planning, /unknown parts?.{0,100}without inventing/i);
});

test('planner assigns stable increasing unused subitem codes and records description and state', () => {
  assert.match(planning, /each subitem a stable, increasing code/i);
  assert.match(planning, /never reuse a code/i);
  assert.match(planning, /description and state for each part/i);
});

test('planner records existing dependencies and inherits priority unless explicitly overridden', () => {
  assert.match(planning, /record dependencies between subitems when they exist/i);
  assert.match(planning, /inherits its parent.s priority unless it is explicitly assigned its own priority/i);
});

test('planner does not require a separate plan for every subitem', () => {
  assert.match(planning, /do not require a separate plan for every subitem/i);
});

test('planner keeps authorization and does not adapt a backlog without permission', () => {
  assert.match(planning, /do not edit the backlog without authorization/i);
  assert.match(planning, /do not create or migrate one without permission/i);
});
