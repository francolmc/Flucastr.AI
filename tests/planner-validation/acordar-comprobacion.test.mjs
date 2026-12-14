import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner agrees with the person what to check and what result demonstrates closure', () => {
  assert.match(planning, /agree with the person on what to check/i);
  assert.match(planning, /result.{0,80}(evidence|demonstrates).{0,40}(closure|done)/i);
});

test('planner reuses existing agreements and commands, clarifying only what is missing', () => {
  assert.match(planning, /reuse.{0,60}(agreement|agreed).{0,100}command/i);
  assert.match(planning, /clarify.{0,60}(missing|unknown)/i);
});

test('unavailable checks remain pending rather than being treated as passed', () => {
  assert.match(planning, /unavailable.{0,80}pending/i);
  assert.match(planning, /not.{0,30}(approved|passed)/i);
});

test('the agreement preserves final verification and verification levels', () => {
  assert.match(planning, /final verification/i);
  assert.match(planning, /verification level/i);
});
