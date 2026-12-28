import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B120.3: `flucastr-scope before` refuses a 4th handoff of one subtask (retries included) and says to split. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-subtask-limit-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const run = (args, cwd) => {
  const r = spawnSync('bash', [scriptPath, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const before = (repo, id) => run(['before', id], repo);
const newRepo = (name) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'fixture');
  return repo;
};
const handoffPath = (repo, id) => join(repo, 'docs/handoffs', `${id}.md`);
const handoff = (repo, id, extra = '') => {
  mkdirSync(dirname(handoffPath(repo, id)), { recursive: true });
  writeFileSync(handoffPath(repo, id), `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n${extra}`);
};
const recordExists = (repo, id) => existsSync(join(repo, '.git/flucastr-scope', id));
const ledgerLines = (repo, task) => readFileSync(join(repo, '.git/flucastr-handoffs', task), 'utf8').trim().split('\n');
const assertSubtaskRefusal = (r, key) => {
  assert.equal(r.code, 2, r.out);
  for (const phrase of [key, 'BACKLOG.md', 'split', 'new subtasks', 'each with its check', 'task sheet', 'do not ask']) {
    assert.ok(r.out.includes(phrase), `missing "${phrase}": ${r.out}`);
  }
};

try {
  // Given 3 handoffs of B1.2 (B1.2, B1.2a, B1.2b), When before B1.2c, Then exit 2 naming B1.2, BACKLOG.md and the split; nothing recorded.
  {
    const repo = newRepo('three');
    for (const id of ['B1.2', 'B1.2a', 'B1.2b']) handoff(repo, id);
    handoff(repo, 'B1.2c');
    assertSubtaskRefusal(before(repo, 'B1.2c'), 'B1.2');
    assert.equal(recordExists(repo, 'B1.2c'), false, 'a refused before must not record');
    assert.equal(existsSync(join(repo, '.git/flucastr-handoffs/B1')), false, 'a refused before must not touch the ledger');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given the same handoffs recorded in the ledger, When the .md files are deleted and a planner's approach file exists, Then still refused.
  {
    const repo = newRepo('ledger');
    for (const id of ['B1.2', 'B1.2a', 'B1.2b']) {
      handoff(repo, id);
      assert.equal(before(repo, id).code, 0, `recording ${id} must pass`);
    }
    assert.equal(ledgerLines(repo, 'B1').length, 3);
    for (const id of ['B1.2', 'B1.2a', 'B1.2b']) rmSync(handoffPath(repo, id));
    writeFileSync(join(repo, 'docs/handoffs/B1.2.approach.md'), '# B1.2 approach\n\nSet by the planner: 2026-12-26\n');
    handoff(repo, 'B1.2c');
    assertSubtaskRefusal(before(repo, 'B1.2c'), 'B1.2');
    assert.equal(recordExists(repo, 'B1.2c'), false);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given 3 such files and no ledger, Then the 4th is refused, whatever approach file says.
  {
    const repo = newRepo('files-only');
    for (const id of ['B1.2', 'B1.2a', 'B1.2b']) handoff(repo, id);
    writeFileSync(join(repo, 'docs/handoffs/B1.2.approach.md'), 'Approved by the person: 2026-12-26\n');
    handoff(repo, 'B1.2c');
    assertSubtaskRefusal(before(repo, 'B1.2c'), 'B1.2');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given a recorded ID with an unchanged .md, When clear then before, Then exit 0; with its .md changed and 3 counted, refused.
  {
    const repo = newRepo('recorded');
    for (const id of ['B1.2', 'B1.2a', 'B1.2b']) {
      handoff(repo, id);
      assert.equal(before(repo, id).code, 0, `recording ${id} must pass`);
    }
    assert.equal(run(['clear', 'B1.2b'], repo).code, 0);
    assert.equal(before(repo, 'B1.2b').code, 0, 'a recorded ID with its unchanged .md passes');
    assert.equal(ledgerLines(repo, 'B1').length, 3, 'the ledger must not duplicate a line');
    handoff(repo, 'B1.2b', 'changed after the record\n');
    assert.equal(run(['clear', 'B1.2b'], repo).code, 0);
    assertSubtaskRefusal(before(repo, 'B1.2b'), 'B1.2');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.2 at 3, When before B1.3 or B1.20, Then exit 0: only the same subtask counts.
  {
    const repo = newRepo('others');
    for (const id of ['B1.2', 'B1.2a', 'B1.2b']) handoff(repo, id);
    handoff(repo, 'B1.3');
    handoff(repo, 'B1.20');
    assert.equal(before(repo, 'B1.3').code, 0, 'B1.3 is another subtask');
    assert.equal(before(repo, 'B1.20').code, 0, 'B1.20 is another subtask');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given the task cap (8) also reached, Then the cap message is the one shown.
  {
    const repo = newRepo('cap-first');
    for (const id of ['B1.2', 'B1.2a', 'B1.2b', 'B1.3', 'B1.4', 'B1.5', 'B1.6', 'B1.7']) handoff(repo, id);
    handoff(repo, 'B1.2c');
    const r = before(repo, 'B1.2c');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('reached its handoff cap'), r.out);
    assert.ok(!r.out.includes('subtask B1.2 already'), r.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given the kit, Then the brake and its template are gone, and agents/planner.md no longer names the template.
  const script = readFileSync(scriptPath, 'utf8');
  assert.ok(!script.includes('stop_if_no_strategy'), 'flucastr-scope still has stop_if_no_strategy');
  assert.equal(existsSync(join(kit, 'templates/approach.md')), false, 'templates/approach.md must be gone');
  const agent = readFileSync(join(kit, 'agents/planner.md'), 'utf8');
  assert.ok(!agent.includes('approach.md'), 'agents/planner.md still names the approach template');

  // Given delegating.md, Then the subtask bullet precedes the 8-handoff bullet.
  const delegating = readFileSync(join(kit, 'directives/delegating.md'), 'utf8');
  const subtaskBullet = '- A subtask takes at most 3 handoffs, retries included; prepare refuses the next. Then split what is missing into new subtasks, each with its check, note why in the task sheet and report it; within the approved scope do not ask.';
  const taskBullet = '- A task takes at most 8 handoffs, subtasks and retries included;';
  assert.ok(delegating.includes(subtaskBullet), 'delegating.md lacks the subtask bullet');
  assert.ok(delegating.indexOf(subtaskBullet) < delegating.indexOf(taskBullet), 'the subtask bullet must precede the 8-handoff bullet');
  assert.ok(statSync(join(kit, 'directives/delegating.md')).size <= 4000, 'delegating.md exceeds 4000 bytes');

  // Given planner.md, Then the exemption reads as specified and the file stays under 6000 bytes.
  const planner = readFileSync(join(kit, 'directives/planner.md'), 'utf8');
  assert.ok(planner.includes('Requested or in-scope subtasks are exempt; report them.'), 'planner.md lacks the exemption text');
  assert.ok(!planner.includes("Only requested subtasks exempt; don't infer approval."), 'planner.md keeps the old exemption text');
  assert.ok(statSync(join(kit, 'directives/planner.md')).size < 6000, 'planner.md must stay under 6000 bytes');

  console.log('subtask limit passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
