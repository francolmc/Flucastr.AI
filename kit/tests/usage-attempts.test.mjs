import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B172.3: the attempts section of flucastr-usage (audit log, cost per accepted task). Fictitious data under a temporary HOME.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-usage');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-usage-attempts-'));
const home = join(sandbox, 'home');
const env = { PATH: process.env.PATH, HOME: home };
const write = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const runWith = (extra, ...args) => spawnSync(script, args, { env: { ...env, ...extra }, encoding: 'utf8' });
const run = (...args) => runWith({}, ...args);

let seq = 0;
const minutesAgo = (m) => new Date(Date.now() - m * 60000).toISOString();
// A Pi planner message whose bash call is `command`; a cost figure is the log's own, none means no figure.
const piStep = (m, model, command, cost) => ({ type: 'message', timestamp: minutesAgo(m), message: { role: 'assistant', model,
  usage: { input: 100, output: 10, cacheRead: 0, cacheWrite: 0, ...(cost === undefined ? {} : { cost: { total: cost } }) },
  content: [{ type: 'toolCall', name: 'bash', arguments: { command } }] } });
const prepare = (m, id, cost, model = 'pi-model-a') => piStep(m, model, `flucastr-handoff prepare ${id}`, cost);

// A project folder with optional backlog, archive and Pi usage; each one is its own folder, so the logs do not mix.
const makeProject = ({ backlog = null, archive = null, usage = [] } = {}) => {
  const dir = join(sandbox, `project-${++seq}`);
  mkdirSync(dir, { recursive: true });
  if (backlog !== null) write(join(dir, 'BACKLOG.md'), backlog);
  if (archive !== null) write(join(dir, 'docs', 'backlog-archive.md'), archive);
  if (usage.length) {
    const sessions = join(home, '.pi/agent/sessions', `--${dir.slice(1).replaceAll('/', '-')}--`);
    write(join(sessions, 's1.jsonl'), usage.map((line) => JSON.stringify(line)).join('\n') + '\n');
  }
  return dir;
};
// The audit file of a folder: sha256 of its real path, as flucastr-audit names it.
const auditFile = (dir, folder) => join(dir, `${createHash('sha256').update(realpathSync(folder)).digest('hex')}.jsonl`);
const audit = (id, event, cause) => JSON.stringify({ t: '2026-12-20T10:00:00.000Z', task: id.match(/^[A-Za-z]+\d+/)[0], id, event,
  ...(cause ? { cause } : {}) });

test('counts subtasks, first tries, rejections once per handoff ID and cause, and one row per task', () => {
  const dir = makeProject({ backlog: '## Must\n- [ ] B1 fixture\n', usage: [prepare(30, 'B1.1', 0.03)] });
  write(auditFile(join(home, '.flucastr/audit'), dir), [
    audit('B1.1', 'prepare'), audit('B1.1', 'accept'),
    audit('B1.2', 'prepare'), audit('B1.2', 'reject', 'check-failed'), audit('B1.2', 'reject', 'check-failed'),
    audit('B1.2a', 'prepare'), audit('B1.2a', 'accept'),
    audit('B1.3', 'prepare'), audit('B1.3', 'reject', 'out-of-scope'),
    audit('B1', 'close'),
    'this line is not json',
    audit('B1.9', 'reject', 'bogus'),
  ].join('\n') + '\n');
  const r = run('--since', '2026-01-01', dir);
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  assert.match(out, /^attempts \(audit log, all history\)$/m);
  assert.match(out, /^subtasks: 3 \(1 accepted at first try, 1 accepted after more tries, 1 not accepted\)$/m);
  assert.match(out, /^rejections: 2 \(check-failed 1, out-of-scope 1\)$/m);
  assert.match(out, /^task\s+subtasks\s+first try\s+rejections\s+cost$/m);
  assert.match(out, /^B1\s+3\s+1\s+2\s+0\.0300$/m);
  assert.match(out, /^cost per accepted task: - \(cost known in 0 of 0 tasks\)$/m);
  // the section sits after the sessions section and before the notes
  assert.ok(out.indexOf('average per session') < out.indexOf('attempts (audit log') && out.indexOf('attempts (audit log') < out.indexOf('note: a Pi builder'));
});

test('cost per accepted task averages the done tasks with complete cost, in the window or not', () => {
  const dir = makeProject({
    backlog: '## Must\n- [ ] B4 fixture\n\n## Done\n- [x] B1 fixture\n- [x] B2 fixture\n- [x] B3 fixture\n',
    archive: '# Archive\n\n## Done\n- [x] B0 fixture\n',
    usage: [
      prepare(50, 'B0.1', 0.02),
      prepare(40, 'B1.1', 0.03),
      prepare(30, 'B2.1', undefined, 'pi-unpriced'),
      prepare(20, 'B3.1', 0.05),
      prepare(10, 'B4.1', 0.5),
    ],
  });
  const line = 'cost per accepted task: 0.0333 (cost known in 3 of 4 tasks)';
  const since = run('--since', '2026-01-01', dir);
  assert.equal(since.status, 0, since.stderr);
  assert.ok(since.stdout.includes(line), since.stdout);
  const defaults = run(dir);
  assert.equal(defaults.status, 0, defaults.stderr);
  assert.ok(defaults.stdout.includes(line), defaults.stdout);
  // a window with no usage still prints the same all-history cost
  const future = run('--since', '2999-01-01', dir);
  assert.equal(future.status, 0, future.stderr);
  assert.match(future.stdout, /^no usage in the window$/m);
  assert.ok(future.stdout.includes(line), future.stdout);
  assert.match(future.stdout, /^no attempts recorded$/m);
});

test('no audit log and a log with only bad lines print the same report, with "no attempts recorded"', () => {
  const dir = makeProject({ usage: [prepare(30, 'B1.1', 0.03)] });
  const without = run('--since', '2026-01-01', dir);
  assert.equal(without.status, 0, without.stderr);
  assert.match(without.stdout, /^no attempts recorded$/m);
  write(auditFile(join(home, '.flucastr/audit'), dir), [
    'not json', '', '{"event":"accept"}', '{"t":"x","task":"B1","id":"B1.1","event":"unknown"}',
    'null', '[]', '{"id":"B1.1","event":"reject","cause":"nope"}',
  ].join('\n') + '\n');
  const bad = run('--since', '2026-01-01', dir);
  assert.equal(bad.status, 0, bad.stderr);
  assert.equal(bad.stdout, without.stdout);
});

test('a folder with an audit log but no usage still prints "no usage found"', () => {
  const dir = makeProject({});
  write(auditFile(join(home, '.flucastr/audit'), dir), [audit('B1.1', 'prepare'), audit('B1.1', 'accept')].join('\n') + '\n');
  const r = run('--since', '2026-01-01', dir);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'no usage found');
});

test('FLUCASTR_AUDIT_DIR replaces the default audit folder', () => {
  const dir = makeProject({ usage: [prepare(30, 'B1.1', 0.03)] });
  const custom = join(sandbox, 'custom-audit');
  write(auditFile(custom, dir), [audit('B1.1', 'prepare'), audit('B1.1', 'accept')].join('\n') + '\n');
  const r = runWith({ FLUCASTR_AUDIT_DIR: custom }, '--since', '2026-01-01', dir);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^subtasks: 1 \(1 accepted at first try, 0 accepted after more tries, 0 not accepted\)$/m);
});

test.after(() => rmSync(sandbox, { recursive: true, force: true }));
