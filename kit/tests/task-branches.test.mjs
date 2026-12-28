import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agent = readFileSync(join(root, 'kit/agents/planner.md'), 'utf8');
const directive = readFileSync(join(root, 'kit/directives/planner.md'), 'utf8');
assert.match(agent, /ask the person to choose its base branch/);
assert.match(agent, /directives\/planner\.md/);
assert.doesNotMatch(agent, /directives\/task-branches\.md/);
for (const text of ['.env.example', 'no auto-audits', 'report structure differences without changing membership', 'feature/', 'fix/', 'chore/', 'git switch -c', 'tracked/untracked', 'ambiguous', 'same identified task/repo', 'Reuse only active branch']) {
  assert.ok(directive.toLowerCase().includes(text.toLowerCase()), `protocol should cover ${text}`);
}

// B141.1: the branch comes before any change of a task, pending changes travel with it and are never offered for discard.
for (const text of [
  "Before a task's first change, yours or a builder's",
  'travel to the new branch, so nothing is lost',
  'other product changes: name them and ask the person to commit first',
  'never offer to discard them',
  "run the kit's `bin/flucastr-state`: git wins over notes",
]) assert.ok(directive.includes(text), `protocol should cover ${text}`);

// These isolated Git fixtures test Git mechanics and guard conditions, not planner/model behavior.
const temp = mkdtempSync(join(tmpdir(), 'flucastr-task-branches-'));
const repo = join(temp, 'repo');
mkdirSync(repo);
const git = (args, options = {}) => {
  const result = spawnSync('git', args, { cwd: repo, encoding: 'utf8', ...options });
  assert.equal(result.status, 0, `git ${args.join(' ')}: ${result.stderr}`);
  return result.stdout.trim();
};
try {
  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.name', 'Fixture']);
  git(['config', 'user.email', 'fixture@example.invalid']);
  writeFileSync(join(repo, 'tracked.txt'), 'base\n');
  git(['add', 'tracked.txt']);
  git(['commit', '-qm', 'fixture base']);

  // Clean selected active base and unused name: creation is from that base.
  assert.equal(git(['status', '--porcelain']), '');
  assert.equal(git(['branch', '--list', 'feature/fixture']).length, 0);
  git(['switch', '-c', 'feature/fixture']);
  assert.equal(git(['branch', '--show-current']), 'feature/fixture');
  assert.equal(git(['rev-parse', 'HEAD']), git(['rev-parse', 'main']));

  // A dirty tree is visible; switching back to base makes the wrong-active-base guard visible.
  writeFileSync(join(repo, 'untracked.txt'), 'dirty\n');
  assert.match(git(['status', '--porcelain']), /\?\? untracked\.txt/);
  // B141.1: creating a branch from a dirty base keeps both the modified and the untracked file.
  git(['switch', 'main']);
  writeFileSync(join(repo, 'tracked.txt'), 'changed\n');
  git(['switch', '-c', 'chore/carried']);
  assert.equal(readFileSync(join(repo, 'tracked.txt'), 'utf8'), 'changed\n');
  assert.match(git(['status', '--porcelain']), /M tracked\.txt\n\?\? untracked\.txt/);
  git(['restore', 'tracked.txt']);
  git(['switch', 'feature/fixture']);
  rmSync(join(repo, 'untracked.txt'));
  git(['switch', 'main']);
  assert.equal(git(['branch', '--show-current']), 'main');
  git(['switch', 'feature/fixture']);
  assert.equal(git(['branch', '--list', 'feature/fixture']).split('\n').length, 1); // name collision
  const missingBase = spawnSync('git', ['show-ref', '--verify', '--quiet', 'refs/heads/missing-base'], { cwd: repo });
  assert.equal(missingBase.status, 1); // selected base is absent
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('B25.1 task-branch protocol and isolated Git fixture checks passed');
