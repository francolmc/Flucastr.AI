import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B169.8: `flucastr-handoff accept` does not require `flucastr-quality mutate`; mutate stays optional and writes no mark.
// Temporary git repositories only; no model.
const root = resolve(new URL('../..', import.meta.url).pathname);
const bin = join(root, 'kit/bin');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-review-test-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
};
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const run = (command, args, repo) => {
  const r = spawnSync(command, args, { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const handoff = (repo, ...args) => run('bash', [join(bin, 'flucastr-handoff'), ...args], repo);
const quality = (repo, ...args) => run('node', [join(bin, 'flucastr-quality'), ...args], repo);
const gitPath = (repo, path) => resolve(repo, git(repo, 'rev-parse', '--git-path', path).trim());
const recordPath = (repo) => gitPath(repo, 'flucastr-scope/T1.2');
const validatedPath = (repo) => gitPath(repo, 'flucastr-validated/T1.2');
const reviewPath = (repo) => gitPath(repo, 'flucastr-quality/T1.2');

// Areas hold the code file and its notes, and a docs file; the check is `none` so no test command runs for the handoff.
const handoffText = [
  '# T1.2 fixture', '', '## Goal', 'Work.', '', '## Areas',
  '- `src/a.js`', '- `src/a.md`', '- `docs/guide.txt`', '',
  '## Check', '- none — docs only', '', '## Scenarios', '- none', '',
].join('\n');
const reportText = '# T1.2 Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: fixture\n  - Result: pass - fixture ok\n';

// A fixture repository with a Tests: line in AGENTS.md, and the handoff written (not yet prepared).
const makeRepo = () => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  write(repo, 'AGENTS.md', '# Fixture\n\nTests: true\n');
  write(repo, 'src/a.js', 'const total = 1 + 2;\n');
  write(repo, 'src/a.md', 'notes\n');
  write(repo, 'docs/guide.txt', 'guide\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/T1.2.md', handoffText);
  return repo;
};

// Prepared: the record is taken, then the builder changes a code line and writes a completed report.
const prepared = () => {
  const repo = makeRepo();
  assert.equal(handoff(repo, 'prepare', 'T1.2').code, 0);
  write(repo, 'src/a.js', 'const total = 1 + 3;\n');
  write(repo, 'docs/handoffs/T1.2.report.md', reportText);
  return repo;
};

// Scenario 1: accept without mutate exits 0, marks the handoff and clears the record.
{
  const repo = prepared();
  const r = handoff(repo, 'accept', 'T1.2');
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(validatedPath(repo)), 'accept marks the handoff validated');
  assert.ok(!existsSync(recordPath(repo)), 'accept clears the record');
}

// Scenario 2: mutate reports as before and writes no mark; reviewed is no longer a command (a usage error).
{
  const repo = prepared();
  const m = quality(repo, 'mutate', 'T1.2');
  assert.equal(m.code, 0, m.out);
  assert.match(m.out, /quality mutate: 1 mutant\(s\)/);
  assert.ok(!existsSync(reviewPath(repo)), 'mutate writes no review mark');
  const r = quality(repo, 'reviewed', 'T1.2');
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /usage: flucastr-quality duplicates <ID> \| mutate <ID>/);
}

rmSync(sandbox, { recursive: true, force: true });

console.log('handoff review: accept passes without mutate; mutate writes no mark and reviewed is a usage error; in temporary repositories, passed');
