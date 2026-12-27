import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-usage');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-usage-accepted-'));
const prices = join(sandbox, 'prices.conf');
writeFileSync(prices, ['claude-x 0 1 2 4 0.5 10', 'gpt-x 0 1 1 1 0.5 10'].join('\n') + '\n');
let projects = 0;
// A project folder with a home of its own, so no other test's session logs are read.
const project = () => {
  const n = projects++;
  const folder = join(sandbox, `project-${n}`);
  mkdirSync(folder, { recursive: true });
  return { folder, home: join(sandbox, `home-${n}`) };
};
const writeText = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const writeJsonl = (path, records) => writeText(path, records.map((rec) => JSON.stringify(rec)).join('\n') + '\n');
const run = (home, folder) => spawnSync(script, ['--since', '2026-01-01', folder], {
  env: { PATH: process.env.PATH, HOME: home, FLUCASTR_PRICES: prices }, encoding: 'utf8',
});

// Claude Code planner log of the folder: a handoff mention, and a message costing 0.006 at claude-x prices
const claudeLog = (home, folder, records) => writeJsonl(join(home, '.claude/projects', folder.replace(/[^A-Za-z0-9]/g, '-'), 'c1.jsonl'), records);
const mention = (timestamp, id) => ({ type: 'assistant', timestamp, message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: `flucastr-handoff prepare ${id}` } }] } });
const claudeUse = (timestamp, id) => ({ type: 'assistant', timestamp, message: { id, model: 'claude-x',
  usage: { input_tokens: 1000, output_tokens: 500 }, content: [] } });
// Codex rollout whose session_meta cwd is the folder
const codexLog = (home, folder, records) => writeJsonl(join(home, '.codex/sessions/2026/12/22/rollout-1.jsonl'),
  [{ type: 'session_meta', timestamp: '2026-12-22T12:00:00Z', payload: { cwd: folder } }, ...records]);
const tokenCount = (timestamp, total) => ({ type: 'event_msg', timestamp, payload: { type: 'token_count',
  info: { total_token_usage: { total_tokens: total }, last_token_usage: { input_tokens: 1000, cached_input_tokens: 0, output_tokens: 500 } } } });
// Pi session of the folder
const piLog = (home, folder, records) => writeJsonl(join(home, '.pi/agent/sessions', `--${folder.slice(1).replaceAll('/', '-')}--`, 's1.jsonl'), records);
const piMessage = (timestamp, content = []) => ({ type: 'message', timestamp, message: { role: 'assistant', model: 'pi-x',
  usage: { input: 1000, output: 500, cacheRead: 0, cacheWrite: 0, cost: { total: 0.006 } }, content } });
const piMention = (id) => [{ type: 'toolCall', name: 'bash', arguments: { command: `flucastr-handoff prepare ${id}` } }];

test('a task with two handoffs in three tools shows its cost summed and accepted yes when [x] under ## Done', () => {
  const { folder, home } = project();
  writeText(join(folder, 'BACKLOG.md'), '# Backlog\n\n## Done\n\n- [x] B20 title\n');
  claudeLog(home, folder, [mention('2026-12-20T08:00:00Z', 'B20.1'),
    claudeUse('2026-12-20T09:00:00Z', 'c1'), claudeUse('2026-12-20T09:30:00Z', 'c2')]);
  codexLog(home, folder, [{ type: 'turn_context', timestamp: '2026-12-22T12:00:01Z', payload: { model: 'gpt-x' } },
    tokenCount('2026-12-22T12:00:03Z', 1100), tokenCount('2026-12-22T12:01:00Z', 1600)]);
  piLog(home, folder, [piMessage('2026-12-20T10:00:00Z', piMention('B20.1a')), piMessage('2026-12-20T10:05:00Z')]);
  const r = run(home, folder);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^task\s+handoffs\s+planner steps\s+planner tokens\s+builder tokens\s+cost\s+accepted$/m);
  assert.match(r.stdout, /^B20\s+2\s+6\s+\S+\s+\S+\s+0\.0360\s+yes$/m);
});

test('a task listed only in the archive under ## Done is accepted, and [x] under Done wins over [ ] elsewhere', () => {
  const { folder, home } = project();
  writeText(join(folder, 'BACKLOG.md'), '# Backlog\n\n## Should\n\n- [ ] B25 title\n');
  writeText(join(folder, 'docs/backlog-archive.md'), '# Archive\n\n## Done\n\n- [x] B21 old title\n- [x] B25 title\n');
  claudeLog(home, folder, [mention('2026-12-20T08:00:00Z', 'B21.1'), claudeUse('2026-12-20T09:00:00Z', 'c1'),
    mention('2026-12-20T10:00:00Z', 'B25.1'), claudeUse('2026-12-20T11:00:00Z', 'c2')]);
  const r = run(home, folder);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^B21\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+yes$/m);
  assert.match(r.stdout, /^B25\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+yes$/m);
});

test('a task listed as [ ] under ## Should, or under ## Won\'t, is accepted no', () => {
  const { folder, home } = project();
  writeText(join(folder, 'BACKLOG.md'), '# Backlog\n\n## Should\n\n- [ ] B22 title\n\n## Won\'t\n\n- [ ] B23 title\n- [x] B24 title\n');
  claudeLog(home, folder, [mention('2026-12-20T08:00:00Z', 'B22.1'), claudeUse('2026-12-20T09:00:00Z', 'c1'),
    mention('2026-12-20T10:00:00Z', 'B23.1'), claudeUse('2026-12-20T11:00:00Z', 'c2'),
    mention('2026-12-20T12:00:00Z', 'B24.1'), claudeUse('2026-12-20T13:00:00Z', 'c3')]);
  const r = run(home, folder);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^B22\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+no$/m);
  assert.match(r.stdout, /^B23\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+no$/m);
  assert.match(r.stdout, /^B24\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+no$/m);
});

test('a task only mentioned as a subtask, or with no backlog files, is accepted -', () => {
  const listed = project();
  writeText(join(listed.folder, 'BACKLOG.md'), '# Backlog\n\n## Done\n\n- [x] B30.2 subtask title\n');
  claudeLog(listed.home, listed.folder, [mention('2026-12-20T08:00:00Z', 'B30.2'), claudeUse('2026-12-20T09:00:00Z', 'c1')]);
  const subtask = run(listed.home, listed.folder);
  assert.equal(subtask.status, 0, subtask.stderr);
  assert.match(subtask.stdout, /^B30\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+-$/m);

  const bare = project();
  claudeLog(bare.home, bare.folder, [mention('2026-12-20T08:00:00Z', 'B31.1'), claudeUse('2026-12-20T09:00:00Z', 'c1')]);
  const none = run(bare.home, bare.folder);
  assert.equal(none.status, 0, none.stderr);
  assert.match(none.stdout, /^B31\s+1\s+1\s+\S+\s+\S+\s+0\.0060\s+-$/m);
});

test.after(() => rmSync(sandbox, { recursive: true, force: true }));
