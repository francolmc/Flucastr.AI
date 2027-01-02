import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync, chmodSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B172.2: the local audit log. Each attempt adds prepare, accept, close or reject lines; nothing is written to HOME
// unless the kit is the installed one; an unwritable folder changes no output. Temporary repositories only.
const root = resolve(new URL('../..', import.meta.url).pathname);
const bin = join(root, 'kit/bin/flucastr-handoff');
const audit = join(root, 'kit/bin/flucastr-audit');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-audit-log-'));
const home = join(sandbox, 'home');
mkdirSync(home);
let seq = 0;
const auditDir = () => join(sandbox, `audit-${++seq}`);

// The environment of a run: no audit variable is inherited, so a test chooses its own folder.
const envFor = (extra = {}) => {
  const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  delete env.FLUCASTR_AUDIT_DIR;
  delete env.FLUCASTR_HOME;
  return { ...env, ...extra };
};
const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env: envFor(), encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
};
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const run = (repo, script, args, env = envFor()) => {
  const r = spawnSync('bash', [script, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};

// The lines of every log file in $1, parsed; none when the folder does not exist.
const logLines = (dir) => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.jsonl'))
    .flatMap((name) => readFileSync(join(dir, name), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)));
};

const backlog = (done = false) =>
  done ? '## Must\n\n## Done\n- [x] B9 fixture\n' : '## Must\n- [ ] B9 fixture\n  - [ ] B9.1 fixture\n';
const handoffText = ({ check = '- `true`', areas = ['src/a.txt'] } = {}) =>
  `# B9.1 fixture\n\n## Goal\nWork.\n\n## Areas\n${areas.map((a) => `- \`${a}\``).join('\n')}\n\n## Check\n${check}\n\n## Scenarios\n- none\n`;
const reportText = (status, result = 'pass') =>
  `# B9.1 Report\n\n**Status:** ${status}\n\n## Evidence\n- Scenario: fixture\n  - Command or observation: \`fixture\`\n  - Result: ${result} - fixture ok\n`;

// A committed fixture repository with the handoff written (not yet prepared).
const project = ({ handoff = handoffText(), agents = null } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, '.git/flucastr-last-task', 'B9\n');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/header.txt', 'header\n');
  write(repo, 'BACKLOG.md', backlog());
  if (agents !== null) write(repo, 'AGENTS.md', agents);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/B9.1.md', handoff);
  return repo;
};

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

