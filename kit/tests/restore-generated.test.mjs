import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B165.2: `flucastr-handoff restore <ID> '<command>'` puts back, outside Areas, only what the command reproduces; what the
// command changes otherwise goes back as it was, and the builder's changes that it does not reproduce stay. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scope = join(kit, 'bin/flucastr-scope');
const handoff = join(kit, 'bin/flucastr-handoff');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-restore-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const git = (repo, ...args) => assert.equal(run('git', args, repo).code, 0, `git ${args.join(' ')}`);
const write = (repo, path, text) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const read = (repo, path) => readFileSync(join(repo, path), 'utf8');
const newRepo = () => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a0\n');
  write(repo, 'gen/a.txt', 'A0\n');
  write(repo, 'gen/b.txt', 'B0\n');
  write(repo, 'notes.txt', 'N0\n');
  write(repo, 'other.txt', 'O0\n');
  // The command that regenerates gen/: it rewrites gen/a.txt and deletes gen/b.txt.
  write(repo, 'gen.sh', "printf 'A1\\n' > gen/a.txt\nrm -f gen/b.txt\n");
  // The same, and it also writes other.txt, a file outside Areas that the builder did not touch.
  write(repo, 'gen-other.sh', "printf 'A1\\n' > gen/a.txt\nrm -f gen/b.txt\nprintf 'run\\n' > other.txt\n");
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/B1.1.md', '# B1.1 fixture\n\n## Areas\n- `src/a.txt`\n');
  return repo;
};
const before = (repo) => {
  const r = run('bash', [scope, 'before', 'B1.1'], repo);
  assert.equal(r.code, 0, r.out);
};
const after = (repo) => run('bash', [scope, 'after', 'B1.1'], repo);
const restore = (repo, command) => run('bash', [handoff, 'restore', 'B1.1', command], repo);
const lineWith = (out, ...parts) => out.split('\n').some((l) => parts.every((p) => l.includes(p)));

try {
  // The builder changed src/a.txt (Areas) and ran gen.sh: the command reproduces gen/a.txt and deletes gen/b.txt again.
  {
    const repo = newRepo();
    before(repo);
    write(repo, 'src/a.txt', 'a1\n');
    run('sh', ['gen.sh'], repo);
    const first = after(repo);
    assert.equal(first.code, 1, first.out);
    assert.match(first.out, /out of scope: gen\/a\.txt/);
    assert.match(first.out, /out of scope: gen\/b\.txt/);
    assert.ok(first.out.includes("flucastr-handoff restore B1.1 '<command>'"), first.out);
    const r = restore(repo, 'sh gen.sh');
    assert.equal(r.code, 0, r.out);
    assert.equal(read(repo, 'gen/a.txt'), 'A0\n');
    assert.equal(read(repo, 'gen/b.txt'), 'B0\n');
    assert.equal(read(repo, 'src/a.txt'), 'a1\n');
    assert.ok(lineWith(r.out, 'gen/a.txt', 'sh gen.sh'), r.out);
    assert.ok(lineWith(r.out, 'gen/b.txt', 'sh gen.sh'), r.out);
    // Once restored, the handoff is not a failed one: left unaccepted, another subtask goes on with the warning.
    write(repo, 'docs/handoffs/B1.1.report.md', '# B1.1\n\n**Status:** completed\n');
    write(repo, 'docs/handoffs/B1.2.md', '# B1.2 fixture\n\n## Areas\n- `src/a.txt`\n');
    const next = run('bash', [scope, 'before', 'B1.2'], repo);
    assert.equal(next.code, 0, next.out);
    assert.match(next.out, /B1\.1 passed the scope check and is not accepted/);
  }
  // A secret-named file outside Areas, changed or new, is never rewritten or removed: it stays a violation.
  {
    const repo = newRepo();
    write(repo, 'keys/old.pem', 'fictitious-0\n');
    git(repo, 'add', 'keys/old.pem');
    git(repo, 'commit', '-q', '-m', 'fictitious key');
    before(repo);
    write(repo, 'keys/old.pem', 'fictitious-1\n');
    write(repo, 'keys/new.pem', 'fictitious-2\n');
    const r = restore(repo, 'sh gen.sh');
    assert.equal(r.code, 1, r.out);
    assert.equal(read(repo, 'keys/old.pem'), 'fictitious-1\n');
    assert.equal(read(repo, 'keys/new.pem'), 'fictitious-2\n');
  }
  // A hand edit and a new file that the command does not reproduce keep the builder's content; the command's own
  // writes to gen/ go back as they were, and restore exits like after.
  {
    const repo = newRepo();
    before(repo);
    write(repo, 'notes.txt', 'N1\n');
    write(repo, 'extra.txt', 'E1\n');
    const first = after(repo);
    assert.equal(first.code, 1, first.out);
    const r = restore(repo, 'sh gen.sh');
    assert.equal(r.code, first.code, r.out);
    assert.match(r.out, /out of scope: notes\.txt/);
    assert.match(r.out, /out of scope: extra\.txt/);
    assert.equal(read(repo, 'notes.txt'), 'N1\n');
    assert.equal(read(repo, 'extra.txt'), 'E1\n');
    assert.equal(read(repo, 'gen/a.txt'), 'A0\n');
    assert.equal(read(repo, 'gen/b.txt'), 'B0\n');
  }
  // The command also writes other.txt, which the builder did not change: it ends as it was before the run.
  {
    const repo = newRepo();
    before(repo);
    write(repo, 'src/a.txt', 'a1\n');
    run('sh', ['gen.sh'], repo);
    const r = restore(repo, 'sh gen-other.sh');
    assert.equal(r.code, 0, r.out);
    assert.equal(read(repo, 'other.txt'), 'O0\n');
    assert.equal(read(repo, 'gen/a.txt'), 'A0\n');
    assert.equal(read(repo, 'gen/b.txt'), 'B0\n');
    assert.equal(read(repo, 'src/a.txt'), 'a1\n');
  }
  // Nothing outside Areas changed: there is nothing to put back, and the command does not run.
  {
    const repo = newRepo();
    before(repo);
    const r = restore(repo, 'sh gen.sh');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /no change outside Areas to restore/);
    assert.equal(read(repo, 'gen/a.txt'), 'A0\n');
  }
  // The directive keeps the rule and adds its one exception.
  const d31 = readFileSync(join(kit, 'directives/delegating.md'), 'utf8').split('\n').find((l) => l.startsWith('- §D31 '));
  assert.ok(d31 && d31.includes("Never undo the builder's"), `§D31: ${d31}`);
  assert.ok(d31.includes("flucastr-handoff restore <ID> '<command>'") && d31.includes('say it in the report'), `§D31: ${d31}`);
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
console.log("restore-generated: restore puts back only what its command reproduces; the rest of the run stays as it was");
