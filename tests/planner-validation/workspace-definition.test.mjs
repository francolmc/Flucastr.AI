import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const defineProject = await readFile('core/skills/define-project/SKILL.md', 'utf8');
const prepareProject = await readFile('core/skills/prepare-project/SKILL.md', 'utf8');

test('A6: a declared workspace stays distinct from root Git and child repository detection', () => {
  assert.match(defineProject, /child repositories may not exist yet/i);
  assert.match(defineProject, /ask “¿Hacemos la raíz repo propio\?”[\s\S]{0,220}even when there are no children yet/i);
  assert.match(defineProject, /ask the user to run `git init` at the root and wait for confirmation before continuing/i);
  assert.match(defineProject, /Detect root Git separately with `\[ -e \.git \]` and child repositories with `find \. -mindepth 2 -maxdepth 2 -name \.git`/);
  assert.match(defineProject, /With “No”, keep the root outside a repository; plans for root changes have no branch/i);
  assert.match(defineProject, /After the user approves the written definition, resolve the root choice: when the root already has Git, do not ask the user to initialize it again/i);
  assert.match(defineProject, /wait for the user's approval of the definition/i);
  assert.match(defineProject, /request explicit approval before applying it with `--init --apply`/);
  assert.match(defineProject, /never commit/i);
});

test('A6: preparation treats workspace detection as a fact, preserving children and .gitignore', () => {
  assert.match(prepareProject, /A declared workspace remains a workspace whether or not its root has `\.git`/);
  assert.match(prepareProject, /Detection \(a fact, not a decision\): check root Git separately from child repositories/);
  assert.match(prepareProject, /test -e \.git[\s\S]*find \. -mindepth 2 -maxdepth 2 -name \.git/);
  assert.match(prepareProject, /Until answered, do not run `git init`/);
  assert.match(prepareProject, /do not commit/i);
  assert.match(prepareProject, /(?:preserve|preserving|without overwrit).{0,100}\.gitignore/i);
  assert.match(prepareProject, /without rewriting or moving them/i);
  assert.match(prepareProject, /Root change plans do not get a branch|root change plans do not get a branch/i);
  assert.match(defineProject, /does not reinstall one|does not reinstall/i);
});
