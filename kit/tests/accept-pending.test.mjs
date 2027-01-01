import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// B165.1, B169.1: a subtask that `after` passed and that is not accepted makes `before` of another subtask of its task warn,
// not refuse; a retry of it, a blocked or failing report, or `clear` does not warn. Temporary repositories only.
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
  return r.out;
};
const report = (repo, id, body) => writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id}\n\n${body}\n`);
// B1.1 changed the product, reported completed and passed the scope check, and nobody accepted it.
const unaccepted = () => {
  const repo = newRepo();
  pass(repo, 'B1.1');
  writeFileSync(join(repo, 'src/a.txt'), 'B1.1\n');
  report(repo, 'B1.1', '**Status:** completed');
  const r = scope(repo, 'after', 'B1.1');
  assert.equal(r.code, 0, `B1.1 after: ${r.out}`);
  return repo;
};
const warning = /B1\.1 passed the scope check and is not accepted.*accept B1\.1/;

try {
  // Another subtask goes on, with the warning that says how to accept B1.1.
  assert.match(pass(unaccepted(), 'B1.2'), warning);
  // No warning: a retry of B1.1, a blocked report, a report with Result: fail, or `clear B1.1`.
  assert.doesNotMatch(pass(unaccepted(), 'B1.1b'), warning);
  for (const body of ['**Status:** blocked', '**Status:** completed\n\n- Result: fail']) {
    const repo = unaccepted();
    report(repo, 'B1.1', body);
    assert.doesNotMatch(pass(repo, 'B1.2'), warning);
  }
  {
    const repo = unaccepted();
    const c = scope(repo, 'clear', 'B1.1');
    assert.equal(c.code, 0, c.out);
    assert.doesNotMatch(pass(repo, 'B1.2'), warning);
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
console.log('accept-pending: a passed, unaccepted subtask is warned about, not blocked');
