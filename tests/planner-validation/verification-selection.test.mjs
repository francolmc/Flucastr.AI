import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('A12: verification selection maps change surface and dependents to focused and regression checks', () => {
  assert.match(planning, /identify the changed surface/i);
  assert.match(planning, /dependents/i);
  assert.match(planning, /focused tests/i);
  assert.match(planning, /relevant regression tests/i);
});

test('A12: available types, lint, and unit checks are selected from real project commands', () => {
  assert.match(planning, /type checks/i);
  assert.match(planning, /lint/i);
  assert.match(planning, /unit tests/i);
  assert.match(planning, /commands that actually exist/i);
});

test('A12: integration or flow checks follow risk or contract, and gaps are reported honestly', () => {
  assert.match(planning, /integration or end-to-end flow/i);
  assert.match(planning, /risk or contract/i);
  assert.match(planning, /coverage gaps/i);
  assert.match(planning, /failed checks/i);
  assert.match(planning, /never.{0,80}claim success for missing checks/i);
});

test('A12: focused checks preserve required verification level, fingerprint, and final gate', () => {
  assert.match(planning, /focused green check as complete acceptance/i);
  assert.match(planning, /verification fingerprint and level rules/i);
  assert.match(planning, /final verification/i);
});
