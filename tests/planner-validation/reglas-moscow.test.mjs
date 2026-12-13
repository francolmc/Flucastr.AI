import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('MoSCoW remains optional and defines priorities relative to a specific stage', () => {
  assert.match(planning, /MoSCoW.{0,120}optional|optional.{0,120}MoSCoW/i);
  assert.match(planning, /Must is essential for the stage's outcome/i);
  assert.match(planning, /Should is important but not essential/i);
  assert.match(planning, /Could is convenient if there is capacity/i);
  assert.match(planning, /Won.t is not to be done in that stage and may be reviewed later/i);
});

test('planner proposes and reviews assignments with reasons and considers changed context', () => {
  assert.match(planning, /propose assignments and reviews of priorities with reasons/i);
  assert.match(planning, /review.{0,120}changes in (?:the )?objective or context/i);
});

test('planner preserves existing priorities until the person confirms and authorizes edits', () => {
  assert.match(planning, /keep the existing priority if there is disagreement or no confirmation/i);
  assert.match(planning, /ask the person to confirm before editing the backlog/i);
});

test('existing backlog guarantees remain in force', () => {
  assert.match(planning, /visible priorities/);
  assert.match(planning, /each subitem inherits its parent's priority/i);
  assert.match(planning, /do not edit the backlog without authorization/i);
  assert.match(planning, /preserves its tasks, priorities, sections, and all other information/i);
});
