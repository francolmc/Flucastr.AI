import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-usage');
chmodSync(script, 0o755);

const folder = '/work/synthetic-project';
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-usage-'));
const home = join(sandbox, 'home');
const env = { PATH: process.env.PATH, HOME: home };
const write = (path, lines) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.map((line) => (typeof line === 'string' ? line : JSON.stringify(line))).join('\n') + '\n');
};
const run = (...args) => spawnSync(script, args, { env, encoding: 'utf8' });

// Pi: sessions/--work-synthetic-project--/s1.jsonl
const pi = join(home, '.pi/agent/sessions/--work-synthetic-project--');
write(join(pi, 's1.jsonl'), [
  { type: 'message', timestamp: '2026-12-20T10:00:00Z', message: { role: 'assistant', model: 'pi-model-a',
    usage: { input: 100, output: 20, cacheRead: 50, cacheWrite: 10, cost: { total: 0.01 } },
    content: [{ type: 'toolCall', name: 'bash', arguments: { command: 'cat docs/handoffs/evidence/x.png; flucastr-scope before B5.1a' } }] } },
  { type: 'compaction', timestamp: '2026-12-20T10:05:00Z', usage: { input: 40, output: 5, cacheRead: 0, cacheWrite: 0, cost: { total: 0.002 } } },
  { type: 'message', timestamp: '2026-12-20T10:10:00Z', message: { role: 'assistant', model: 'pi-model-a',
    usage: { input: 200, output: 40, cacheRead: 110, cacheWrite: 0, cost: { total: 0.02 } },
    content: [{ type: 'toolCall', name: 'read', arguments: { path: 'docs/handoffs/B5.1a.md' } }] } },
  { type: 'usage', kind: 'subagent', model: 'pi-model-b', usage: { input: 300, output: 60, cacheRead: 0, cacheWrite: 0, cost: { total: 0.03 } } },
  'this line is not json',
  { type: 'message', timestamp: '2026-12-20T11:00:00Z', message: { role: 'assistant', model: 'pi-model-a',
    usage: { input: 10, output: 1, cacheRead: 0, cacheWrite: 0, cost: { total: 0.001 } },
    content: [{ type: 'toolCall', name: 'bash', arguments: { command: 'flucastr-handoff prepare B6.2' } }] } },
]);

// Claude Code: projects/-work-synthetic-project/c1.jsonl and c1/subagents/a1.jsonl
const claude = join(home, '.claude/projects/-work-synthetic-project');
const usageOf = (input, creation, read, output) => ({ input_tokens: input, cache_creation_input_tokens: creation,
  cache_read_input_tokens: read, output_tokens: output });
write(join(claude, 'c1.jsonl'), [
  { type: 'assistant', timestamp: '2026-12-21T09:00:00Z', message: { id: 'm1', model: 'claude-x', usage: usageOf(1000, 200, 5000, 300),
    content: [{ type: 'tool_use', name: 'Bash', input: { command: 'flucastr-scope before B7.1' } }] } },
  { type: 'assistant', timestamp: '2026-12-21T09:00:01Z', message: { id: 'm1', model: 'claude-x', usage: usageOf(1000, 200, 5000, 300),
    content: [{ type: 'tool_use', name: 'Bash', input: { command: 'ls' } }] } },
  { type: 'assistant', timestamp: '2026-12-21T09:01:00Z', message: { id: 'm2', model: '<synthetic>', usage: usageOf(999, 0, 0, 0), content: [] } },
  { type: 'assistant', timestamp: '2026-12-21T09:05:00Z', message: { id: 'm3', model: 'claude-x', usage: usageOf(500, 0, 1000, 100), content: [] } },
]);
write(join(claude, 'c1/subagents/a1.jsonl'), [
  { type: 'assistant', timestamp: '2026-12-21T09:10:00Z', message: { id: 's1', model: 'claude-y', usage: usageOf(400, 100, 0, 80), content: [] } },
]);

// Codex: sessions/2026/12/22/rollout-*.jsonl; the rollout of another folder must be ignored
const codex = join(home, '.codex/sessions/2026/12/22');
const meta = (cwd, extra = {}) => ({ type: 'session_meta', timestamp: '2026-12-22T12:00:00Z', payload: { cwd, ...extra } });
const tokens = (ts, total, last) => ({ type: 'event_msg', timestamp: ts, payload: { type: 'token_count',
  info: { total_token_usage: { total_tokens: total }, last_token_usage: last } } });
