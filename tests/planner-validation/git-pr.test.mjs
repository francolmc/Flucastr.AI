import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planner = await readFile('core/agents/planner.md', 'utf8');
const defineProject = await readFile('core/skills/define-project/SKILL.md', 'utf8');
const prepareProject = await readFile('core/skills/prepare-project/SKILL.md', 'utf8');

test('planner closure asks the user to open PRs and never instructs the planner to do so', () => {
  assert.match(planner, /Never commit, push, create or merge a PR, or deploy; the user does that\./);
  assert.match(planner, /ask the user to open a PR targeting `base:`\./);
  assert.doesNotMatch(planner, /then open a PR/);
});

test('define-project preserves the repository question and delegates git init to the user', () => {
  assert.match(defineProject, /The first question is always: “¿Es un repo o un workspace con varios repos\?”/);
  assert.match(defineProject, /do not run `git init`/);
  assert.match(defineProject, /ask the user to run `git init` at the root/);
  assert.doesNotMatch(defineProject, /With “Sí”: run `git init`/);
});

test('prepare-project delegates git init to the user and waits for confirmation', () => {
  assert.match(prepareProject, /ask the user to run `git init` at the root/);
  assert.match(prepareProject, /after they confirm it is initialized/);
  assert.doesNotMatch(prepareProject, /Yes: run `git init` at the root/);
});
