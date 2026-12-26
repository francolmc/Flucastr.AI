import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B119: `flucastr-scope before` refuses another task's handoff while product changes are uncommitted. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-uncommitted-gate-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const run = (args, cwd) => {
  const r = spawnSync('bash', [scriptPath, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const before = (repo, id) => run(['before', id], repo);
const gitIn = (dir, ...args) => {
  const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} in ${dir}: ${r.stderr}`);
};
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const initRepo = (dir) => {
  mkdirSync(dir, { recursive: true });
  gitIn(dir, 'init', '-q');
  gitIn(dir, 'config', 'user.email', 'fixture@example.invalid');
  gitIn(dir, 'config', 'user.name', 'fixture');
};
const commitAll = (dir) => {
  gitIn(dir, 'add', '-A');
  gitIn(dir, 'commit', '-q', '-m', 'fixture');
};
// A committed repository: product file, backlog lines for T1, T2, and root control files; with `child` also a child repository of the same kind.
const newRepo = (name, child = false) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  initRepo(repo);
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'BACKLOG.md', '## Must\n- [ ] T1 first task\n- [ ] T1.2 subtask\n- [ ] T1.3 subtask\n- [ ] T2 second task\n');
  write(repo, 'AGENTS.md', '# fixture\n');
  write(repo, 'docs/note.md', 'note\n');
  commitAll(repo);
  if (child) {
    const c = join(repo, 'child-repo');
    initRepo(c);
    write(c, 'src/a.txt', 'child a\n');
    write(c, 'BACKLOG.md', '# child backlog\n');
    write(c, 'AGENTS.md', '# child agents\n');
    write(c, 'docs/note.md', 'child note\n');
    commitAll(c);
  }
  for (const id of ['T1', 'T1.2', 'T1.3', 'T2']) write(repo, `docs/handoffs/${id}.md`, `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n`);
  return repo;
};
const recordExists = (repo, id) => existsSync(join(repo, '.git/flucastr-scope', id));
const ledgerExists = (repo, task) => existsSync(join(repo, '.git/flucastr-handoffs', task));

try {
  // Given T1 recorded and src/a.txt uncommitted, When before T2, Then exit 2 naming the path; no snapshot, no ledger line for T2.
  {
    const repo = newRepo('refuse');
    assert.equal(before(repo, 'T1').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    const r = before(repo, 'T2');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('src/a.txt'), r.out);
    assert.ok(r.out.includes('uncommitted changes that are not of task T2: src/a.txt (1 path(s))'), r.out);
    assert.ok(r.out.includes('T2 is refused and nothing is recorded'), r.out);
    assert.equal(recordExists(repo, 'T2'), false, 'a refused before must not take a snapshot');
    assert.equal(ledgerExists(repo, 'T2'), false, 'a refused before must not touch the ledger');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given that tree, When before of another T1 subtask, Then exit 0. Back to T1 after T2 was recorded, with changes: exit 2.
  {
    const repo = newRepo('subtask');
    assert.equal(before(repo, 'T1').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    assert.equal(before(repo, 'T1.2').code, 0, 'another subtask of the last task passes while its changes are uncommitted');
    commitAll(repo);
    assert.equal(before(repo, 'T2').code, 0, 'a clean tree lets T2 be recorded');
    write(repo, 'src/a.txt', 'a changed again\n');
    const r = before(repo, 'T1.3');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('src/a.txt'), r.out);
    assert.equal(recordExists(repo, 'T1.3'), false, 'a refused before must not record T1.3');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given only root BACKLOG.md, AGENTS.md and docs/** uncommitted, Then before T2 passes.
  {
    const repo = newRepo('control');
    assert.equal(before(repo, 'T1').code, 0);
    write(repo, 'BACKLOG.md', '## Must\n- [ ] T1 first task\n- [ ] T1.2 subtask\n- [ ] T1.3 subtask\n- [ ] T2 second task (edited)\n');
    write(repo, 'AGENTS.md', '# fixture edited\n');
    write(repo, 'docs/note.md', 'note edited\n');
    write(repo, 'docs/new-untracked.md', 'new\n');
    const r = before(repo, 'T2');
    assert.equal(r.code, 0, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given the same names uncommitted inside a child repo, Then before T2 is refused and each path is prefixed by the child.
  {
    const repo = newRepo('child-control', true);
    assert.equal(before(repo, 'T1').code, 0);
    write(repo, 'child-repo/BACKLOG.md', '# child backlog edited\n');
    write(repo, 'child-repo/AGENTS.md', '# child agents edited\n');
    write(repo, 'child-repo/docs/note.md', 'child note edited\n');
    const r = before(repo, 'T2');
    assert.equal(r.code, 2, r.out);
    for (const path of ['child-repo/BACKLOG.md', 'child-repo/AGENTS.md', 'child-repo/docs/note.md']) {
      assert.ok(r.out.includes(path), `missing ${path}: ${r.out}`);
    }
    rmSync(repo, { recursive: true, force: true });
  }

  // Given an uncommitted or untracked file in a child repo, Then refused, path prefixed by the child.
  {
    const repo = newRepo('child-untracked', true);
    assert.equal(before(repo, 'T1').code, 0);
    write(repo, 'child-repo/src/new.txt', 'new in child\n');
    const r = before(repo, 'T2');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('child-repo/src/new.txt'), r.out);
    assert.equal(recordExists(repo, 'T2'), false);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given no flucastr-last-task and a T1 ledger (upgrade), Then before T1 passes dirty.
  {
    const repo = newRepo('upgrade');
    assert.equal(before(repo, 'T1').code, 0);
    assert.equal(run(['clear', 'T1'], repo).code, 0);
    unlinkSync(join(repo, '.git/flucastr-last-task'));
    write(repo, 'src/a.txt', 'a changed\n');
    const r = before(repo, 'T1');
    assert.equal(r.code, 0, r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given no flucastr-last-task and no ledger, Then before T1 with a dirty tree is refused.
  {
    const repo = newRepo('no-ledger');
    write(repo, 'src/a.txt', 'a changed\n');
    const r = before(repo, 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('src/a.txt'), r.out);
    assert.equal(recordExists(repo, 'T1'), false);
    rmSync(repo, { recursive: true, force: true });
  }

  console.log('uncommitted gate passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
