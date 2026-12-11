import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = await readFile('core/references/planner/workflow-detail.md', 'utf8');
const extras = await readFile('core/references/planner/review-extras.md', 'utf8');

test('A15: secondary review guidance points to the active DONE procedure', () => {
  assert.match(extras, /workflow-detail\.md/);
  assert.doesNotMatch(extras, /exit 1 or 3/i);
  assert.doesNotMatch(extras, /exits?\s+`?1`?\s+or\s+`?3`?/i);
});

test('A15: low-risk sufficient checks do not repeat complete verification', () => {
  assert.match(workflow, /low[- ]risk/i);
  assert.match(workflow, /sufficient.*(?:do not|does not) repeat.*(?:full|complete).*Verification/i);
  assert.match(workflow, /absent or insufficient required evidence cannot establish success/i);
});

test('A15: high-risk checks preserve fingerprint validation and no identical retry after exit 3', () => {
  assert.match(workflow, /high[- ]risk/i);
  assert.match(workflow, /fingerprint/i);
  assert.match(workflow, /Exit 3 means that the same tree already failed/i);
  assert.match(workflow, /do not repeat the identical verification on the unchanged tree/i);
});
