import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const atascos = await readFile('core/references/planner/atascos.md', 'utf8');
const planning = await readFile('core/references/planner/planning.md', 'utf8');
const coverage = await readFile('core/skills/plan-change/references/cobertura.md', 'utf8');

test('after Gate 1, rule 4 takes precedence for safe files needed by the same approved A#', () => {
  assert.match(atascos, /before Gate 1, request all of them together[\s\S]*After Gate 1, apply rule 4/i);
  assert.match(atascos, /add it only when needed to complete the same approved A# and no damage condition applies/i);
  assert.match(atascos, /add only files needed to complete the same approved A#[\s\S]*record the added paths and reason in Scope and a D-NN decision, then reseal/i);
});

test('new requests or changed acceptance and visible behavior return to exploration and approval', () => {
  assert.match(planning, /A new request[\s\S]{0,180}returns to Exploration and Validation/i);
  assert.match(planning, /changed acceptance or visible behavior[\s\S]{0,300}obtain approval at Gate 1 before implementing/i);
  assert.match(planning, /For any damage condition[\s\S]{0,160}follow `atascos\.md` rule 4/i);
  assert.doesNotMatch(planning, /or any damage condition returns to Exploration and Validation/i);
});

test('request, coverage, and prior evidence remain traceable; user alone can withdraw requested work', () => {
  assert.match(planning, /preserve the original Request, prior coverage, and evidence/i);
  assert.match(coverage, /One row per Request item/i);
  assert.match(coverage, /Only the person can authorize this status by explicitly asking to drop the item/i);
  assert.match(coverage, /when the person explicitly asks[\s\S]{0,160}planner may record/i);
  assert.match(coverage, /The planner never drops an item on its own/i);
  assert.match(coverage, /reason in `where`/i);
  assert.match(planning, /append the proposed change and its impact without erasing history/i);
});

test('safety list and escalation controls remain intact', () => {
  for (const phrase of [
    '(a) delete or migrate data, or change a schema',
    '(b) touch access, identity, security, secrets or money',
    '(c) break an API contract or change what was asked',
    '(d) remove or weaken a test, or close with `verify` failing',
    '(e) need what only the person can do',
    '`escalada: pedir` keeps asking.',
    'If unsure, ask.',
  ]) assert.ok(atascos.includes(phrase), phrase);
});
