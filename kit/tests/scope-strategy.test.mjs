import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B105: `flucastr-scope validated` marks a completed handoff whose checks passed; `before` keeps that mark's record. B120.3: the
// subtask limit that used to be a 3-unvalidated brake is gone; subtask-limit.test.mjs covers the limit.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-scope');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-strategy-test-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
};
const handoff = (repo, id) => {
  const path = join(repo, 'docs/handoffs', `${id}.md`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n`);
};
const runScope = (repo, ...args) => {
  const r = spawnSync('bash', [script, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const before = (repo, id) => runScope(repo, 'before', id);
const validated = (repo, id) => runScope(repo, 'validated', id);
const markPath = (repo, id) => join(repo, '.git/flucastr-validated', id);
const writeReport = (repo, id, text) => writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), text);
const completed = '# X Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: one\n  - Result: pass — checked\n';
const hashOf = (repo, id) => {
  const r = spawnSync('git', ['hash-object', '--no-filters', '--', join('docs/handoffs', `${id}.md`)], { cwd: repo, env, encoding: 'utf8' });
  return r.stdout.trim();
};
const newRepo = (name) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  return repo;
};

try {
  // B105: validated with a completed report and no failed result: exit 0, the mark holds the hash of the .md, nothing else changes.
  {
    const repo = newRepo('validated-ok');
    handoff(repo, 'B35.2');
    writeReport(repo, 'B35.2', completed);
    const statusBefore = spawnSync('git', ['status', '--porcelain'], { cwd: repo, env, encoding: 'utf8' }).stdout;
    const mdBefore = readFileSync(join(repo, 'docs/handoffs/B35.2.md'), 'utf8');
    const r = validated(repo, 'B35.2');
    assert.equal(r.code, 0, r.out);
    assert.equal(readFileSync(markPath(repo, 'B35.2'), 'utf8').trim(), hashOf(repo, 'B35.2'));
    assert.equal(readFileSync(join(repo, 'docs/handoffs/B35.2.md'), 'utf8'), mdBefore);
    assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: repo, env, encoding: 'utf8' }).stdout, statusBefore);
    rmSync(repo, { recursive: true, force: true });
  }

  // validated refuses without a handoff, without a report, with a report not completed, or with Result: fail: exit 2, no mark.
  {
    const repo = newRepo('validated-refuse');
    handoff(repo, 'B35.2');
    writeReport(repo, 'B35.2', completed);
    const noHandoff = validated(repo, 'B35.9');
    assert.equal(noHandoff.code, 2, noHandoff.out);
    rmSync(join(repo, 'docs/handoffs/B35.2.report.md'));
    const noReport = validated(repo, 'B35.2');
    assert.equal(noReport.code, 2, noReport.out);
    writeReport(repo, 'B35.2', completed.replace('completed', 'blocked'));
    const notCompleted = validated(repo, 'B35.2');
    assert.equal(notCompleted.code, 2, notCompleted.out);
    writeReport(repo, 'B35.2', completed.replace('Result: pass', 'Result: fail'));
    const failed = validated(repo, 'B35.2');
    assert.equal(failed.code, 2, failed.out);
    assert.equal(existsSync(markPath(repo, 'B35.2')), false, 'a refused validated must not mark');
    rmSync(repo, { recursive: true, force: true });
  }

  // A new record for X removes its mark; clear X leaves it.
  {
    const repo = newRepo('mark-removal');
    handoff(repo, 'B35.2c');
    writeReport(repo, 'B35.2c', completed);
    assert.equal(validated(repo, 'B35.2c').code, 0);
    assert.equal(runScope(repo, 'clear', 'B35.2c').code, 0);
    assert.equal(existsSync(markPath(repo, 'B35.2c')), true, 'clear must leave the mark');
    assert.equal(before(repo, 'B35.2c').code, 0);
    assert.equal(existsSync(markPath(repo, 'B35.2c')), false, 'before must remove the mark');
    rmSync(repo, { recursive: true, force: true });
  }

  // The usage text names validated.
  {
    const repo = newRepo('usage');
    const r = runScope(repo, 'bogus', 'B35.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('before|after|clear|validated'), r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  console.log('scope validated and mark checks passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
