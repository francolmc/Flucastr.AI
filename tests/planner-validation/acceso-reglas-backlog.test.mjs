import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planner = await readFile('core/agents/planner.md', 'utf8');
const planning = await readFile('core/references/planner/planning.md', 'utf8');
const defineProject = await readFile('core/skills/define-project/SKILL.md', 'utf8');

test('planner locates shared backlog rules at the kit root for external projects', () => {
  assert.match(planner, /<kit-root>\/core\/references\/planner\/planning\.md/);
  assert.match(planner, /project root|external project/i);
  assert.match(planner, /~\/\.flucastr-ai\/raiz stores .*path/i);
  assert.match(planner, /follow all rules in <kit-root>\/core\/references\/planner\/atascos\.md/i);
});

test('new projects return from definition to the same backlog rules', () => {
  assert.match(defineProject, /return.{0,100}planner|planner.{0,100}return/is);
  assert.match(planning, /after.{0,100}define-project.{0,180}same.{0,100}backlog rules/is);
});

test('existing backlog adaptation preserves content and waits for permission', () => {
  assert.match(planning, /authorized adaptation that preserves its tasks, priorities, sections, and all other information/i);
  assert.match(planning, /never migrate or adapt it automatically/i);
  assert.match(planning, /do not edit the backlog without authorization/i);
});

test('plans carry covered codes, names, and relevant context without duplicating builder rules', () => {
  assert.match(planning, /identify covered backlog codes and names in the plan/i);
  assert.match(planning, /acceptance-relevant context for the builder/i);
  assert.match(planning, /do not copy its internal rules/i);
});
