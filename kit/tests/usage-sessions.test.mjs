import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-usage');
chmodSync(script, 0o755);

const folder = '/work/synthetic-project';
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-usage-sessions-'));
// every token type costs 10 USD per million, so a model's estimated cost is tokens * 10 / 1e6
const prices = join(sandbox, 'prices.conf');
writeFileSync(prices, ['claude-x 0 10 10 10 10 10', 'claude-y 0 10 10 10 10 10', 'gpt-x 0 10 10 10 10 10'].join('\n') + '\n');
let homes = 0;
const freshHome = () => join(sandbox, `home-${homes++}`);
const write = (path, lines) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.map((line) => (typeof line === 'string' ? line : JSON.stringify(line))).join('\n') + '\n');
};
const run = (home, ...args) => spawnSync(script, args, { env: { PATH: process.env.PATH, HOME: home, FLUCASTR_PRICES: prices }, encoding: 'utf8' });
const claudeUsage = (input, creation = 0, read = 0, output = 0) => ({ input_tokens: input, cache_creation_input_tokens: creation,
  cache_read_input_tokens: read, output_tokens: output });
const claudePlanner = (home, name, timestamp, model, input) => write(join(home, `.claude/projects/-work-synthetic-project/${name}.jsonl`), [
  { type: 'assistant', timestamp, message: { id: `${name}-m`, model, usage: claudeUsage(input), content: [] } },
]);

// Planner 1 (Pi), 2 (Claude Code with one builder), 3 (Codex with a builder and a nested builder),
// 4 (Codex builder whose parent is not in the folder). A rollout of another folder points at planner 3 and must not count.
function fixtureWithBuilders(home) {
  write(join(home, '.pi/agent/sessions/--work-synthetic-project--/s1.jsonl'), [
    { type: 'message', timestamp: '2026-12-20T10:00:00Z', message: { role: 'assistant', model: 'pi-model-a',
      usage: { input: 100, output: 20, cacheRead: 50, cacheWrite: 10, cost: { total: 0.01 } }, content: [] } },
    { type: 'usage', kind: 'subagent', model: 'pi-model-b', usage: { input: 300, output: 60, cacheRead: 0, cacheWrite: 0, cost: { total: 0.03 } } },
  ]);
  write(join(home, '.claude/projects/-work-synthetic-project/c1.jsonl'), [
    { type: 'assistant', timestamp: '2026-12-21T09:00:00Z', message: { id: 'm1', model: 'claude-x', usage: claudeUsage(1000, 200, 5000, 300), content: [] } },
  ]);
  write(join(home, '.claude/projects/-work-synthetic-project/c1/subagents/a1.jsonl'), [
    { type: 'assistant', timestamp: '2026-12-21T09:10:00Z', message: { id: 's1', model: 'claude-y', usage: claudeUsage(400, 100, 0, 80), content: [] } },
  ]);
  const codex = join(home, '.codex/sessions/2026/12/22');
  const rollout = (name, meta, at, last, total = last.input_tokens + last.cached_input_tokens + last.output_tokens) => write(join(codex, `rollout-${name}.jsonl`), [
    { type: 'session_meta', timestamp: at, payload: meta },
    { type: 'turn_context', timestamp: at, payload: { model: 'gpt-x' } },
    { type: 'event_msg', timestamp: at, payload: { type: 'token_count', info: { total_token_usage: { total_tokens: total }, last_token_usage: last } } },
  ]);
  rollout('p', { id: 'codex-p', cwd: folder }, '2026-12-22T12:00:03Z', { input_tokens: 1000, cached_input_tokens: 400, output_tokens: 100 });
  rollout('b1', { id: 'codex-b1', parent_thread_id: 'codex-p', thread_source: 'subagent', cwd: folder }, '2026-12-22T12:05:00Z',
    { input_tokens: 200, cached_input_tokens: 100, output_tokens: 30 });
  rollout('b2', { id: 'codex-b2', parent_thread_id: 'codex-b1', thread_source: 'subagent', cwd: folder }, '2026-12-22T12:06:00Z',
    { input_tokens: 50, cached_input_tokens: 0, output_tokens: 10 });
  rollout('b3', { id: 'codex-b3', parent_thread_id: 'codex-outside', thread_source: 'subagent', cwd: folder }, '2026-12-22T12:10:00Z',
    { input_tokens: 450, cached_input_tokens: 0, output_tokens: 50 });
  rollout('other', { id: 'codex-o', parent_thread_id: 'codex-p', thread_source: 'subagent', cwd: '/work/other-project' }, '2026-12-22T12:20:00Z',
    { input_tokens: 999999, cached_input_tokens: 0, output_tokens: 0 });
}

