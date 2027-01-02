import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// B169.1: the only brake on retries. A subtask with two handoffs that were not accepted (since its last accepted one) gets no
// third: the leader stops, explains and proposes a split. Nothing counts per task, and no terminal command is involved.
// Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-scope');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-brake-'));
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
const refused = (repo, id, key, tried) => {
  const r = prepare(repo, id);
  assert.equal(r.code, 2, `${id} must be refused: ${r.out}`);
  for (const phrase of [`subtask ${key} failed twice (${tried})`, 'The third try is yours', 'split it once', 'in plain words', 'wait for their yes or no', 'Never ask them to run a command']) {
    assert.ok(r.out.includes(phrase), `missing "${phrase}": ${r.out}`);
  }
  assert.equal(existsSync(join(repo, '.git/flucastr-scope', id)), false, 'a refused before must not record');
};

try {
  // Two failures of a subtask: no third. Another subtask of the task and another task go on.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    pass(repo, 'B1.1b');
    refused(repo, 'B1.1c', 'B1.1', 'B1.1, B1.1b');
    pass(repo, 'B1.2');
    pass(repo, 'B2.1');
  }
  // The B65 sequence: comparisons accepted after failures, then a close that fails again. The next subtask was refused by the
  // count per task (B65.8); now only the failed one is held.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    accept(repo, 'B1.1b', 'test/a.txt');
    pass(repo, 'B1.7');
    pass(repo, 'B1.7b');
    refused(repo, 'B1.7c', 'B1.7', 'B1.7, B1.7b');
    pass(repo, 'B1.8');
    pass(repo, 'B1.9');
  }
  // An accepted handoff, with or without product changes, starts the count of its subtask again.
  for (const file of ['src/a.txt', 'test/a.txt']) {
    const repo = newRepo();
    pass(repo, 'B1.1');
    accept(repo, 'B1.1b', file);
    pass(repo, 'B1.1c');
    pass(repo, 'B1.1d');
    refused(repo, 'B1.1e', 'B1.1', 'B1.1c, B1.1d');
  }
  // Preparing the same ID again after editing its handoff is one try, not two.
  {
    const repo = newRepo();
    pass(repo, 'B1.1');
    assert.equal(scope(repo, 'clear', 'B1.1').code, 0);
    writeFileSync(join(repo, 'docs/handoffs/B1.1.md'), '# B1.1 fixed\n\n## Areas\n- `src/a.txt`\n');
    assert.equal(scope(repo, 'before', 'B1.1').code, 0);
    pass(repo, 'B1.1b');
  }
  // Nothing counts per task: twenty subtasks without acceptance go on, and an old limit file is ignored.
  {
    const repo = newRepo();
    mkdirSync(join(repo, '.git/flucastr-cap'), { recursive: true });
    writeFileSync(join(repo, '.git/flucastr-cap/B1'), '1\n');
    for (let i = 1; i <= 20; i += 1) {
      const r = prepare(repo, `B1.${i}`);
      assert.equal(r.code, 0, `B1.${i}: ${r.out}`);
      assert.ok(!/handoff cap|change approach/.test(r.out), r.out);
    }
  }
  // The modes that served the cap are gone.
  {
    const repo = newRepo();
    for (const mode of ['extend', 'capped']) {
      const r = scope(repo, mode, 'B1');
      assert.equal(r.code, 2, `${mode}: ${r.out}`);
      assert.match(r.out, /usage:/, mode);
    }
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
console.log('failure-brake: a subtask stops after two failures, and nothing else counts handoffs');
