// B173.1: a report with Status handover (work left for a fresh builder) is not a failed attempt. Temporary repositories,
// the real flucastr-scope and flucastr-usage, a temporary HOME and audit folder; no model and no credentials.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const scope = join(kit, 'bin/flucastr-scope');
const usage = join(kit, 'bin/flucastr-usage');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-handover-'));
const home = join(sandbox, 'home');
const auditDir = join(sandbox, 'audit');
mkdirSync(home);
mkdirSync(auditDir);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', FLUCASTR_AUDIT_DIR: auditDir };
const RETRY_LINE = 'retry after a verified failure';
const HANDOVER = '**Status:** handover\n\n## Done\n- first part\n\n## Pending\n- second part';
const FAIL_HANDOVER = '**Status:** handover\n\n- Scenario: x\n  - Result: fail — the check did not hold';
const CHECK_TRUE = '\n## Check\n- `true`\n';

const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const before = (repo, id) => run('bash', [scope, 'before', id], repo);
const after = (repo, id) => run('bash', [scope, 'after', id], repo);
const validated = (repo, id) => run('bash', [scope, 'validated', id], repo);
const newRepo = (name, agents = '') => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  if (agents) writeFileSync(join(repo, 'AGENTS.md'), agents);
  git('add', '-A');
  git('commit', '-q', '-m', 'fixture');
  return repo;
};
const handoff = (repo, id, check = '') => {
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n${check}`);
};
const report = (repo, id, body) => {
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id} Report\n\n${body}\n`);
};
// The audit file of a repository: sha256 of its real path, as flucastr-audit names it.
const auditFileOf = (repo) => join(auditDir, `${createHash('sha256').update(realpathSync(repo)).digest('hex')}.jsonl`);
const auditLines = (repo) => (existsSync(auditFileOf(repo))
  ? readFileSync(auditFileOf(repo), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line))
  : []);
const frozenBaseline = (repo, id) => {
  const file = join(repo, '.git/flucastr-check', id);
  const m = existsSync(file) ? /^baseline\t(\d+)$/m.exec(readFileSync(file, 'utf8')) : null;
  return m ? m[1] : null;
};

