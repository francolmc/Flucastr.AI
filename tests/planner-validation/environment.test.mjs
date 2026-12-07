import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const conduct = await readFile('core/references/planner/conduct.md', 'utf8');
const paused = await readFile('core/references/planner/paused-and-interrupted.md', 'utf8');

test('local failures stay with the agent; only sandbox denial delegates the exact command', () => {
  assert.match(conduct, /everything local belongs to the agent/);
  assert.match(conduct, /When a local command fails/);
  assert.match(conduct, /If the sandbox itself denies a command/);
  assert.match(conduct, /missing permission and exact command/);
  assert.doesNotMatch(conduct, /report an `ENV` blocker/);
  assert.match(conduct, /record it as `fuera_sandbox`/);
  assert.match(paused, /causa: fuera_sandbox/);
  assert.match(paused, /Ask the person once to run that command outside the sandbox/);
  assert.match(paused, /Never retry the denied command inside the sandbox or relaunch it from the ladder/);
  assert.doesNotMatch(paused, /ask whether the person will fix the named environment issue/);
});

test('environment recovery retains diagnosis, attempt limits, and escalation boundaries', () => {
  assert.match(paused, /last error/);
  assert.match(paused, /second and last automatic run/);
  assert.match(paused, /Step 2: second task failure/);
  assert.match(paused, /Step 3: one fix \(needs a choice\)/);
  assert.match(paused, /the person's explicit yes every time for 3c/);
});
