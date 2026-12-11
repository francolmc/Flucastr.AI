import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = await readFile('core/references/planner/workflow-detail.md', 'utf8');

test('A14: DONE and the classic line declare results but do not replace independent verification', () => {
  assert.match(workflow, /On DONE, treat the builder's return.*declarations of a result/i);
  assert.match(workflow, /classic `verify=pasa` line as declarations of a result/i);
  assert.match(workflow, /not independent verification/i);
});

test('A14: review cross-checks command, level, result, fingerprint, Scope, and A#', () => {
  assert.match(workflow, /Compare the declared command, required level, result, and fingerprint/i);
  assert.match(workflow, /check Scope and every A#/i);
});

test('A14: insufficient evidence triggers the required verification once where appropriate', () => {
  assert.match(workflow, /Exit 1 means evidence is absent, stale, or insufficient/i);
  assert.match(workflow, /run the required \*Verification\* once if appropriate/i);
});

test('A14: exit 3 on the same tree requires diagnosis and correction before retry', () => {
  assert.match(workflow, /Exit 3 means that the same tree already failed/i);
  assert.match(workflow, /investigate and correct the cause before any retry/i);
  assert.match(workflow, /do not repeat the identical verification on the unchanged tree/i);
  assert.match(workflow, /do not repeat the identical verification.*or approve with a red result/i);
});
