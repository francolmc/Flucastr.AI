import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// B165.1: a subtask that `after` passed and that is not accepted blocks `before` of another subtask of its task; a retry of it,
// a blocked or failing report, or `clear` does not. `validated` checks product changes against the task's first record and
// accepts the task's handoffs. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-scope');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-accept-pending-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const sh = (cmd, args, cwd) => spawnSync(cmd, args, { cwd, env, encoding: 'utf8' });
const scope = (repo, ...args) => {
  const r = sh('bash', [script, ...args], repo);
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const newRepo = () => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  const git = (...args) => assert.equal(sh('git', args, repo).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  mkdirSync(join(repo, 'test'));
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  writeFileSync(join(repo, 'test/a.txt'), 'a\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'fixture');
  return repo;
};
const handoff = (repo, id) => writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id}\n\n## Areas\n- \`src/a.txt\`\n- \`test/a.txt\`\n`);
const prepare = (repo, id) => {
  handoff(repo, id);
  return scope(repo, 'before', id);
};
const pass = (repo, id) => {
  const r = prepare(repo, id);
  assert.equal(r.code, 0, `${id}: ${r.out}`);
};
const change = (repo, file, text) => writeFileSync(join(repo, file), text);
const report = (repo, id, body) => writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id}\n\n${body}\n`);
const completed = (repo, id) => report(repo, id, '**Status:** completed');
const after = (repo, id) => {
  const r = scope(repo, 'after', id);
  assert.equal(r.code, 0, `${id} after: ${r.out}`);
};
const ledger = (repo, task) => readFileSync(join(repo, '.git/flucastr-handoffs', task), 'utf8');

try {
  // A passed, unaccepted product change of B1.1 refuses another subtask; nothing is recorded for B1.2.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    change(repo, 'src/a.txt', 'B1.1\n');
    completed(repo, 'B1.1');
    after(repo, 'B1.1');
    const r = prepare(repo, 'B1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('accept B1.1'), r.out);
    assert.equal(existsSync(join(repo, '.git/flucastr-scope/B1.2')), false, 'a refused before must not record');
    assert.equal(ledger(repo, 'B1').includes('B1.2'), false, 'a refused before must not join the ledger');
  }
  // Not refused for this: a retry of B1.1, a blocked report, a report with Result: fail, or `clear B1.1`.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    change(repo, 'src/a.txt', 'B1.1\n');
    completed(repo, 'B1.1');
    after(repo, 'B1.1');
    pass(repo, 'B1.1b');
  }
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    change(repo, 'src/a.txt', 'B1.1\n');
    completed(repo, 'B1.1');
    after(repo, 'B1.1');
    report(repo, 'B1.1', '**Status:** blocked');
    pass(repo, 'B1.2');
  }
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    change(repo, 'src/a.txt', 'B1.1\n');
    completed(repo, 'B1.1');
    after(repo, 'B1.1');
    report(repo, 'B1.1', '**Status:** completed\n\n- Result: fail');
    pass(repo, 'B1.2');
  }
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    change(repo, 'src/a.txt', 'B1.1\n');
    completed(repo, 'B1.1');
    after(repo, 'B1.1');
    const c = scope(repo, 'clear', 'B1.1');
    assert.equal(c.code, 0, c.out);
    pass(repo, 'B1.2');
  }
  // B1.1 changed src/ and was not accepted; B1.1b and B1.1c changed only test/. Refused, naming the last one; after
  // `validated B1.1c` (product checked against B1.1's record) the line ends in ` ok`, and B1.2 goes on.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    change(repo, 'src/a.txt', 'B1.1\n');
    completed(repo, 'B1.1');
    after(repo, 'B1.1');
    pass(repo, 'B1.1b');
    change(repo, 'test/a.txt', 'B1.1b\n');
    completed(repo, 'B1.1b');
    after(repo, 'B1.1b');
    pass(repo, 'B1.1c');
    change(repo, 'test/a.txt', 'B1.1c\n');
    completed(repo, 'B1.1c');
    after(repo, 'B1.1c');
    const r = prepare(repo, 'B1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('accept B1.1c'), r.out);
    const v = scope(repo, 'validated', 'B1.1c');
    assert.equal(v.code, 0, v.out);
    const line = ledger(repo, 'B1').split('\n').find((l) => l.startsWith('B1.1c '));
    assert.ok(line && line.endsWith(' ok') && !line.endsWith('noproduct ok'), `B1.1c ledger line: ${line}`);
    pass(repo, 'B1.2');
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
console.log('accept-pending: a passed, unaccepted subtask blocks another subtask of its task until it is accepted');
