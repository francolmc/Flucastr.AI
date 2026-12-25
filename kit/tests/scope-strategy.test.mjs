import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B97: `flucastr-scope before` stops a task with three unvalidated handoffs unless the person approved a strategy.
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
    assert.ok(r.out.includes('Approved by the person:'), r.out);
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

  console.log('scope strategy brake passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
