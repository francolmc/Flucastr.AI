import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// B131.3: `flucastr-handoff accept` lists the subtasks added to BACKLOG.md after the task's first handoff, and never refuses for them.
// Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scopePath = join(kit, 'bin/flucastr-scope');
const handoffPath = join(kit, 'bin/flucastr-handoff');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-subtask-added-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const run = (script, args, cwd) => {
  const r = spawnSync('bash', [script, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const scope = (repo, ...args) => run(scopePath, args, repo);
// B146.1: accept needs flucastr-quality mutate's mark on the current changes; no test command here, so mutate says "not run".
const accept = (repo, id) => {
  const m = spawnSync('node', [join(kit, 'bin/flucastr-quality'), 'mutate', id], { cwd: repo, env, encoding: 'utf8' });
  assert.ok(existsSync(join(repo, '.git/flucastr-quality', id)), `mutate must write its review mark: ${m.stdout}${m.stderr}`);
  return run(handoffPath, ['accept', id], repo);
};

const newRepo = (name) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  return repo;
};
const commit = (repo) => {
  assert.equal(spawnSync('git', ['add', '-A'], { cwd: repo, env }).status, 0);
  assert.equal(spawnSync('git', ['commit', '-q', '-m', 'fixture'], { cwd: repo, env }).status, 0);
};
const writeBacklog = (repo, t1Subtasks, t2Subtasks = '') => {
  writeFileSync(join(repo, 'BACKLOG.md'), [
    '# Backlog', '', '## Must',
    '- [ ] T1 first task',
    '  - [ ] T1.1 first subtask',
    '  - [ ] T1.2 second subtask',
    ...t1Subtasks,
    '- [ ] T2 other task',
    '  - [ ] T2.1 other subtask',
    ...t2Subtasks,
    '',
  ].join('\n'));
};
const writeHandoff = (repo, id) => {
  writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n`);
  writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id} report\n\nStatus: completed\n`);
};
const addedLines = (out) => out.split('\n').filter((line) => /subtasks of .* added since/.test(line));
const scenario = (name, fn) => {
  try {
    fn();
    console.log(`ok - ${name}`);
    return true;
  } catch (error) {
    console.log(`not ok - ${name}\n${String(error.message).split('\n').slice(0, 12).join('\n')}`);
    return false;
  }
};

const results = [];

// Given T1.1 accepted and then T1.3 and T1.4 added, When T1.2 and a later handoff are accepted, Then exit 0 and each
// output names T1.3 and T1.4 as added, not T1.1 or T1.2. The backlog is only edited between an accept and the next prepare.
results.push(scenario('later accepts list T1.3 and T1.4 as added, not T1.1 or T1.2', () => {
  const repo = newRepo('added');
  writeBacklog(repo, []);
  writeHandoff(repo, 'T1.1');
  commit(repo);
  assert.equal(scope(repo, 'before', 'T1.1').code, 0);
  const first = accept(repo, 'T1.1');
  assert.equal(first.code, 0, first.out);
  assert.deepEqual(addedLines(first.out), [], first.out);
  writeBacklog(repo, ['  - [ ] T1.3 third subtask', '  - [ ] T1.4 fourth subtask']);
  for (const id of ['T1.2', 'T1.3']) {
    writeHandoff(repo, id);
    const before = scope(repo, 'before', id);
    assert.equal(before.code, 0, before.out);
    const r = accept(repo, id);
    assert.equal(r.code, 0, r.out);
    const lines = addedLines(r.out);
    assert.equal(lines.length, 1, r.out);
    assert.ok(lines[0].includes('T1.3') && lines[0].includes('T1.4'), lines[0]);
    assert.ok(!lines[0].includes('T1.1') && !lines[0].includes('T1.2'), lines[0]);
  }
  rmSync(repo, { recursive: true, force: true });
}));

// Given nothing added (ticking a box or reordering only), Then no added line.
results.push(scenario('no added line when only boxes are ticked or lines reordered', () => {
  const repo = newRepo('ticked');
  writeBacklog(repo, []);
  writeHandoff(repo, 'T1.1');
  commit(repo);
  assert.equal(scope(repo, 'before', 'T1.1').code, 0);
  writeFileSync(join(repo, 'BACKLOG.md'), [
    '# Backlog', '', '## Must',
    '- [ ] T1 first task',
    '  - [ ] T1.2 second subtask',
    '  - [x] T1.1 first subtask',
    '- [ ] T2 other task',
    '  - [ ] T2.1 other subtask',
    '',
  ].join('\n'));
  const r = scope(repo, 'validated', 'T1.1');
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(addedLines(r.out), [], r.out);
  rmSync(repo, { recursive: true, force: true });
}));

// Given subtasks added to another task T2, Then they are not listed for T1.
results.push(scenario('subtasks added to T2 are not listed for T1', () => {
  const repo = newRepo('other-task');
  writeBacklog(repo, []);
  writeHandoff(repo, 'T1.1');
  commit(repo);
  assert.equal(scope(repo, 'before', 'T1.1').code, 0);
  writeBacklog(repo, [], ['  - [ ] T2.2 added to T2']);
  const r = scope(repo, 'validated', 'T1.1');
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(addedLines(r.out), [], r.out);
  assert.ok(!r.out.includes('T2.2'), r.out);
  rmSync(repo, { recursive: true, force: true });
}));

// Given a single subtask added, Then it is listed; without the record of the first handoff, nothing is listed.
results.push(scenario('a single added subtask is listed; nothing is listed without the record', () => {
  const repo = newRepo('single');
  writeBacklog(repo, []);
  writeHandoff(repo, 'T1.1');
  commit(repo);
  assert.equal(scope(repo, 'before', 'T1.1').code, 0);
  writeBacklog(repo, ['  - [ ] T1.3 third subtask']);
  const one = scope(repo, 'validated', 'T1.1');
  assert.equal(one.code, 0, one.out);
  assert.equal(addedLines(one.out).length, 1, one.out);
  assert.ok(addedLines(one.out)[0].includes('T1.3'), one.out);
  rmSync(join(repo, '.git/flucastr-subtasks/T1'));
  const none = scope(repo, 'validated', 'T1.1');
  assert.equal(none.code, 0, none.out);
  assert.deepEqual(addedLines(none.out), [], none.out);
  rmSync(repo, { recursive: true, force: true });
}));

rmSync(sandbox, { recursive: true, force: true });

if (results.every(Boolean)) {
  console.log('subtask added passed (temporary repositories only)');
} else {
  console.log(`subtask added: ${results.filter((ok) => !ok).length} of ${results.length} scenario(s) failed`);
  process.exitCode = 1;
}
