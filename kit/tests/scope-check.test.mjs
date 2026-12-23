import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-scope');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-scope-test-'));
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
const scope = (repo, mode, id = 'T1') => {
  const r = spawnSync('bash', [script, mode, id], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};

// A fixture repository: tracked files, one already-dirty file, and a handoff with Areas.
const makeRepo = (areasBlock = '- `src/a.txt`') => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/header.txt', 'header\n');
  write(repo, 'src/ui/x', 'ui\n');
  write(repo, 'src/ui2/x', 'ui2\n');
  write(repo, 'notes.txt', 'notes\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'notes.txt', 'notes edited before the snapshot\n');
  write(repo, 'docs/handoffs/T1.md', `# T1 fixture\n\n## Goal\nWork.\n\n## Areas\n${areasBlock}\n\nSolo lectura: \`src/header.txt\`.\n\n## Scenarios\n- none\n`);
  return repo;
};

try {
  // Scenario 1: an edit inside Areas passes; the dirty file recorded before is ignored.
  {
    const repo = makeRepo();
    let r = scope(repo, 'before');
    assert.equal(r.code, 0, r.out);
    write(repo, 'src/a.txt', 'a changed\n');
    r = scope(repo, 'after');
    assert.equal(r.code, 0, r.out);
    assert.ok(!r.out.includes('notes.txt'), 'pre-existing dirty file must be ignored');
  }

  // Scenario 2: a rewrite, a new untracked file and a deleted tracked file outside Areas fail and are named.
  {
    const repo = makeRepo();
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'src/header.txt', 'header rewritten by builder\n');
    let r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('src/header.txt'), r.out);
  }
  {
    const repo = makeRepo();
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/new-untracked.txt', 'new\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('src/new-untracked.txt'), r.out);
  }
  {
    const repo = makeRepo();
    assert.equal(scope(repo, 'before').code, 0);
    unlinkSync(join(repo, 'src/header.txt'));
    const r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('src/header.txt'), r.out);
  }

  // Scenario 3: Areas folders match by path segment; the report is always allowed.
  {
    const repo = makeRepo('- `src/ui/`');
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/ui/x', 'ui changed\n');
    write(repo, 'docs/handoffs/T1.report.md', 'report\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 0, r.out);
  }
  {
    const repo = makeRepo('- `src/ui/`');
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/ui2/x', 'ui2 changed\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('src/ui2/x'), r.out);
  }

  // Scenario 4: anything that cannot be verified exits 2 with "not verified", never 0.
  {
    const repo = makeRepo();
    const r = scope(repo, 'after');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
  }
  for (const areasBlock of ['Sin listas: solo texto libre.', '- root repository (repository root `.`): `src/a.txt`\n- child repository (repository root `child-repo`): `child-repo/src/`']) {
    const repo = makeRepo(areasBlock);
    assert.equal(scope(repo, 'before').code, 0);
    const r = scope(repo, 'after');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
  }
  {
    const dir = mkdtempSync(join(sandbox, 'plain-'));
    const r = scope(dir, 'before');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
  }

  // Free text in Areas is ignored; only list lines under "## Areas" are read.
  {
    const repo = makeRepo('Texto libre que no es ruta.\n- `src/a.txt`');
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 0, r.out);
  }

  // A second `before` never overwrites the record: the edit made after the first one stays visible.
  {
    const repo = makeRepo();
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/header.txt', 'header rewritten before a second before\n');
    let r = scope(repo, 'before');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
    r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('out of scope: src/header.txt'), r.out);
  }

  // `clear` removes the record (exit 0 with or without one); after it `before` takes a new record.
  {
    const repo = makeRepo();
    assert.equal(scope(repo, 'clear').code, 0);
    assert.equal(scope(repo, 'before').code, 0);
    assert.equal(scope(repo, 'clear').code, 0);
    let r = scope(repo, 'after');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    r = scope(repo, 'after');
    assert.equal(r.code, 0, r.out);
  }

  // `clear` outside a repository or with an invalid ID exits 2 and never passes.
  {
    const dir = mkdtempSync(join(sandbox, 'plain-clear-'));
    const r = scope(dir, 'clear');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
  }
  {
    const repo = makeRepo();
    const r = scope(repo, 'clear', '../T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
  }

  // Usage errors never pass, and the usage message names all three modes.
  {
    const repo = makeRepo();
    const r = scope(repo, 'sideways');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('before|after|clear'), r.out);
  }

  console.log('flucastr-scope checks passed: in-scope pass, out-of-scope fail, unverified exits 2');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
