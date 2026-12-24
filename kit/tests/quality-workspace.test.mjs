import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-quality');
const scopeScript = join(kit, 'bin/flucastr-scope');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-quality-workspace-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
};
const write = (dir, path, content) => {
  const full = join(dir, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};
const commit = (dir) => {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'fixture');
};
const init = (dir) => {
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  git(dir, 'config', 'user.email', 'fixture@example.invalid');
  git(dir, 'config', 'user.name', 'fixture');
};
const scope = (repo, mode, id = 'T1') => {
  const r = spawnSync('bash', [scopeScript, mode, id], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `flucastr-scope ${mode} failed: ${r.stdout}${r.stderr}`);
};
const quality = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

// Five non-trivial lines; a copy of them in two files is a duplicate block.
const BLOCK = [
  'const total = sum(values, { round: true });',
  'if (total > limit) { throw new RangeError("over"); }',
  'return format(total, currency);',
  'log.info("total computed", { total, currency });',
  'cache.set(key, total, ttlSeconds);',
];
const text = (lines) => `${lines.join('\n')}\n`;

// A root repository with one committed file, and a child repository `api/` with one committed file.
// With `ignored`, the root ignores `api/`, so only the child's own git lists its files.
const makeWorkspace = ({ ignored = false } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'ws-'));
  init(repo);
  write(repo, 'root.txt', 'root file with enough text\nsecond root line here\n');
  if (ignored) write(repo, '.gitignore', 'api/\n');
  commit(repo);
  const api = join(repo, 'api');
  init(api);
  write(api, 'base.txt', 'base line of the api child\n');
  commit(api);
  return { repo, api };
};

try {
  // Scenario 1: two new files in the child repeat a five-line block; reported with api/ paths. Both layouts.
  for (const ignored of [false, true]) {
    const { repo, api } = makeWorkspace({ ignored });
    scope(repo, 'before');
    write(api, 'one.txt', text(BLOCK));
    write(api, 'two.txt', text(BLOCK));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, `ignored=${ignored}: ${r.out}${r.err}`);
    assert.match(r.out, /api\/one\.txt:\d+ = api\/two\.txt:\d+ \(5 lines\)/, `ignored=${ignored}: ${r.out}`);
  }

  // Scenario 2: only the lines added to a versioned child file count. The block already in it is not reported.
  {
    const { repo, api } = makeWorkspace();
    write(api, 'a.txt', text(BLOCK));
    write(api, 'b.txt', text(BLOCK));
    commit(api);
    scope(repo, 'before');
    write(api, 'a.txt', `${text(BLOCK)}new unique line appended to the child\n`);
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.out + r.err);
    assert.equal(r.out.trim(), 'quality duplicates: none', r.out);
  }

  // Scenario 3: a new file in the root repeats a block of a versioned file in api/; reported.
  {
    const { repo, api } = makeWorkspace();
    write(api, 'a.txt', text(BLOCK));
    commit(api);
    scope(repo, 'before');
    write(repo, 'root2.txt', text(BLOCK));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.out + r.err);
    assert.match(r.out, /root2\.txt:\d+ = api\/a\.txt:\d+ \(5 lines\)/, r.out);
  }

  // Scenario 4: mutate copies api/, the baseline passes, the mutant of an added child line is reported as
  // survived, and no real file changes.
  {
    const { repo, api } = makeWorkspace();
    write(repo, 'AGENTS.md', 'Tests: node -e "if (require(\'./api/calc.js\')(2, 3) !== 5) process.exit(1)"\n');
    write(api, 'calc.js', 'function add(a, b) {\n  return a + b;\n}\nmodule.exports = add;\n');
    commit(repo);
    commit(api);
    scope(repo, 'before');
    const added = 'const limit = 10;\n';
    write(api, 'calc.js', `function add(a, b) {\n  return a + b;\n}\nmodule.exports = add;\n${added}`);
    const before = readFileSync(join(api, 'calc.js'), 'utf8');
    const r = quality(repo, 'mutate', 'T1');
    assert.equal(r.code, 0, r.out + r.err);
    assert.ok(!r.out.includes('baseline'), r.out);
    assert.match(r.out, /quality mutate: 1 mutant\(s\): 0 killed, 1 survived/, r.out);
    assert.match(r.out, /survived api\/calc\.js:5: const limit = 10; -> const limit = 11;/, r.out);
    assert.equal(readFileSync(join(api, 'calc.js'), 'utf8'), before, 'the real child file changed');
  }

  // Scenario 5: a recorded child that is no longer a repository exits 2.
  {
    const { repo, api } = makeWorkspace();
    scope(repo, 'before');
    rmSync(join(api, '.git'), { recursive: true, force: true });
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('child repository api is not verified'), r.err);
  }

  // Scenario 6: a child whose git cannot list its files (a broken .git file) exits 2.
  {
    const { repo, api } = makeWorkspace();
    scope(repo, 'before');
    rmSync(join(api, '.git'), { recursive: true, force: true });
    write(api, '.git', 'gitdir: /nonexistent/flucastr-test\n');
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('child repository api is not verified'), r.err);
  }

  // Scenario 7: a repository without children behaves as before.
  {
    const repo = mkdtempSync(join(sandbox, 'plain-'));
    init(repo);
    write(repo, 'a.txt', 'first line of a file\nsecond line of a file\n');
    commit(repo);
    scope(repo, 'before');
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.out + r.err);
    assert.equal(r.out.trim(), 'quality duplicates: none', r.out);
  }

  // A child repository created after `before` is read too.
  {
    const repo = mkdtempSync(join(sandbox, 'late-'));
    init(repo);
    write(repo, 'root.txt', 'root file with enough text\n');
    commit(repo);
    scope(repo, 'before');
    const late = join(repo, 'web');
    init(late);
    write(late, 'one.txt', text(BLOCK));
    write(late, 'two.txt', text(BLOCK));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.out + r.err);
    assert.match(r.out, /web\/one\.txt:\d+ = web\/two\.txt:\d+ \(5 lines\)/, r.out);
  }

  process.stdout.write('quality-workspace: ok\n');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
