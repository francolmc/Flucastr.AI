import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('A11: multi-repository planning explores touched and dependent repositories', () => {
  assert.match(planning, /repositories touched by the change/i);
  assert.match(planning, /dependent repositories/i);
  assert.match(planning, /order.{0,100}interfaces|interfaces.{0,100}order/i);
  assert.match(planning, /dependencies that will not be modified.{0,200}uncertainties/i);
});

test('A11: a root plan lists only changed repositories and handles their bases independently', () => {
  assert.match(planning, /one plan at the workspace root/i);
  assert.match(planning, /only repositories the change touches/i);
  assert.match(planning, /each repository's applicable base branch/i);
  assert.match(planning, /do not infer root Git/i);
  assert.match(planning, /do not initialize Git/i);
});

test('A11: verification uses real local and integration commands with per-repository evidence', () => {
  assert.match(planning, /commands that actually exist there/i);
  assert.match(planning, /integration check only when its command and required setup are available/i);
  assert.match(planning, /each repository's check, result, and evidence separately/i);
  assert.match(planning, /missing or failed checks/i);
  assert.match(planning, /never claim success/i);
  assert.match(planning, /verification fingerprint and level rules/i);
});

test('A11: the complete path, short-path conditions, permissions, and child instructions remain protected', () => {
  assert.match(planning, /multi-repository changes use the complete path/i);
  assert.match(planning, /all six conditions/i);
  assert.match(planning, /user.{0,80}decides.{0,80}repository/i);
  assert.match(planning, /do not rewrite.{0,80}child.{0,80}instructions/i);
  assert.match(planning, /weaken approval gates, permissions, or verification/i);
});