try {
  // Given B1.1 whose report is a handover with no Result: fail, When after runs, Then exit 0, not a failed attempt, logged as handover.
  // Then validated refuses it; B1.1a and B1.1b are not refused by the brake and print no retry line; the second handover advises a split.
  {
    const repo = newRepo('handover');
    handoff(repo, 'B1.1');
    assert.equal(before(repo, 'B1.1').code, 0);
    writeFileSync(join(repo, 'src/a.txt'), 'partial\n');
    report(repo, 'B1.1', HANDOVER);
    const a = after(repo, 'B1.1');
    assert.equal(a.code, 0, a.out);
    assert.match(a.out, /B1\.1 handed over: not a failed attempt; the next handoff of this subtask needs a new letter/);
    assert.ok(!a.out.includes('split'), 'the first handover does not advise a split');
    assert.ok(auditLines(repo).some((r) => r.id === 'B1.1' && r.event === 'handover'), 'the audit log has a handover line');
    assert.equal(existsSync(join(repo, '.git/flucastr-failed/B1.1')), false, 'a handover marks no failure');
    const v = validated(repo, 'B1.1');
    assert.equal(v.code, 2, v.out);
    assert.match(v.out, /does not say completed/);

    handoff(repo, 'B1.1a');
    const ba = before(repo, 'B1.1a');
    assert.equal(ba.code, 0, ba.out);
    assert.ok(!ba.out.includes(RETRY_LINE), ba.out);
    report(repo, 'B1.1a', HANDOVER);
    const aa = after(repo, 'B1.1a');
    assert.equal(aa.code, 0, aa.out);
    assert.match(aa.out, /2 handovers of B1\.1 without an accepted one: split it into smaller subtasks/);

    handoff(repo, 'B1.1b');
    const bb = before(repo, 'B1.1b');
    assert.equal(bb.code, 0, 'two handovers are not two failures');
    assert.ok(!bb.out.includes(RETRY_LINE), bb.out);
    assert.ok(!bb.out.includes('failed twice'), bb.out);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.1 whose handover has a Result: fail, When after runs, Then exit 2 like completed, logged as a rejection that counts;
  // two such failures make the brake refuse the third try.
  {
    const repo = newRepo('fail-handover');
    handoff(repo, 'B1.1');
    assert.equal(before(repo, 'B1.1').code, 0);
    report(repo, 'B1.1', FAIL_HANDOVER);
    const a = after(repo, 'B1.1');
    assert.equal(a.code, 2, a.out);
    assert.match(a.out, /says handover but has 1 scenario\(s\) with Result: fail; its Status must be blocked/);
    assert.ok(auditLines(repo).some((r) => r.id === 'B1.1' && r.event === 'reject' && r.cause === 'report-fail'));
    assert.ok(!auditLines(repo).some((r) => r.id === 'B1.1' && r.event === 'handover'));

    handoff(repo, 'B1.1a');
    const b = before(repo, 'B1.1a');
    assert.equal(b.code, 0, b.out);
    assert.ok(b.out.includes(RETRY_LINE), 'a handover with a failed scenario is a verified failure');
    report(repo, 'B1.1a', FAIL_HANDOVER);
    assert.equal(after(repo, 'B1.1a').code, 2);

    handoff(repo, 'B1.1b');
    const c = before(repo, 'B1.1b');
    assert.equal(c.code, 2, c.out);
    assert.match(c.out, /subtask B1\.1 failed twice/);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given tests pass before B1.1 and fail after its partial work, When B1.1a is prepared after a handover, a block or an attempt
  // with no report (B182), Then its frozen baseline is the one of B1.1 and validated of B1.1a refuses the failing tests.
  // Control: tests already failing before B1.1 still do not block.
  for (const [name, status, first, code] of [
    ['handover', HANDOVER, 'a', 2], ['blocked', '**Status:** blocked', 'a', 2], ['no-report', null, 'a', 2], ['red-before', '**Status:** blocked', 'x', 0],
  ]) {
    const repo = newRepo(`baseline-${name}`, `Tests: \`grep -qx ${first} src/a.txt\`\n`);
    handoff(repo, 'B1.1', CHECK_TRUE);
    const b1 = before(repo, 'B1.1');
    assert.equal(b1.code, 0, b1.out);
    writeFileSync(join(repo, 'src/a.txt'), 'broken\n');
    if (status) {
      report(repo, 'B1.1', status);
      assert.equal(after(repo, 'B1.1').code, 0, `${name}: after of B1.1`);
    }
    handoff(repo, 'B1.1a', CHECK_TRUE);
    const b2 = before(repo, 'B1.1a');
    assert.equal(b2.code, 0, b2.out);
    assert.equal(frozenBaseline(repo, 'B1.1a'), code === 2 ? '0' : '1', `${name}: the frozen baseline of B1.1a`);
    assert.equal(b2.out.includes('the baseline of B1.1 (not accepted) is kept: exit 0'), code === 2, b2.out);
    report(repo, 'B1.1a', '**Status:** completed\n\n- Scenario: x\n  - Result: pass');
    const v = validated(repo, 'B1.1a');
    assert.equal(v.code, code, `${name}: validated of B1.1a\n${v.out}`);
    if (code === 2) assert.match(v.out, /grep -qx a src\/a\.txt` exit 1/);
    rmSync(repo, { recursive: true, force: true });
  }

  // Given a report whose Status is the template's own line, When after runs, Then it is not a handover and is not logged as one.
  {
    const repo = newRepo('template-line');
    handoff(repo, 'B1.1');
    assert.equal(before(repo, 'B1.1').code, 0);
    report(repo, 'B1.1', '**Status:** completed | blocked | interrupted | handover');
    const a = after(repo, 'B1.1');
    assert.equal(a.code, 0, a.out);
    assert.ok(!a.out.includes('handed over'), a.out);
    assert.ok(!auditLines(repo).some((r) => r.event === 'handover'));
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.1 handed over and B1.1a accepted with no reject in the audit log, When flucastr-usage runs, Then B1.1 counts as accepted at first try.
  {
    const repo = newRepo('usage');
    const real = realpathSync(repo);
    const sessions = join(home, '.pi/agent/sessions', `--${real.slice(1).replaceAll('/', '-')}--`);
    mkdirSync(sessions, { recursive: true });
    const step = { type: 'message', timestamp: new Date().toISOString(), message: { role: 'assistant', model: 'pi-model-a',
      usage: { input: 100, output: 10, cacheRead: 0, cacheWrite: 0 }, content: [{ type: 'text', text: 'ok' }] } };
    writeFileSync(join(sessions, 's1.jsonl'), `${JSON.stringify(step)}\n`);
    const line = (id, event) => JSON.stringify({ t: '2026-12-20T10:00:00.000Z', task: 'B1', id, event });
    writeFileSync(auditFileOf(repo), [line('B1.1', 'prepare'), line('B1.1', 'handover'), line('B1.1a', 'prepare'), line('B1.1a', 'accept')].join('\n') + '\n');
    const u = run(usage, ['--since', '2020-01-01', real], real);
    assert.equal(u.code, 0, u.out);
    assert.ok(u.out.includes('subtasks: 1 (1 accepted at first try, 0 accepted after more tries, 0 not accepted)'), u.out);
    assert.ok(u.out.includes('rejections: 0'), u.out);
    rmSync(repo, { recursive: true, force: true });
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('handover: a handover is not a failed attempt; a failing handover counts; a passing baseline carries over to the next attempt; usage counts it (temporary repositories only)');