test('each planner session counts once with its builders; average per session shows the hand-calculated tokens and cost', () => {
  const home = freshHome();
  fixtureWithBuilders(home);
  const r = run(home, '--since', '2026-01-01', folder);
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  // Pi 540 tokens (180 + 360) and 0.04; Claude 7080 (6500 + 580) and 0.0708; Codex planner 1390 (1100 + 230 + 60) and 0.0139;
  // Codex orphan builder group 500 and 0.005. Average: 9510 / 4 = 2377.5 tokens; 0.1297 / 4 = 0.032425 cost.
  assert.match(out, /^average per session \(4 sessions\): 2\.4k tokens, cost 0\.0324 \(cost known in 4 of 4 sessions\)$/m);
  assert.match(out, /^2026-12-22\s+Codex\s+0\.5k\s+0\.0050\s/m);
  assert.match(out, /^2026-12-22\s+Codex\s+1\.4k\s+0\.0139\s/m);
  assert.match(out, /^2026-12-21\s+Claude Code\s+7\.1k\s+0\.0708\s/m);
  assert.match(out, /^2026-12-20\s+Pi\s+0\.5k\s+0\.0400\s/m);
  assert.equal((out.match(/^\d{4}-\d{2}-\d{2}\s/gm) ?? []).length, 4, 'four session rows');
  assert.doesNotMatch(out, /999/, 'the other folder is ignored');
  // the sessions section comes after the existing lines and before the notes
  assert.ok(out.indexOf('average context per planner step') < out.indexOf('average per session'));
  assert.ok(out.indexOf('average per session') < out.indexOf('note: a Pi builder row'));
});

test('with 12 sessions the 10 newest appear newest first, with signed percentages against the average of all 12', () => {
  const home = freshHome();
  for (let i = 1; i <= 12; i++) {
    const day = String(i).padStart(2, '0');
    // tokens 1000 * i and cost 0.01 * i
    claudePlanner(home, `s${i}`, `2026-12-${day}T09:00:00Z`, 'claude-x', 1000 * i);
  }
  const r = run(home, '--since', '2026-01-01', folder);
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  // average of 1000..12000 is 6500 tokens and 0.065 cost
  assert.match(out, /^average per session \(12 sessions\): 6\.5k tokens, cost 0\.0650 \(cost known in 12 of 12 sessions\)$/m);
  const dates = [...out.matchAll(/^(2026-12-\d{2})\s+Claude Code\s/gm)].map((m) => m[1]);
  assert.deepEqual(dates, Array.from({ length: 10 }, (_, i) => `2026-12-${String(12 - i).padStart(2, '0')}`));
  assert.match(out, /^2026-12-12\s+Claude Code\s+12\.0k\s+0\.1200\s+\+84\.6%\s+\+84\.6%$/m);
  assert.match(out, /^2026-12-03\s+Claude Code\s+3\.0k\s+0\.0300\s+-53\.8%\s+-53\.8%$/m);
  assert.doesNotMatch(out, /^2026-12-0[12]\s/m, 'the two oldest sessions are not listed');
  // average of the 10 listed: 7500 tokens (+15.4%) and 0.075 cost (+15.4%)
  assert.match(out, /^last 10 average: 7\.5k tokens \(\+15\.4% against the average per session\), cost 0\.0750 \(\+15\.4%; cost known in 10 of 10 sessions\)$/m);
});

