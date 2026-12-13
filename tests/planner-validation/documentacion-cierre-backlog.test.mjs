import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('planner reviews named and relevant existing documentation before proposing cleanup', () => {
  assert.match(planning, /Before proposing to remove a topic, review `AGENTS\.md`, `README\.md`, and existing documentation relevant to the functionality against its final state/i);
});

test('planner records review evidence whether or not documentation changes or applies', () => {
  assert.match(planning, /Record evidence of the review even when no change is needed or a document does not apply/i);
});

test('planner updates only as needed within scope and permissions, retaining the topic for necessary pending updates', () => {
  assert.match(planning, /Update only what is necessary within the change's scope and the project's permissions/i);
  assert.match(planning, /Keep the topic and all its subitems while any necessary documentation update remains pending/i);
});

test('planner asks permission before creating new documentation', () => {
  assert.match(planning, /ask permission before creating new documentation/i);
});

test('documentation review preserves evidence and authorization safeguards for cleanup', () => {
  assert.match(planning, /closed plans retain the codes and names, results, and evidence/i);
  assert.match(planning, /remove the topic and all its subitems together only when every item is complete and verified and the person authorizes it/i);
  assert.match(planning, /without authorization, do not edit the backlog/i);
});
