import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B97: `flucastr-scope before` stops a task with three unvalidated handoffs until an approach is written (B111: by the planner).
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
const handoff = (repo, id, day) => {
  const path = join(repo, 'docs/handoffs', `${id}.md`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n`);
  // Explicit dates, so the order of modification does not depend on the clock.
  const t = new Date(Date.UTC(2026, 11, day));
  utimesSync(path, t, t);
};
const approve = (repo, day, text = 'Approved by the person: 2026-12-25\n') => {
  const path = join(repo, 'docs/handoffs/B35.2.approach.md');
  writeFileSync(path, `# B35.2 approach\n\n${text}`);
  const t = new Date(Date.UTC(2026, 11, day));
  utimesSync(path, t, t);
};
const before = (repo, id) => {
  const r = spawnSync('bash', [script, 'before', id], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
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
const recordExists = (repo, id) => existsSync(join(repo, '.git/flucastr-scope', id));

try {
  // Three handoffs of B35.2 and the current B35.2c: refused, the message names the task, the reason and the file, and nothing is recorded.
  {
    const repo = newRepo('three');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.2b', 3);
    handoff(repo, 'B35.2c', 4);
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('B35.2'), r.out);
    assert.ok(r.out.includes('without validation'), r.out);
    assert.ok(r.out.includes('docs/handoffs/B35.2.approach.md'), r.out);
    assert.ok(r.out.includes('Set by the planner:'), r.out);
    assert.ok(r.out.includes('do not ask the person'), r.out);
    assert.ok(r.out.includes('Approved by the person:'), r.out);
    assert.ok(r.out.includes('flucastr-scope validated'), r.out);
    assert.equal(recordExists(repo, 'B35.2c'), false, 'a refused before must not record');
    rmSync(repo, { recursive: true, force: true });
  }

  // Two previous handoffs: allowed.
  {
    const repo = newRepo('two');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.2b', 3);
    rmSync(join(repo, 'docs/handoffs/B35.2b.md'));
    handoff(repo, 'B35.2c', 4);
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 0, r.out);
    assert.equal(recordExists(repo, 'B35.2c'), true);
    rmSync(repo, { recursive: true, force: true });
  }

  // Other tasks, reports, approach files and the current handoff do not count.
  {
    const repo = newRepo('others');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.1', 3);
    handoff(repo, 'B35.20', 3);
    handoff(repo, 'B35.2c', 4);
    writeFileSync(join(repo, 'docs/handoffs/B35.2a.report.md'), 'report\n');
    writeFileSync(join(repo, 'docs/handoffs/B35.2b.report.md'), 'report\n');
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 0, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // With the approval line, only handoffs newer than the approval file count: one newer handoff is allowed.
  {
    const repo = newRepo('approved');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.2b', 3);
    handoff(repo, 'B35.2c', 4);
    approve(repo, 2);
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 0, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // B111: the planner's own line lets it go on without the person, and only newer handoffs count after it.
  {
    const repo = newRepo('planner-set');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.2b', 3);
    handoff(repo, 'B35.2c', 4);
    approve(repo, 3, 'Set by the planner: 2026-12-26\n');
    assert.equal(before(repo, 'B35.2c').code, 0);
    handoff(repo, 'B35.2d', 5);
    handoff(repo, 'B35.2e', 6);
    handoff(repo, 'B35.2f', 7);
    const r = before(repo, 'B35.2f');
    assert.equal(r.code, 2, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // The template's own comment is not an approval line.
  {
    const repo = newRepo('template');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.2b', 3);
    handoff(repo, 'B35.2c', 4);
    approve(repo, 5, readFileSync(join(kit, 'templates/approach.md'), 'utf8'));
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 2, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // Without the approval line the file changes nothing: still refused.
  {
    const repo = newRepo('no-line');
    handoff(repo, 'B35.2', 1);
    handoff(repo, 'B35.2a', 2);
    handoff(repo, 'B35.2b', 3);
    handoff(repo, 'B35.2c', 4);
    approve(repo, 2, 'Approved by someone else: 2026-12-25\n');
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 2, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // B105: `validated <ID>` marks a completed handoff whose checks passed; marked handoffs stop counting while their .md is unchanged.
  const runScope = (repo, ...args) => {
    const r = spawnSync('bash', [script, ...args], { cwd: repo, env, encoding: 'utf8' });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };
  const validated = (repo, id) => runScope(repo, 'validated', id);
  const markPath = (repo, id) => join(repo, '.git/flucastr-validated', id);
  const writeReport = (repo, id, text) => writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), text);
  const completed = '# X Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: one\n  - Result: pass — checked\n';
  const hashOf = (repo, id) => {
    const r = spawnSync('git', ['hash-object', '--no-filters', '--', join('docs/handoffs', `${id}.md`)], { cwd: repo, env, encoding: 'utf8' });
    return r.stdout.trim();
  };

  // validated with a completed report and no failed result: exit 0, the mark holds the hash of the .md, nothing else changes.
  {
    const repo = newRepo('validated-ok');
    handoff(repo, 'B35.2', 1);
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
    handoff(repo, 'B35.2', 1);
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

  // Three marked handoffs of the task: a 4th is allowed.
  {
    const repo = newRepo('marked-three');
    for (const [id, day] of [['B35.2', 1], ['B35.2a', 2], ['B35.2b', 3]]) {
      handoff(repo, id, day);
      writeReport(repo, id, completed);
      assert.equal(validated(repo, id).code, 0);
    }
    handoff(repo, 'B35.2c', 4);
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 0, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // A marked handoff whose .md changed counts again: three changed marked handoffs refuse the 4th.
  {
    const repo = newRepo('marked-changed');
    for (const [id, day] of [['B35.2', 1], ['B35.2a', 2], ['B35.2b', 3]]) {
      handoff(repo, id, day);
      writeReport(repo, id, completed);
      assert.equal(validated(repo, id).code, 0);
      writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id} changed after the check\n\n## Areas\n- \`src/a.txt\`\n`);
    }
    handoff(repo, 'B35.2c', 4);
    const r = before(repo, 'B35.2c');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('flucastr-scope validated'), r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // A new record for X removes its mark; clear X leaves it.
  {
    const repo = newRepo('mark-removal');
    handoff(repo, 'B35.2c', 4);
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

  console.log('scope strategy brake passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
