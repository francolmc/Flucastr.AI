import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('approved closure distinguishes verified, pending, deferred, and uncertain parts', () => {
  assert.match(planning, /propose completing each part only when supported by checked evidence/i);
  assert.match(planning, /keep pending, deferred, or uncertain parts visible/i);
  assert.match(planning, /do not remove the topic while any parts remain pending, deferred, or uncertain/i);
});

test('cleanup removes a topic and subitems together only after verified completion and authorization', () => {
  assert.match(planning, /remove the topic and all its subitems together only when every item is complete and verified and the person authorizes it/i);
  assert.match(planning, /without authorization, do not edit the backlog/i);
});

test('closed plans preserve traceability and backlog codes are never reused', () => {
  assert.match(planning, /closed plans retain the codes and names, results, and evidence/i);
  assert.match(planning, /never reuse.{0,80}codes/i);
});
