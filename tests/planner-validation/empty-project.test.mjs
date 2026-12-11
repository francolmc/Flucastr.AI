import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planner = await readFile('core/agents/planner.md', 'utf8');
const skill = await readFile('core/skills/define-project/SKILL.md', 'utf8');

test('A3: only a genuinely empty, uninitialized folder goes to define-project before doctor', () => {
  assert.match(planner, /no Git, `AGENTS\.md`, or code/i);
  assert.match(planner, /load `define-project` before doctor/i);
  assert.match(planner, /do not ignore unknown content/i);
  assert.match(planner, /treat doctor errors as uninitialized/i);
  assert.match(planner, /No `\.flucastr\/lock\.json`: load `doctor` first; on `SIN INICIALIZAR`, offer to initialize; if declined, continue\./);
});

test('A4: definition approval gates the doctor reentry and explicit initialization approval', () => {
  assert.match(skill, /When invoked before doctor for a folder without Git, do not run `doctor` until the definition has been written and the user has approved it/i);
  assert.ok(planner.includes('No `.flucastr/lock.json`: load `doctor` first;'));
  assert.match(skill, /¿Es un repo o un workspace con varios repos\?/i);
  assert.match(skill, /wait for (the )?answers/i);
  assert.match(skill, /user has approved it/i);
  assert.match(skill, /For an uninitialized repository, show `doctor --init`/i);
  assert.match(skill, /workspace.{0,100}explicitly.{0,100}--init|--init.{0,100}workspace.{0,100}explicitly/is);
  assert.match(skill, /request explicit approval before applying it with `--init --apply`/i);
  assert.match(skill, /does not reinstall one/i);
  assert.match(skill, /If the user rejects initialization, do not apply it or claim the kit is installed/i);
});
