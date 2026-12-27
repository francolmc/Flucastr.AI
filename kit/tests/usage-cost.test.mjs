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
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-usage-cost-'));
const prices = join(sandbox, 'prices.conf');
writeFileSync(prices, ['claude-x 0 1 2 4 0.5 10', 'claude-x 100000 2 4 8 1 20', 'gpt-x 0 1 1 1 0.5 10'].join('\n') + '\n');
let homes = 0;
const freshHome = () => join(sandbox, `home-${homes++}`);
const write = (path, lines) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.map((line) => (typeof line === 'string' ? line : JSON.stringify(line))).join('\n') + '\n');
};
const run = (home, priceFile = prices) => spawnSync(script, ['--since', '2026-01-01', folder], {
  env: { PATH: process.env.PATH, HOME: home, FLUCASTR_PRICES: priceFile }, encoding: 'utf8',
});

// Claude Code planner log (project folder /work/synthetic-project)
const claudeLog = (home, records) => write(join(home, '.claude/projects/-work-synthetic-project/c1.jsonl'), records);
// Codex rollout whose session_meta cwd is the folder
const codexLog = (home, model, usage, extra = []) => write(join(home, '.codex/sessions/2026/12/22/rollout-1.jsonl'), [
  { type: 'session_meta', timestamp: '2026-12-22T12:00:00Z', payload: { cwd: folder } },
  { type: 'turn_context', timestamp: '2026-12-22T12:00:01Z', payload: { model } },
  ...extra,
  { type: 'event_msg', timestamp: '2026-12-22T12:00:03Z', payload: { type: 'token_count',
    info: { total_token_usage: { total_tokens: 1100 }, last_token_usage: usage } } },
]);
// Pi session of the folder
const piLog = (home, records) => write(join(home, '.pi/agent/sessions/--work-synthetic-project--/s1.jsonl'), records);

test('Claude model with a date suffix is priced by its base name, cache writes split into 5m and 1h', () => {
  const home = freshHome();
  claudeLog(home, [{ type: 'assistant', timestamp: '2026-12-21T09:00:00Z', message: { id: 'm1', model: 'claude-x-20261001',
    usage: { input_tokens: 1000, cache_creation_input_tokens: 3000,
      cache_creation: { ephemeral_5m_input_tokens: 1000, ephemeral_1h_input_tokens: 2000 },
      cache_read_input_tokens: 10000, output_tokens: 500 }, content: [] } }]);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Claude Code\s+planner\s+claude-x-20261001\s.*\s0\.0210$/m);
  assert.match(r.stdout, /^note: cost without a log figure is an estimate at standard rates, not an invoice\.$/m);
});

test('a prompt over a row threshold uses that row; cache writes without a breakdown count as 5m', () => {
  const home = freshHome();
  claudeLog(home, [{ type: 'assistant', timestamp: '2026-12-21T09:00:00Z', message: { id: 'm2', model: 'claude-x',
    usage: { input_tokens: 1000, cache_creation_input_tokens: 1000, cache_read_input_tokens: 200000, output_tokens: 100 },
    content: [] } }]);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Claude Code\s+planner\s+claude-x\s.*\s0\.2080$/m);
});

test('Codex input tokens include the cached part; cached tokens are priced at the cache-read rate', () => {
  const home = freshHome();
  codexLog(home, 'gpt-x', { input_tokens: 1000, cached_input_tokens: 400, output_tokens: 100 });
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Codex\s+planner\s+gpt-x\s.*\s0\.0018$/m);
});

test('cache writes count towards the prompt size that picks the row', () => {
  const home = freshHome();
  claudeLog(home, [{ type: 'assistant', timestamp: '2026-12-21T09:00:00Z', message: { id: 'm3', model: 'claude-x',
    usage: { input_tokens: 1000, cache_creation_input_tokens: 100000, output_tokens: 100 }, content: [] } }]);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Claude Code\s+planner\s+claude-x\s.*\s0\.4040$/m);
});

test('a Pi planner message or compaction without a log cost is priced from the table, writes as 5m', () => {
  const home = freshHome();
  const piPrices = join(sandbox, 'pi-prices.conf');
  writeFileSync(piPrices, 'pi-x 0 1 2 1000 0.5 10\n');
  const usage = { input: 1000, output: 500, cacheRead: 0, cacheWrite: 1000 };
  piLog(home, [
    { type: 'message', timestamp: '2026-12-20T10:00:00Z', message: { role: 'assistant', model: 'pi-x', usage, content: [] } },
    { type: 'compaction', timestamp: '2026-12-20T10:05:00Z', usage },
  ]);
  const r = run(home, piPrices);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Pi\s+planner\s+pi-x\s+1\s.*\s0\.0160$/m);
});

test('a model with no price shows "-" in its row and its task', () => {
  const home = freshHome();
  codexLog(home, 'gpt-unpriced', { input_tokens: 1000, cached_input_tokens: 0, output_tokens: 100 },
    [{ type: 'response_item', timestamp: '2026-12-22T12:00:02Z',
      payload: { type: 'function_call', name: 'exec_command', arguments: '{"cmd":"flucastr-handoff prepare B10.1"}' } }]);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Codex\s+planner\s+gpt-unpriced\s.*\s-$/m);
  assert.match(r.stdout, /^B10\s+1\s+1\s+\S+\s+\S+\s+-\s+-$/m);
  assert.doesNotMatch(r.stdout, /estimate at standard rates/);
});

test('a log cost is shown instead of the table estimate', () => {
  const home = freshHome();
  piLog(home, [{ type: 'message', timestamp: '2026-12-20T10:00:00Z', message: { role: 'assistant', model: 'claude-x',
    usage: { input: 1000, output: 500, cacheRead: 0, cacheWrite: 0, cost: { total: 0.5 } }, content: [] } }]);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Pi\s+planner\s+claude-x\s.*\s0\.5000$/m);
  assert.doesNotMatch(r.stdout, /estimate at standard rates/);
});

test('Pi subagent run totals are never priced from the table', () => {
  const home = freshHome();
  piLog(home, [{ type: 'usage', kind: 'subagent', timestamp: '2026-12-20T10:00:00Z', model: 'claude-x', usage: { input: 1000, output: 500 } }]);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Pi\s+builder\s+claude-x\s.*\s-$/m);
});

test('a bad price line leaves its model unpriced; a missing price file means no price', () => {
  const home = freshHome();
  codexLog(home, 'gpt-x', { input_tokens: 1000, cached_input_tokens: 400, output_tokens: 100 });
  const bad = join(sandbox, 'bad-prices.conf');
  writeFileSync(bad, 'gpt-x 0 1 1 1 0.5 10\ngpt-x 272000 1 two 1 0.5 10\n');
  const badRun = run(home, bad);
  assert.equal(badRun.status, 0, badRun.stderr);
  assert.match(badRun.stdout, /^Codex\s+planner\s+gpt-x\s.*\s-$/m);
  const missing = join(sandbox, 'missing.conf');
  const missingRun = run(home, missing);
  assert.equal(missingRun.status, 0, missingRun.stderr);
  assert.match(missingRun.stdout, /^Codex\s+planner\s+gpt-x\s.*\s-$/m);
});

test.after(() => rmSync(sandbox, { recursive: true, force: true }));