try {
  // The whole life of a handoff: prepare, accept and close each add one line with exactly t, task, id and event.
  {
    const repo = project();
    const dir = auditDir();
    const env = envFor({ FLUCASTR_AUDIT_DIR: dir });
    assert.equal(run(repo, bin, ['prepare', 'B9.1'], env).code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'docs/handoffs/B9.1.report.md', reportText('completed'));
    const accepted = run(repo, bin, ['accept', 'B9.1'], env);
    assert.equal(accepted.code, 0, accepted.out);
    write(repo, 'BACKLOG.md', backlog(true));
    const closed = run(repo, bin, ['close', 'B9'], env);
    assert.equal(closed.code, 0, closed.out);

    const lines = logLines(dir);
    assert.deepEqual(lines.map((l) => l.event), ['prepare', 'accept', 'close'], JSON.stringify(lines));
    assert.deepEqual(lines.map((l) => [l.task, l.id]), [['B9', 'B9.1'], ['B9', 'B9.1'], ['B9', 'B9']]);
    for (const line of lines) {
      assert.deepEqual(Object.keys(line), ['t', 'task', 'id', 'event'], JSON.stringify(line));
      assert.match(line.t, ISO_UTC);
    }
  }

  // Each refusal adds one reject line with its cause; the handoff's own line stays before it.
  const rejected = (cause, code, { handoff, agents, edits = [], report = reportText('completed') } = {}) => {
    const repo = project({ handoff, agents });
    const dir = auditDir();
    const env = envFor({ FLUCASTR_AUDIT_DIR: dir });
    assert.equal(run(repo, bin, ['prepare', 'B9.1'], env).code, 0);
    for (const [path, text] of edits) write(repo, path, text);
    write(repo, 'docs/handoffs/B9.1.report.md', report);
    const r = run(repo, bin, ['accept', 'B9.1'], env);
    assert.equal(r.code, code, `${cause}: ${r.out}`);
    const lines = logLines(dir);
    assert.deepEqual(lines.map((l) => l.event), ['prepare', 'reject'], `${cause}: ${JSON.stringify(lines)}`);
    assert.deepEqual(Object.keys(lines[1]), ['t', 'task', 'id', 'event', 'cause']);
    assert.equal(lines[1].cause, cause);
    assert.equal(lines[1].id, 'B9.1');
    assert.equal(lines[1].task, 'B9');
    assert.match(lines[1].t, ISO_UTC);
  };
  // validated: the frozen check fails.
  rejected('check-failed', 2, { handoff: handoffText({ check: '- `false`' }), edits: [['src/a.txt', 'a changed\n']] });
  // validated: the frozen Tests: command passed at prepare and fails now (the change writes "broken").
  rejected('tests-failed', 2, { agents: 'Tests: ! grep -q broken src/a.txt\n', edits: [['src/a.txt', 'broken\n']] });
  // after: a change outside Areas with no why.
  rejected('out-of-scope', 1, { edits: [['src/a.txt', 'a changed\n'], ['src/header.txt', 'outside\n']] });
  // after: the report says blocked.
  rejected('blocked', 2, { edits: [['src/a.txt', 'a changed\n']], report: reportText('blocked') });
  // after: a completed report with a scenario that failed.
  rejected('report-fail', 2, { edits: [['src/a.txt', 'a changed\n']], report: reportText('completed', 'fail') });

  // collect alone records a blocked report: the planner normally never accepts it.
  {
    const repo = project();
    const dir = auditDir();
    const env = envFor({ FLUCASTR_AUDIT_DIR: dir });
    assert.equal(run(repo, bin, ['prepare', 'B9.1'], env).code, 0);
    write(repo, 'docs/handoffs/B9.1.report.md', reportText('blocked'));
    const r = run(repo, bin, ['collect', 'B9.1'], env);
    assert.equal(r.code, 0, r.out);
    assert.deepEqual(logLines(dir).map((l) => [l.event, l.cause]), [['prepare', undefined], ['reject', 'blocked']]);
  }

  // A handoff that prepare refuses (no ## Check) joins no ledger, so it adds no line.
  {
    const repo = project({ handoff: '# B9.1 fixture\n\n## Areas\n- `src/a.txt`\n' });
    const dir = auditDir();
    const r = run(repo, bin, ['prepare', 'B9.1'], envFor({ FLUCASTR_AUDIT_DIR: dir }));
    assert.equal(r.code, 2, r.out);
    assert.deepEqual(logLines(dir), []);
  }

  // Without the variable, the repository's kit writes nothing to HOME; an unwritable folder and a writable one
  // give the same codes and output as no log at all.
  {
    const blocker = join(sandbox, 'blocker');
    writeFileSync(blocker, 'a file, not a folder\n');
    const writable = auditDir();
    const flow = (extra) => {
      const repo = project();
      const env = envFor(extra);
      const outs = [run(repo, bin, ['prepare', 'B9.1'], env)];
      write(repo, 'src/a.txt', 'a changed\n');
      write(repo, 'docs/handoffs/B9.1.report.md', reportText('completed'));
      outs.push(run(repo, bin, ['accept', 'B9.1'], env));
      write(repo, 'BACKLOG.md', backlog(true));
      outs.push(run(repo, bin, ['close', 'B9'], env));
      return outs;
    };
    const none = flow({});
    assert.equal(existsSync(join(home, '.flucastr')), false, 'nothing is written to HOME');
    const unwritable = flow({ FLUCASTR_AUDIT_DIR: join(blocker, 'audit') });
    const ok = flow({ FLUCASTR_AUDIT_DIR: writable });
    assert.deepEqual(unwritable, none, 'an unwritable folder changes no output or code');
    assert.deepEqual(ok, none, 'a writable folder changes no output or code');
    assert.equal(logLines(writable).length, 3);
    assert.equal(existsSync(join(blocker, 'audit')), false);
  }

  // The script's own kit decides: a copy in FLUCASTR_HOME/kit writes to FLUCASTR_HOME/audit; the repository's kit does not.
  {
    const fhome = join(sandbox, 'fhome');
    const installed = join(fhome, 'kit', 'bin');
    mkdirSync(installed, { recursive: true });
    copyFileSync(audit, join(installed, 'flucastr-audit'));
    chmodSync(join(installed, 'flucastr-audit'), 0o755);
    const project1 = mkdtempSync(join(sandbox, 'plain-'));
    const env = envFor({ FLUCASTR_HOME: fhome });
    const r = spawnSync(join(installed, 'flucastr-audit'), ['prepare', 'B9.1'], { cwd: project1, env, encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.equal(r.stdout + r.stderr, '');
    const folder = join(fhome, 'audit');
    const file = join(folder, `${createHash('sha256').update(realpathSync(project1)).digest('hex')}.jsonl`);
    assert.equal(statSync(folder).mode & 0o777, 0o700);
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(file, 'utf8'))), ['t', 'task', 'id', 'event']);
    const before = readFileSync(file, 'utf8');
    const repoKit = spawnSync(audit, ['prepare', 'B9.1'], { cwd: project1, env, encoding: 'utf8' });
    assert.equal(repoKit.status, 0);
    assert.equal(readFileSync(file, 'utf8'), before, 'the repository kit writes nothing to FLUCASTR_HOME');
  }

  // Bad usage writes nothing and exits 2: an unknown event, a reject without a known cause, a bad ID, a cause on prepare.
  {
    const dir = auditDir();
    const repo = mkdtempSync(join(sandbox, 'usage-'));
    for (const args of [['bogus', 'B9.1'], ['reject', 'B9.1'], ['reject', 'B9.1', 'nonsense'], ['prepare', 'B9.1', 'check-failed'], ['prepare', 'bad id']]) {
      const r = spawnSync(audit, args, { cwd: repo, env: envFor({ FLUCASTR_AUDIT_DIR: dir }), encoding: 'utf8' });
      assert.equal(r.status, 2, `${args.join(' ')}: ${r.stderr}`);
    }
    assert.deepEqual(logLines(dir), []);
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
