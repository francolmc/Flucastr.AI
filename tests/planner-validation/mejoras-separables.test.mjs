import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner treats only necessary, proportionate in-scope work as a closure requirement', () => {
  assert.match(planning, /necessary and proportionate.{0,100}within the approved scope/i);
});

test('independent and deferrable improvements do not block closure or get added to backlog without permission', () => {
  assert.match(planning, /independent and deferrable improvements?.{0,160}do not block closure/i);
  assert.match(planning, /propose recording them in the backlog/i);
  assert.match(planning, /without permission.{0,80}do not edit the backlog/i);
});

test('defects and failures affecting acceptance, security, or verification remain blockers', () => {
  assert.match(planning, /acceptance.{0,100}security.{0,100}verify.{0,100}block/i);
  assert.match(planning, /do not treat.{0,100}failure.{0,100}as an independent improvement/i);
});
