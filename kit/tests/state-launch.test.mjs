// B142.2: the planner's prompt carries the Git state of the folder it starts in; clean folders, non-git folders and the builder get none.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-state-launch-'));
const IDENTITY = ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false'];

const git = (dir, ...args) => {
  const r = spawnSync('git', [...IDENTITY, '-C', dir, ...args], { encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
};
const makeRepo = (dir) => {
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  commit(dir, 'README.md', 'start\n', 'Start');
};
const commit = (dir, file, text, message) => {
  mkdirSync(join(dir, file, '..'), { recursive: true });
  writeFileSync(join(dir, file), text);
  git(dir, 'add', file);
  git(dir, 'commit', '-q', '-m', message);
};
// main with feature/old merged by --no-ff; the repository is left on main.
const mergedRepo = (dir) => {
  makeRepo(dir);
  git(dir, 'switch', '-q', '-c', 'feature/old');
  commit(dir, 'feature.txt', 'old\n', 'Old feature');
  git(dir, 'switch', '-q', 'main');
  git(dir, 'merge', '-q', '--no-ff', '-m', 'Merge feature/old', 'feature/old');
};

const bin = join(temp, 'bin');
const capture = join(temp, 'argv.json');
mkdirSync(bin);
for (const tool of ['claude', 'codex', 'pi']) {
  writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
  chmodSync(join(bin, tool), 0o755);
}
// The launch's text: every argument the fake tool received, one per line.
const launch = (cwd, args) => {
  const r = spawnSync('bash', [join(kit, 'bin/flucastr'), ...args], { cwd, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(readFileSync(capture, 'utf8')).join('\n');
};
const lineWith = (text, needle) => text.split('\n').filter((line) => line.includes(needle));

try {
  // Given main with a modified BACKLOG.md, an untracked docs/x.md and a merged feature/old.
  const dirty = join(temp, 'dirty');
  mergedRepo(dirty);
  commit(dirty, 'BACKLOG.md', '# Backlog\n', 'Backlog');
  writeFileSync(join(dirty, 'BACKLOG.md'), '# Backlog\n- B1\n');
  mkdirSync(join(dirty, 'docs'));
  writeFileSync(join(dirty, 'docs', 'x.md'), 'note\n');
  for (const tool of ['claude', 'codex', 'pi']) {
    const out = launch(dirty, [tool]);
    assert.ok(out.includes('Git state at launch (`.`):'), `${tool}: Git state block`);
    assert.ok(out.includes('On `main`'), `${tool}: On main`);
    assert.ok(out.includes('Uncommitted control files (2): \'BACKLOG.md\', \'docs/x.md\''), `${tool}: both files as control`);
    assert.ok(!out.includes('Uncommitted product files'), `${tool}: no product files`);
    assert.ok(lineWith(out, 'Already integrated, do not return to them').some((line) => line.includes('`feature/old`')), `${tool}: feature/old integrated`);
    assert.ok(out.includes('git switch -c'), `${tool}: git switch -c`);
  }

  // Given a clean main (same merged branch): no Git state. The builder role gets none even when dirty.
  const clean = join(temp, 'clean');
  mergedRepo(clean);
  assert.ok(!launch(clean, ['claude']).includes('Git state'), 'clean main: no Git state');
  assert.ok(!launch(dirty, ['claude', 'builder', 'B1']).includes('Git state'), 'builder: no Git state');

  // Given a non-git folder: no Git state.
  const plain = join(temp, 'plain');
  mkdirSync(plain);
  assert.ok(!launch(plain, ['claude']).includes('Git state'), 'non-git folder: no Git state');

  // Given the current branch merged: "already integrated into main". Given a new dirty branch without commits: never integrated.
  git(clean, 'switch', '-q', 'feature/old');
  assert.ok(launch(clean, ['claude']).includes('`feature/old` is already integrated into main'), 'merged current branch');
  git(clean, 'switch', '-q', 'main');
  git(clean, 'switch', '-q', '-c', 'feature/new');
  writeFileSync(join(clean, 'new.txt'), 'work\n');
  const newBranch = launch(clean, ['claude']);
  assert.ok(newBranch.includes('On `feature/new`'), 'new branch is named');
  assert.ok(!lineWith(newBranch, 'feature/new').some((line) => /integrated/i.test(line)), 'new dirty branch is never integrated');

  // Given more integrated branches than are listed, Then the most recently committed ones show, whatever their names.
  const many = join(temp, 'many');
  makeRepo(many);
  for (const [day, name] of ['a1', 'a2', 'a3', 'a4', 'a5', 'z-latest'].entries()) {
    process.env.GIT_COMMITTER_DATE = `2030-01-0${day + 1}T00:00:00Z`;
    git(many, 'switch', '-q', '-c', `feature/${name}`);
    commit(many, `${name}.txt`, 'x\n', name);
    git(many, 'switch', '-q', 'main');
    git(many, 'merge', '-q', '--no-ff', '-m', `Merge ${name}`, `feature/${name}`);
  }
  delete process.env.GIT_COMMITTER_DATE;
  writeFileSync(join(many, 'pending.txt'), 'x\n');
  const listed = lineWith(launch(many, ['claude']), 'Already integrated')[0];
  assert.ok(listed.includes('`feature/z-latest`') && !listed.includes('`feature/a1`') && listed.includes('+1 more'), `most recent first: ${listed}`);

  // Given a clean main behind origin/main as last fetched, Then the person is asked to pull.
  const behind = join(temp, 'behind');
  makeRepo(behind);
  commit(behind, 'later.txt', 'x\n', 'Later');
  git(behind, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(behind, 'reset', '-q', '--hard', 'HEAD~1');
  const late = launch(behind, ['claude']);
  assert.ok(late.includes('main is 1 commit(s) behind origin/main: ask the person to pull.'), 'behind origin');
  assert.ok(!late.includes('- Next:'), 'a clean base behind origin asks only for the pull');
  assert.ok(late.includes(`Run \`${join(kit, 'bin/flucastr-state')}\` again`), 'the path to run it again');

  // Given more pending files than are listed, Then the rest are counted.
  for (let i = 10; i < 22; i++) writeFileSync(join(behind, `f${i}.txt`), 'x\n');
  const crowded = lineWith(launch(behind, ['claude']), 'Uncommitted product files')[0];
  assert.ok(crowded.includes('(12)') && crowded.endsWith("'f19.txt', +2 more"), `the rest are counted: ${crowded}`);

  // Given a non-git root with a dirty child repository holding .env: the child's files are prefixed, .env is not listed.
  const root = join(temp, 'root');
  mkdirSync(root);
  makeRepo(join(root, 'child'));
  writeFileSync(join(root, 'child', '.env'), 'TOKEN=example\n');
  mkdirSync(join(root, 'child', 'src'));
  writeFileSync(join(root, 'child', 'src', 'app.js'), 'x\n');
  mkdirSync(join(root, 'child', 'docs'));
  writeFileSync(join(root, 'child', 'docs', 'y.md'), 'x\n');
  const nested = launch(root, ['claude']);
  const block = nested.slice(nested.indexOf('Git state at launch'));
  assert.ok(block.includes('Git state at launch (`child`):'), 'child block');
  assert.ok(block.includes('child/src/app.js'), 'child file prefixed');
  assert.ok(lineWith(block, 'Uncommitted product files')[0].includes('child/docs/y.md'), 'control files are only the root ones');
  assert.ok(!block.includes('.env'), '.env not listed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('state launch: the planner prompt carries the Git state; clean, non-git and builder launches get none');