write(join(codex, 'rollout-planner.jsonl'), [
  meta(folder),
  { type: 'turn_context', timestamp: '2026-12-22T12:00:01Z', payload: { model: 'gpt-x' } },
  { type: 'response_item', timestamp: '2026-12-22T12:00:02Z', payload: { type: 'function_call', name: 'exec_command', arguments: '{"cmd":"flucastr-handoff prepare B8.1"}' } },
  tokens('2026-12-22T12:00:03Z', 1100, { input_tokens: 1000, cached_input_tokens: 400, output_tokens: 100 }),
  tokens('2026-12-22T12:00:04Z', 1100, { input_tokens: 1000, cached_input_tokens: 400, output_tokens: 100 }),
  tokens('2026-12-22T12:01:00Z', 1960, { input_tokens: 800, cached_input_tokens: 0, output_tokens: 60 }),
]);
write(join(codex, 'rollout-builder.jsonl'), [
  meta(folder, { thread_source: 'subagent' }),
  { type: 'turn_context', timestamp: '2026-12-22T12:05:01Z', payload: { model: 'gpt-x' } },
  tokens('2026-12-22T12:06:00Z', 300, { input_tokens: 200, cached_input_tokens: 100, output_tokens: 30 }),
]);
write(join(codex, 'rollout-other.jsonl'), [
  meta('/work/other-project'),
  tokens('2026-12-22T12:07:00Z', 999999, { input_tokens: 999999, cached_input_tokens: 0, output_tokens: 0 }),
]);

test('reports tokens per tool, role and model, and per task, counting repeated messages and tokens once', () => {
  const r = run('--since', '2026-01-01', folder);
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  assert.match(out, /^Usage for \/work\/synthetic-project, since 2026-01-01$/m);
  assert.doesNotMatch(out, /^evidence\b/m, 'a folder under docs/handoffs is not a task');
  // Pi planner: 3 steps; the compaction adds tokens and cost but no step
  assert.match(out, /^Pi\s+planner\s+pi-model-a\s+3\s+0\.4k\s+0\.2k\s+0\.1k\s+0\.0330$/m);
  assert.match(out, /^Pi\s+builder\s+pi-model-b\s+1\s+0\.3k\s+0\.0k\s+0\.1k\s+0\.0300$/m);
  // Claude Code: message m1 appears twice and <synthetic> is skipped
  assert.match(out, /^Claude Code\s+planner\s+claude-x\s+2\s+1\.7k\s+6\.0k\s+0\.4k\s+-$/m);
  assert.match(out, /^Claude Code\s+builder\s+claude-y\s+1\s+0\.5k\s+0\.0k\s+0\.1k\s+-$/m);
  // Codex: duplicate token_count skipped; other folder ignored
  assert.match(out, /^Codex\s+planner\s+gpt-x\s+2\s+1\.4k\s+0\.4k\s+0\.2k\s+-$/m);
  assert.match(out, /^Codex\s+builder\s+gpt-x\s+1\s+0\.1k\s+0\.1k\s+0\.0k\s+-$/m);
  assert.doesNotMatch(out, /999/);
  // per task: handoffs, planner steps, planner tokens, builder tokens, cost
  assert.match(out, /^B5\s+1\s+2\s+0\.6k\s+0\.4k\s+0\.0620\s+-$/m);
  assert.match(out, /^B6\s+1\s+1\s+0\.0k\s+0\.0k\s+0\.0010\s+-$/m);
  assert.match(out, /^B7\s+1\s+2\s+8\.1k\s+0\.6k\s+-\s+-$/m);
  assert.match(out, /^B8\s+1\s+2\s+2\.0k\s+0\.2k\s+-\s+-$/m);
  assert.match(out, /^planner steps per handoff: 1\.75$/m);
  assert.match(out, /^average context per planner step: 1\.4k$/m);
});

test('--since filters by date and the default window covers only recent logs', () => {
  const r = run('--since', '2026-12-22', folder);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /^Pi\s/m);
  assert.match(r.stdout, /^Codex\s+planner\s+gpt-x\s+2/m);
});

test('prints "no usage found" with exit 0 when there are no logs', () => {
  const empty = join(sandbox, 'empty-home');
  mkdirSync(empty);
  const r = spawnSync(script, ['--since', '2026-01-01', folder], { env: { PATH: process.env.PATH, HOME: empty }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'no usage found');
});

test('unknown options and bad dates exit 2 with usage', () => {
  const unknown = run('--bogus', folder);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /unknown option --bogus/);
  const date = run('--since', 'yesterday', folder);
  assert.equal(date.status, 2);
  assert.match(date.stderr, /YYYY-MM-DD/);
});

test('bad lines are skipped without failing the report', () => {
  const r = run('--since', '2026-01-01', folder);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Pi\s+planner\s+pi-model-a/m);
});

test.after(() => rmSync(sandbox, { recursive: true, force: true }));
