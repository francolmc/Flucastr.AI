import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B146.1: `flucastr-handoff accept` refuses a handoff whose `flucastr-quality mutate` has not run on the current changes;
// changes to *.md or docs/ files do not move the review. Temporary git repositories only; no model.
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
const scope = (repo, ...args) => run('bash', [join(bin, 'flucastr-scope'), ...args], repo);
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

// A fixture repository with a Tests: line in AGENTS.md unless `agents` says otherwise, and the handoff written (not yet prepared).
const makeRepo = ({ agents = 'Tests: true\n' } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  write(repo, 'AGENTS.md', `# Fixture\n\n${agents}`);
  write(repo, 'src/a.js', 'const total = 1 + 2;\n');
  write(repo, 'src/a.md', 'notes\n');
  write(repo, 'docs/guide.txt', 'guide\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/T1.2.md', handoffText);
  return repo;
};

// Prepared: the record is taken, then the builder changes a code line and writes a completed report.
const prepared = (options) => {
  const repo = makeRepo(options);
  assert.equal(handoff(repo, 'prepare', 'T1.2').code, 0);
  write(repo, 'src/a.js', 'const total = 1 + 3;\n');
  write(repo, 'docs/handoffs/T1.2.report.md', reportText);
  return repo;
};

// Scenario 1: accept without mutate refuses, names the mutate command, keeps the record, marks nothing.
{
  const repo = prepared();
  const r = handoff(repo, 'accept', 'T1.2');
  assert.equal(r.code, 2, r.out);
  assert.match(r.out, /not accepted: .*flucastr-quality mutate T1\.2/);
  assert.ok(existsSync(recordPath(repo)), 'a refused accept keeps the record');
  assert.ok(!existsSync(validatedPath(repo)), 'a refused accept is not marked validated');
  assert.equal(quality(repo, 'reviewed', 'T1.2').code, 1, 'reviewed is 1 with no mark');
}

// Scenario 2: mutate, then accept exits 0; the mark is written and accept marks and clears.
{
  const repo = prepared();
  const m = quality(repo, 'mutate', 'T1.2');
  assert.equal(m.code, 0, m.out);
  assert.match(m.out, /1 mutant\(s\)/);
  assert.ok(existsSync(reviewPath(repo)), 'mutate writes the review mark');
  assert.equal(quality(repo, 'reviewed', 'T1.2').code, 0, 'reviewed is 0 right after mutate');
  const r = handoff(repo, 'accept', 'T1.2');
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(validatedPath(repo)), 'accept marks the handoff validated');
  assert.ok(!existsSync(recordPath(repo)), 'accept clears the record');
}

// Scenario 3: a non-doc changed file that changes again after mutate refuses; a new mutate reviews it again.
{
  const repo = prepared();
  assert.equal(quality(repo, 'mutate', 'T1.2').code, 0);
  write(repo, 'src/a.js', 'const total = 1 + 4;\n');
  assert.equal(quality(repo, 'reviewed', 'T1.2').code, 1, 'reviewed is 1 after the code changed again');
  const refused = handoff(repo, 'accept', 'T1.2');
  assert.equal(refused.code, 2, refused.out);
  assert.match(refused.out, /not accepted: .*flucastr-quality mutate T1\.2/);
  assert.ok(!existsSync(validatedPath(repo)), 'a refused accept is not marked validated');
  assert.equal(quality(repo, 'mutate', 'T1.2').code, 0);
  assert.equal(handoff(repo, 'accept', 'T1.2').code, 0, 'accept passes after mutate reviews the new change');
}

// Scenario 3b: after mutate, only a *.md file and a docs/ file change; accept still passes.
{
  const repo = prepared();
  assert.equal(quality(repo, 'mutate', 'T1.2').code, 0);
  write(repo, 'src/a.md', 'notes edited after the review\n');
  write(repo, 'docs/guide.txt', 'guide edited after the review\n');
  assert.equal(quality(repo, 'reviewed', 'T1.2').code, 0, 'md and docs changes do not move the review');
  const r = handoff(repo, 'accept', 'T1.2');
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(validatedPath(repo)), 'accept marks the handoff validated');
}

// Scenario 4: no Tests: line, or a failing baseline: mutate prints "not run" and accept is allowed.
for (const agents of ['No test command here.\n', 'Tests: false\n']) {
  const repo = prepared({ agents });
  const m = quality(repo, 'mutate', 'T1.2');
  assert.equal(m.code, 2, m.out);
  assert.match(m.out, /quality mutate: not run/);
  assert.ok(existsSync(reviewPath(repo)), 'a "not run" result still writes the review mark');
  const r = handoff(repo, 'accept', 'T1.2');
  assert.equal(r.code, 0, `${agents.trim()}: ${r.out}`);
  assert.ok(existsSync(validatedPath(repo)), 'accept marks the handoff validated');
}

// Scenario 5: mutate ran, then clear and a new prepare: accept refuses, since clear removed the mark.
{
  const repo = prepared();
  assert.equal(quality(repo, 'mutate', 'T1.2').code, 0);
  assert.equal(scope(repo, 'clear', 'T1.2').code, 0);
  assert.ok(!existsSync(reviewPath(repo)), 'clear removes the review mark');
  assert.equal(handoff(repo, 'prepare', 'T1.2').code, 0);
  const r = handoff(repo, 'accept', 'T1.2');
  assert.equal(r.code, 2, r.out);
  assert.ok(!existsSync(validatedPath(repo)), 'a refused accept is not marked validated');
}

// Scenario 6: mutate without a record is not verified and writes no mark.
{
  const repo = makeRepo();
  const m = quality(repo, 'mutate', 'T1.2');
  assert.equal(m.code, 2, m.out);
  assert.ok(!existsSync(reviewPath(repo)), 'a mutate that cannot verify writes no mark');
}

rmSync(sandbox, { recursive: true, force: true });

console.log('handoff review: accept requires a mutate mark on the current changes; md and docs changes do not move it; clear removes it; in temporary repositories, passed');
