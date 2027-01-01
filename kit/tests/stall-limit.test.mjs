import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// B168.1: after 3 handoffs of a task with no accepted product change, `flucastr-scope before` refuses the next one, whatever
// subtask it takes. An accepted product change starts the count again; accepted tests do not. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-scope');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-stall-'));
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
// A handoff whose builder changed `file` and was accepted.
const accept = (repo, id, file) => {
  pass(repo, id);
  writeFileSync(join(repo, file), `${id}\n`);
  writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id}\n\n**Status:** completed\n`);
  const r = scope(repo, 'validated', id);
  assert.equal(r.code, 0, `${id}: ${r.out}`);
};
const refused = (repo, id) => {
  const r = prepare(repo, id);
  assert.equal(r.code, 2, `${id} must be refused: ${r.out}`);
  for (const phrase of ['task B1', 'no accepted product change', 'Do not split into more subtasks', 'what works', 'extend B1']) {
    assert.ok(r.out.includes(phrase), `missing "${phrase}": ${r.out}`);
  }
  assert.equal(existsSync(join(repo, '.git/flucastr-scope', id)), false, 'a refused before must not record');
};

try {
  // Three different subtasks, none accepted: the fourth is refused; another task is not held back.
  {
    const repo = newRepo();
    for (const id of ['B1.1', 'B1.2', 'B1.3']) pass(repo, id);
    refused(repo, 'B1.4');
    pass(repo, 'B2.1');
  }
  // Accepted tests are not something the person can try: they do not start the count again.
  {
    const repo = newRepo();
    for (const id of ['B1.1', 'B1.2', 'B1.3']) accept(repo, id, 'test/a.txt');
    refused(repo, 'B1.4');
  }
  // An accepted product change does.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    pass(repo, 'B1.2');
    accept(repo, 'B1.3', 'src/a.txt');
    for (const id of ['B1.4', 'B1.5', 'B1.6']) pass(repo, id);
    refused(repo, 'B1.7');
  }
  // A handoff accepted before this rule (a line ending in a bare ok) starts the count again.
  {
    const repo = newRepo();
    mkdirSync(join(repo, '.git/flucastr-handoffs'), { recursive: true });
    writeFileSync(join(repo, '.git/flucastr-handoffs/B1'), 'B1.1 x\nB1.2 x\nB1.3 x ok\n');
    pass(repo, 'B1.4');
  }
  // B165.4: a comparison that only leaves notes, accepted after two failed tries, is a delivery: the next subtask goes on.
  const notes = (repo, id) => {
    const file = `docs/handoffs/evidence/${id}/shot.txt`;
    writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id}\n\n## Areas\n- \`docs/handoffs/evidence/${id}/\`\n`);
    let r = scope(repo, 'before', id);
    assert.equal(r.code, 0, `${id}: ${r.out}`);
    mkdirSync(join(repo, 'docs/handoffs/evidence', id), { recursive: true });
    writeFileSync(join(repo, file), 'shot\n');
    writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id}\n\n**Status:** completed\n`);
    r = scope(repo, 'validated', id);
    assert.equal(r.code, 0, `${id}: ${r.out}`);
  };
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    pass(repo, 'B1.1b');
    notes(repo, 'B1.1c');
    // Its three handoffs count no more: the product subtask gets its own three.
    for (const id of ['B1.3', 'B1.3b', 'B1.3c']) pass(repo, id);
    refused(repo, 'B1.4');
  }
  // Accepted notes do not start the count of other subtasks again.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    pass(repo, 'B1.2');
    notes(repo, 'B1.3');
    pass(repo, 'B1.4');
    refused(repo, 'B1.5');
  }
  // A handoff edited after it was accepted no longer says what was delivered: it counts.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    pass(repo, 'B1.1b');
    notes(repo, 'B1.1c');
    writeFileSync(join(repo, 'docs/handoffs/B1.1c.md'), '# B1.1c\n\n## Areas\n- `docs/x/`\n');
    refused(repo, 'B1.2');
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
console.log('stall-limit: a task without accepted product changes is stopped at the fourth handoff');
