import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B131.1: `flucastr-scope after` refuses a handoff whose ## Areas differ from those `before` recorded, even when git ignores docs/handoffs/.
// Temporary git repositories only; no model and nothing outside the temporary directory.
const kit = resolve(new URL('..', import.meta.url).pathname);
const wrapper = join(kit, 'bin/flucastr-handoff');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-handoff-areas-'));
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
const run = (repo, script, ...args) => {
  const r = spawnSync('bash', [script, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const gitPath = (repo, path) => resolve(repo, git(repo, 'rev-parse', '--git-path', path).trim());
const recordPath = (repo) => gitPath(repo, 'flucastr-scope/T1.2');
const markPath = (repo) => gitPath(repo, 'flucastr-validated/T1.2');
const copyPath = (repo) => gitPath(repo, 'flucastr-check/T1.2.handoff');
const reviewPath = (repo) => gitPath(repo, 'flucastr-quality/T1.2');
// B146.1: accept needs flucastr-quality mutate's mark on the current changes; these fixtures have no test command, so mutate
// says "not run" and writes the mark.
const review = (repo) => {
  const r = spawnSync('node', [join(kit, 'bin/flucastr-quality'), 'mutate', 'T1.2'], { cwd: repo, env, encoding: 'utf8' });
  assert.ok(existsSync(reviewPath(repo)), `mutate must write its review mark: ${r.stdout}${r.stderr}`);
};

// A handoff with the given Areas, a ## Check of `- \`true\``, and the given Notes text.
const handoffText = (areas = ['src/a.txt'], notes = 'Note.') => [
  '# T1.2 fixture',
  '',
  '## Goal',
  'Work.',
  '',
  '## Areas',
  ...areas.map((a) => `- \`${a}\``),
  '',
  '## Check',
  '- `true`',
  '',
  '## Notes',
  notes,
  '',
  '## Scenarios',
  '- none',
  '',
].join('\n');

// A fixture repository on task T1 with docs/handoffs/ ignored by git, src/a.txt and src/b.txt tracked, and the handoff
// prepared with the given Areas (so `before` has recorded them).
const makeRepo = (areas) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, '.gitignore', 'docs/handoffs/\n');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/b.txt', 'b\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/T1.2.md', handoffText(areas));
  const r = run(repo, wrapper, 'prepare', 'T1.2');
  assert.equal(r.code, 0, r.out);
  assert.equal(git(repo, 'status', '--porcelain', '--ignored', 'docs/handoffs/').trim(), '!! docs/handoffs/', 'docs/handoffs/ must be ignored by git');
  return repo;
};
const editHandoff = (repo, areas, notes) => write(repo, 'docs/handoffs/T1.2.md', handoffText(areas, notes));
const reportOf = (repo, status = 'completed') =>
  write(repo, 'docs/handoffs/T1.2.report.md', ['# T1.2 report', '', `Status: ${status}`, '', '## Scenarios', '- Result: pass', ''].join('\n'));

try {
  // Given the fixture with Areas src/a.txt, When Areas gain src/b.txt, src/b.txt changes and accept runs,
  // Then exit 2, the output names Areas and the added path, and the record is kept.
  {
    const repo = makeRepo(['src/a.txt']);
    editHandoff(repo, ['src/a.txt', 'src/b.txt']);
    write(repo, 'src/b.txt', 'changed\n');
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /Areas/);
    assert.match(r.out, /added: src\/b\.txt/);
    assert.ok(existsSync(recordPath(repo)), 'the record must be kept after a refused accept');
    assert.ok(!existsSync(markPath(repo)), 'a refused accept must not mark the handoff');
  }
  // Given the fixture with Areas src/a.txt and src/b.txt, When Areas lose src/b.txt with no file change and collect runs,
  // Then its exit is 2 and the output names the removed path.
  {
    const repo = makeRepo(['src/a.txt', 'src/b.txt']);
    editHandoff(repo, ['src/a.txt']);
    reportOf(repo);
    const r = run(repo, wrapper, 'collect', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /removed: src\/b\.txt/);
  }
  // Given the fixture with Areas src/a.txt, When Areas gain src/c.txt with no file change and collect runs,
  // Then its exit is 2 and the output names the added path.
  {
    const repo = makeRepo(['src/a.txt']);
    editHandoff(repo, ['src/a.txt', 'src/c.txt']);
    reportOf(repo);
    const r = run(repo, wrapper, 'collect', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /added: src\/c\.txt/);
  }
  // Given the fixture with Areas src/a.txt and src/b.txt, When only the Areas lines are reordered and no Notes change,
  // and src/a.txt changes, Then accept exits 0.
  {
    const repo = makeRepo(['src/a.txt', 'src/b.txt']);
    editHandoff(repo, ['src/b.txt', 'src/a.txt']);
    write(repo, 'src/a.txt', 'changed\n');
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(markPath(repo)), 'accept must mark the handoff');
  }
  // Given the fixture with Areas src/a.txt, When only the Notes change and src/a.txt changes, Then accept exits 0.
  {
    const repo = makeRepo(['src/a.txt']);
    editHandoff(repo, ['src/a.txt'], 'Notes edited by the planner.');
    write(repo, 'src/a.txt', 'changed\n');
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(markPath(repo)), 'accept must mark the handoff');
  }
  // Given the fixture without its recorded copy of the handoff, When Areas gain a path with no file change and after runs,
  // Then exit 0: without a copy nothing is compared (today's behavior).
  {
    const repo = makeRepo(['src/a.txt']);
    rmSync(copyPath(repo));
    editHandoff(repo, ['src/a.txt', 'src/c.txt']);
    const r = run(repo, join(kit, 'bin/flucastr-scope'), 'after', 'T1.2');
    assert.equal(r.code, 0, r.out);
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('handoff areas: after refuses Areas that differ from the recorded copy (added or removed paths), accepts reordered or Notes-only edits, and compares nothing without a copy; in temporary repositories, passed');