test('sessions outside the window count in the sessions section; cost averages use complete-cost sessions only', () => {
  const home = freshHome();
  const recent = (hours) => new Date(Date.now() - hours * 3600e3).toISOString();
  const recentOne = recent(2);
  const recentTwo = recent(1);
  claudePlanner(home, 'old', '2020-01-05T09:00:00Z', 'claude-x', 1000);
  claudePlanner(home, 'recent', recentOne, 'claude-x', 3000);
  claudePlanner(home, 'unpriced', recentTwo, 'claude-unpriced', 2000);
  for (const args of [['--since', '2020-06-01'], []]) {
    const r = run(home, ...args, folder);
    assert.equal(r.status, 0, r.stderr);
    const out = r.stdout;
    // all three sessions: 2000 tokens on average; the cost of 2 of 3 is known (0.01 and 0.03), so the average is 0.02
    assert.match(out, /^average per session \(3 sessions\): 2\.0k tokens, cost 0\.0200 \(cost known in 2 of 3 sessions\)$/m);
    assert.match(out, new RegExp(`^${recentTwo.slice(0, 10)}\\s+Claude Code\\s+2\\.0k\\s+-\\s+0\\.0%\\s+-$`, 'm'));
    assert.match(out, new RegExp(`^${recentOne.slice(0, 10)}\\s+Claude Code\\s+3\\.0k\\s+0\\.0300\\s+\\+50\\.0%\\s+\\+50\\.0%$`, 'm'));
    assert.match(out, /^2020-01-05\s+Claude Code\s+1\.0k\s+0\.0100\s+-50\.0%\s+-50\.0%$/m);
  }
  // the window table holds only the two recent sessions
  const windowed = run(home, '--since', '2020-06-01', folder).stdout;
  assert.match(windowed, /^Claude Code\s+planner\s+claude-unpriced\s+1\s+2\.0k/m);
  assert.doesNotMatch(windowed, /^Claude Code\s+planner\s+claude-x\s+1\s+1\.0k/m);
});

test('usage only outside the window prints the header, "no usage in the window" and the sessions section', () => {
  const home = freshHome();
  claudePlanner(home, 'old', '2020-01-05T09:00:00Z', 'claude-x', 1000);
  const r = run(home, folder);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, [
    `Usage for ${folder}, since last 7 days`,
    'no usage in the window',
    '',
    'average per session (1 sessions): 1.0k tokens, cost 0.0100 (cost known in 1 of 1 sessions)',
    'date        tool         tokens  cost    tokens vs average  cost vs average',
    '2020-01-05  Claude Code  1.0k    0.0100  0.0%               0.0%',
    'last 1 average: 1.0k tokens (0.0% against the average per session), cost 0.0100 (0.0%; cost known in 1 of 1 sessions)',
    'attempts (audit log, all history)',
    'no attempts recorded',
    'cost per accepted task: - (cost known in 0 of 0 tasks)',
    'note: cost without a log figure is an estimate at standard rates, not an invoice.',
    '',
  ].join('\n'));
});

test('with no usage at all the report is exactly "no usage found"', () => {
  const r = run(freshHome(), folder);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, 'no usage found\n');
});

