import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');

test('large corrections preserve acceptance, security, and independent deferrable work', () => {
  assert.match(planning, /Acceptance failures, security issues, scope violations, and required `verify` failures remain blockers/i);
  assert.match(planning, /necessary to satisfy acceptance or resolve a security issue/i);
  assert.match(planning, /independent and deferrable improvements?.{0,160}do not block closure/i);
});

test('proposing a separate backlog task needs no authorization, but recording it does', () => {
  assert.match(planning, /propose a separate backlog task without authorization/i);
  assert.match(planning, /for a necessary correction, likewise propose a separate backlog task without authorization/i);
  assert.match(planning, /record it in the backlog only with the person's authorization/i);
});

test('planner agrees closure order for independent and necessary corrections', () => {
  assert.match(planning, /genuinely independent, deferrable correction from work necessary to satisfy acceptance/i);
  assert.match(planning, /independent correction.{0,200}agree.{0,100}order of closure/i);
  assert.match(planning, /necessary correction keeps the current task blocked/i);
  assert.match(planning, /agree.{0,100}order of closure/i);
  assert.match(planning, /avoid unnecessary dependent branches/i);
  assert.match(planning, /never conceal a real dependency or operate branches automatically/i);
});

test('splitting a correction does not reset attempt limits or discard history', () => {
  assert.match(planning, /new task or branch does not reset the attempt history/i);
  assert.match(planning, /attempt history, limits, or escalation rules/i);
});
