import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// flucastr-scope in workspaces: child repositories are recorded too. Every fixture is a temporary folder.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-scope');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-scope-workspace-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed in ${cwd}: ${r.stderr}`);
};
const write = (dir, path, text) => {
  const full = join(dir, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const scope = (repo, mode, id = 'T1') => {
  const r = spawnSync('bash', [script, mode, id], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};

// Root repository with a handoff, and optionally a child repository api/ (a.js, b.js).
const makeWorkspace = ({ ignoreChild = false, child = true, areas = '- `api/a.js`' } = {}) => {
  const root = mkdtempSync(join(sandbox, 'ws-'));
  git(root, 'init', '-q');
  write(root, '.git/flucastr-last-task', 'T1\n');
  write(root, 'docs/handoffs/T1.md', `# T1 fixture\n\n## Areas\n${areas}\n\n## Scenarios\n- fixture\n`);
  if (ignoreChild) write(root, '.gitignore', 'api/\n');
  if (child) {
    write(root, 'api/a.js', 'a1');
    write(root, 'api/b.js', 'b1');
    git(join(root, 'api'), 'init', '-q');
  }
  return root;
};

// Scenario 1: a child repository changed outside Areas exits 1 and names the path, ignored or not.
for (const ignoreChild of [false, true]) {
  const mutations = [
    ['modifies', (r) => write(r, 'api/b.js', 'b2'), 'api/b.js'],
    ['deletes', (r) => rmSync(join(r, 'api/b.js')), 'api/b.js'],
    ['creates', (r) => write(r, 'api/new.js', 'n'), 'api/new.js'],
  ];
  for (const [label, mutate, path] of mutations) {
    const root = makeWorkspace({ ignoreChild });
    assert.equal(scope(root, 'before').code, 0);
    mutate(root);
    const r = scope(root, 'after');
    assert.equal(r.code, 1, `${label}, ignored=${ignoreChild}: ${r.out}`);
    assert.ok(r.out.includes(`out of scope: ${path}`), r.out);
  }
}

// Scenario 1, inside Areas: only api/a.js changed, exits 0 (ignored or not).
for (const ignoreChild of [false, true]) {
  const root = makeWorkspace({ ignoreChild });
  assert.equal(scope(root, 'before').code, 0);
  write(root, 'api/a.js', 'a2');
  const r = scope(root, 'after');
  assert.equal(r.code, 0, `ignored=${ignoreChild}: ${r.out}`);
  assert.ok(r.out.includes('all within Areas'), r.out);
}

// Scenario 1: a hidden child repository (.x) is recorded.
{
  const root = makeWorkspace({ child: false });
  write(root, '.x/f', '1');
  git(join(root, '.x'), 'init', '-q');
  assert.equal(scope(root, 'before').code, 0);
  write(root, '.x/f', '2');
  const r = scope(root, 'after');
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes('out of scope: .x/f'), r.out);
}

// Scenario 1: a child folder that is a symlink to a repository outside the root is recorded.
{
  const root = makeWorkspace({ child: false });
  const ext = mkdtempSync(join(sandbox, 'ext-'));
  write(ext, 'f', '1');
  git(ext, 'init', '-q');
  symlinkSync(ext, join(root, 'link'));
  assert.equal(scope(root, 'before').code, 0);
  write(root, 'link/f', '2');
  const r = scope(root, 'after');
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes('out of scope: link/f'), r.out);
}

// Scenario 1: a child repository created after `before` counts.
{
  const root = makeWorkspace({ child: false });
  assert.equal(scope(root, 'before').code, 0);
  write(root, 'late/x.js', '1');
  git(join(root, 'late'), 'init', '-q');
  const r = scope(root, 'after');
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes('out of scope: late/x.js'), r.out);
}

// Scenario 2: a child whose .git git does not resolve as its own repository exits 2 in before and after.
{
  const root = makeWorkspace({ child: false });
  mkdirSync(join(root, 'bad/.git'), { recursive: true });
  write(root, 'bad/f', '1');
  const b = scope(root, 'before');
  assert.equal(b.code, 2, b.out);
  assert.ok(b.out.includes('not verified') && b.out.includes('bad'), b.out);
  assert.equal(scope(root, 'after').code, 2);
}
{
  const root = makeWorkspace();
  assert.equal(scope(root, 'before').code, 0);
  mkdirSync(join(root, 'bad/.git'), { recursive: true });
  write(root, 'bad/f', '1');
  const r = scope(root, 'after');
  assert.equal(r.code, 2, r.out);
  assert.ok(r.out.includes('not verified'), r.out);
}

// Scenario 3: a nested repository git lists as a folder exits 2 and is named, in the root or in a child.
{
  const root = makeWorkspace({ child: false });
  write(root, 'deep/inner/f', '1');
  git(join(root, 'deep/inner'), 'init', '-q');
  const r = scope(root, 'before');
  assert.equal(r.code, 2, r.out);
  assert.ok(r.out.includes('deep/inner'), r.out);
}
{
  const root = makeWorkspace();
  write(root, 'api/sub/f', '1');
  git(join(root, 'api/sub'), 'init', '-q');
  const r = scope(root, 'before');
  assert.equal(r.code, 2, r.out);
  assert.ok(r.out.includes('api/sub'), r.out);
}

// Scenario 4: an Areas line with a label exits 2 and says one path per line, without labels.
{
  const root = makeWorkspace({ areas: '- Web (raíz `x`): solo `x/a`.' });
  assert.equal(scope(root, 'before').code, 0);
  const r = scope(root, 'after');
  assert.equal(r.code, 2, r.out);
  assert.ok(r.out.includes('one plain path per line, without labels'), r.out);
}

// Scenario 5: a repository without children works as before.
{
  const root = makeWorkspace({ child: false, areas: '- `src/a.js`' });
  write(root, 'src/a.js', '1');
  write(root, 'other.txt', '1');
  assert.equal(scope(root, 'before').code, 0);
  write(root, 'src/a.js', '2');
  assert.equal(scope(root, 'after').code, 0);
  write(root, 'other.txt', '2');
  const r = scope(root, 'after');
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes('out of scope: other.txt'), r.out);
}

// A child whose listing git cannot produce is not verified, in `before` and in `after`.
{
  const root = makeWorkspace();
  write(root, 'api/.git/index', 'garbage');
  assert.equal(scope(root, 'before').code, 2);
  const later = makeWorkspace();
  assert.equal(scope(later, 'before').code, 0);
  write(later, 'api/.git/index', 'garbage');
  assert.equal(scope(later, 'after').code, 2);
}

// A child that stops being a repository is not verified, even when the root ignores it.
{
  const root = makeWorkspace({ ignoreChild: true });
  assert.equal(scope(root, 'before').code, 0);
  rmSync(join(root, 'api/.git'), { recursive: true, force: true });
  write(root, 'api/intruder.js', 'x');
  const r = scope(root, 'after');
  assert.equal(r.code, 2, r.out);
}

// A tracked nested repository (a gitlink, listed without a trailing slash) is not verified either.
{
  const root = makeWorkspace();
  const nested = join(root, 'api/vendor');
  write(nested, 'v.js', 'v');
  git(nested, 'init', '-q');
  git(nested, 'add', '-A');
  git(nested, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'v');
  git(join(root, 'api'), 'add', 'vendor');
  const r = scope(root, 'before');
  assert.equal(r.code, 2, r.out);
  assert.ok(r.out.includes('api/vendor'), r.out);
}

rmSync(sandbox, { recursive: true, force: true });
console.log('workspace scope checks passed (temporary fixtures only)');