test('Pi child files count each model call as a Pi builder step for the task current at its time, in the session of the parent', () => {
  const home = freshHome();
  const pi = join(home, '.pi/agent/sessions/--work-synthetic-project--');
  const msg = (timestamp, model, usage, id) => ({ type: 'message', id, timestamp, message: { role: 'assistant', model, usage, content: [] } });
  const prepare = (timestamp, id, handoff) => ({ type: 'message', id, timestamp, message: { role: 'assistant', content: [
    { type: 'toolCall', name: 'bash', arguments: { command: `flucastr-handoff prepare ${handoff}` } },
  ] } });
  write(join(pi, 's1.jsonl'), [
    prepare('2026-12-20T10:00:00Z', 'p1', 'B5.1'),
    prepare('2026-12-20T10:20:00Z', 'p2', 'B6.1'),
  ]);
  write(join(pi, 's1/run-a/run-1/session.jsonl'), [
    msg('2026-12-20T10:05:00Z', 'pi-model-b', { input: 300, output: 60, cacheRead: 0, cacheWrite: 0, cost: { total: 0.03 } }, 'c1'),
    { type: 'compaction', id: 'c2', timestamp: '2026-12-20T10:06:00Z', usage: { input: 200, output: 40, cacheRead: 100, cacheWrite: 0, cost: { total: 0.02 } } },
  ]);
  write(join(pi, 's1/run-b/run-1/session.jsonl'), [
    msg('2026-12-20T10:30:00Z', 'pi-model-c', { input: 1000, output: 0, cacheRead: 0, cacheWrite: 0, cost: { total: 0.1 } }, 'c3'),
    // a tool call in a child file never changes the task
    prepare('2026-12-20T10:31:00Z', 'c4', 'B9.1'),
  ]);
  write(join(pi, 's2.jsonl'), [
    msg('2026-12-21T09:00:00Z', 'pi-model-a', { input: 100, output: 0, cacheRead: 0, cacheWrite: 0, cost: { total: 0.002 } }, 'q1'),
  ]);
  const r = run(home, '--since', '2026-01-01', folder);
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  // child calls: pi-model-b 2 steps (300+60 and 200+100+40 tokens, cost 0.03 and 0.02), pi-model-c 1 step (1000 tokens, cost 0.1)
  assert.match(out, /^Pi\s+builder\s+pi-model-b\s+2\s+0\.5k\s+0\.1k\s+0\.1k\s+0\.0500$/m);
  assert.match(out, /^Pi\s+builder\s+pi-model-c\s+1\s+1\.0k\s+0\.0k\s+0\.0k\s+0\.1000$/m);
  // the task at each call's time: B5 has the first two calls, B6 the third; B9 from a child tool call never appears
  assert.match(out, /^B5\s+1\s+0\s+0\.0k\s+0\.7k\s+0\.0500\s+-$/m);
  assert.match(out, /^B6\s+1\s+1\s+0\.1k\s+1\.0k\s+0\.1020\s+-$/m);
  assert.doesNotMatch(out, /^B9\s/m);
  // the child calls belong to the session of s1.jsonl: two sessions, and s1 holds 1.7k tokens and cost 0.15
  assert.match(out, /^average per session \(2 sessions\): 0\.9k tokens, cost 0\.0760 \(cost known in 2 of 2 sessions\)$/m);
  assert.match(out, /^2026-12-20\s+Pi\s+1\.7k\s+0\.1500\s/m);
  assert.match(out, /^2026-12-21\s+Pi\s+0\.1k\s+0\.0020\s/m);
});

test('a child entry id repeated in the parent or another child, and the parent subagent records beside child files, count nothing twice', () => {
  const home = freshHome();
  const pi = join(home, '.pi/agent/sessions/--work-synthetic-project--');
  write(join(pi, 's1.jsonl'), [
    { type: 'message', id: 'e2', timestamp: '2026-12-20T10:00:00Z', message: { role: 'assistant', model: 'pi-model-a',
      usage: { input: 100, output: 0, cacheRead: 0, cacheWrite: 0, cost: { total: 0.001 } }, content: [] } },
    // a run total: with child files present it is not counted, the child files hold the calls
    { type: 'usage', kind: 'subagent', model: 'pi-model-b', usage: { input: 500, output: 0, cacheRead: 0, cacheWrite: 0, cost: { total: 0.05 } } },
  ]);
  const call = (id, timestamp, input, cost) => ({ type: 'message', id, timestamp, message: { role: 'assistant', model: 'pi-model-b',
    usage: { input, output: 0, cacheRead: 0, cacheWrite: 0, cost: { total: cost } }, content: [] } });
  write(join(pi, 's1/run-a/run-1/session.jsonl'), [
    call('c1', '2026-12-20T10:05:00Z', 300, 0.03),
    // repeats the parent entry e2: skipped
    call('e2', '2026-12-20T10:06:00Z', 100, 0.001),
  ]);
  write(join(pi, 's1/run-b/run-1/session.jsonl'), [
    // repeats the other child's entry c1: skipped
    call('c1', '2026-12-20T10:10:00Z', 300, 0.03),
    call('c2', '2026-12-20T10:11:00Z', 200, 0.02),
  ]);
  const out = run(home, '--since', '2026-01-01', folder).stdout;
  // the builder row holds c1 and c2 only: 500 tokens, cost 0.05, 2 steps
  assert.match(out, /^Pi\s+builder\s+pi-model-b\s+2\s+0\.5k\s+0\.0k\s+0\.0k\s+0\.0500$/m);
  // the parent's planner entry counts once
  assert.match(out, /^Pi\s+planner\s+pi-model-a\s+1\s+0\.1k\s+0\.0k\s+0\.0k\s+0\.0010$/m);
  // one session: 600 tokens (100 + 500) and cost 0.051
  assert.match(out, /^average per session \(1 sessions\): 0\.6k tokens, cost 0\.0510 \(cost known in 1 of 1 sessions\)$/m);
});

test.after(() => rmSync(sandbox, { recursive: true, force: true }));
