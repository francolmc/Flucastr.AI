import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const hook = join(kit, 'hooks/turn-handover.mjs');
const extension = join(kit, 'extensions/turn-handover.ts');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b113-'));
const savedLimit = process.env.FLUCASTR_CONTEXT_WARN;
const setLimit = (value) => {
  if (value === undefined) delete process.env.FLUCASTR_CONTEXT_WARN;
  else process.env.FLUCASTR_CONTEXT_WARN = value;
};
const notice = (tokens) => `Flucastr: this session resends about ${Math.round(tokens / 1000)}k tokens on every step. When the current task closes, start a new session: the backlog and task sheet keep the state.`;
const transcript = (name, lines) => {
  const path = join(temp, name);
  writeFileSync(path, `${lines.join('\n')}\n`);
  return path;
};
const claude = (usage, extra = {}) => JSON.stringify({ type: 'assistant', message: { usage }, ...extra });

try {
  const { contextNotice, transcriptTokens, HANDOVER_MESSAGE } = await import(pathToFileURL(hook).href);

  // Limit: default 100000, env override, 0 disables, invalid value falls back to the default.
  setLimit(undefined);
  assert.equal(contextNotice(99999), undefined, 'under the default limit: no notice');
  assert.equal(contextNotice(100000), notice(100000), 'at the default limit: notice');
  assert.equal(contextNotice(123456), notice(123456), 'rounded to thousands');
  assert.equal(contextNotice(undefined), undefined, 'no token count: no notice');
  assert.equal(contextNotice(Number.NaN), undefined, 'NaN token count: no notice');
  setLimit('50000');
  assert.equal(contextNotice(49999), undefined);
  assert.equal(contextNotice(50000), notice(50000), 'env limit applies');
  setLimit('0');
  assert.equal(contextNotice(10 ** 9), undefined, '0 disables the notice');
  setLimit('abc');
  assert.equal(contextNotice(99999), undefined, 'invalid env value uses the default');
  assert.equal(contextNotice(100000), notice(100000));
  setLimit(undefined);

  // Transcript: Claude usage sums input, cache read and cache creation; sidechains and bad lines are skipped.
  assert.equal(transcriptTokens(transcript('claude.jsonl', [
    '{"type":"user","message":{}}',
    claude({ input_tokens: 10, cache_read_input_tokens: 20, cache_creation_input_tokens: 30 }),
    claude({ input_tokens: 999 }, { isSidechain: true }),
    '{not json',
  ])), 60, 'Claude usage of the last main assistant line');
  assert.equal(transcriptTokens(transcript('claude-none.jsonl', [claude({ output_tokens: 5 })])), undefined, 'Claude line without input usage');
  assert.equal(transcriptTokens(transcript('codex.jsonl', [
    '{"type":"event_msg","payload":{"type":"token_count","info":{"last_token_usage":{"input_tokens":4000}}}}',
    '{"type":"event_msg","payload":{"type":"token_count","info":{"last_token_usage":{"input_tokens":4321}}}}',
  ])), 4321, 'Codex last token_count');
  assert.equal(transcriptTokens(join(temp, 'missing.jsonl')), undefined, 'missing file: no tokens');
  assert.equal(transcriptTokens(undefined), undefined, 'no path: no tokens');
  assert.equal(transcriptTokens(transcript('empty.jsonl', ['{"type":"user"}'])), undefined, 'no usage: no tokens');

  // Only the last 512 KB are read: usage placed before that window is not seen.
  const windowed = transcript('windowed.jsonl', [claude({ input_tokens: 77 })]);
  appendFileSync(windowed, `${'{"type":"user","padding":"'}${'x'.repeat(600 * 1024)}"}\n`);
  assert.equal(transcriptTokens(windowed), undefined, 'usage outside the last 512 KB is ignored');

  // Stop hook: notice printed with the reply, block alone when the reply is sent back, notice only with stop_hook_active.
  const hookRun = (input, limit) => {
    const env = { ...process.env };
    delete env.FLUCASTR_CONTEXT_WARN;
    if (limit !== undefined) env.FLUCASTR_CONTEXT_WARN = limit;
    return spawnSync(process.execPath, [hook], { input: JSON.stringify(input), encoding: 'utf8', env });
  };
  const big = transcript('big.jsonl', [claude({ input_tokens: 5000, cache_read_input_tokens: 500 })]);
  const small = transcript('small.jsonl', [claude({ input_tokens: 5 })]);

  const ended = hookRun({ last_assistant_message: 'Done.\n✅ ok', transcript_path: big }, '1000');
  assert.equal(ended.status, 0, ended.stderr);
  assert.deepEqual(JSON.parse(ended.stdout), { systemMessage: notice(5500) }, 'reply may end: notice only');

  const sentBack = JSON.parse(hookRun({ last_assistant_message: 'Done.', transcript_path: big }, '1000').stdout);
  assert.deepEqual(sentBack, { decision: 'block', reason: HANDOVER_MESSAGE }, 'reply sent back: block only, no notice');

  const looping = JSON.parse(hookRun({ last_assistant_message: 'Done.', stop_hook_active: true, transcript_path: big }, '1000').stdout);
  assert.deepEqual(looping, { systemMessage: notice(5500) }, 'stop_hook_active: never blocks, notice still printed');

  assert.equal(hookRun({ last_assistant_message: 'Done.\n✅ ok', transcript_path: small }, '1000').stdout, '', 'under the limit: silent');
  assert.equal(hookRun({ last_assistant_message: 'Done.\n✅ ok', transcript_path: big }, '0').stdout, '', 'limit 0: silent');
  assert.equal(hookRun({ last_assistant_message: 'Done.\n✅ ok', transcript_path: big }).stdout, '', 'default limit 100000: silent for 5500 tokens');
  assert.equal(hookRun({ last_assistant_message: 'Done.\n✅ ok', transcript_path: join(temp, 'gone.jsonl') }, '1000').stdout, '', 'missing transcript: silent');

  // Pi (B173.4): no "start a new session" notice any more. Over the limit the extension asks for a save instead;
  // the compaction itself is checked in planner-context-pi.test.mjs.
  const { SAVE_MESSAGE } = await import(pathToFileURL(join(kit, 'hooks/planner-context.mjs')).href);
  setLimit('1000');
  const extensionModule = await import(pathToFileURL(extension).href);
  const handlers = new Map();
  extensionModule.default({ on: (event, handler) => handlers.set(event, handler) });
  const settle = handlers.get('agent_before_settle');
  const startAgent = handlers.get('before_agent_start');
  const contextWith = (...messages) => ({ contextMessages: messages });
  const assistant = (text) => ({ role: 'assistant', content: [{ type: 'text', text }] });
  const event = (text, outcome = 'completed') => ({ outcome, entries: [{ type: 'custom', customType: 'x' }], context: contextWith(assistant(text)) });
  const ctxWith = (tokens) => {
    const notices = [];
    const ctx = { hasUI: true, cwd: temp, ui: { notify: (message, level) => notices.push([message, level]) } };
    if (tokens !== undefined) ctx.getContextUsage = () => ({ tokens });
    return { ctx, notices };
  };

  await startAgent({}, {});
  const over = ctxWith(5000);
  const asked = await settle(event('Report.\n✅ Done.'), over.ctx);
  assert.equal(asked?.continue, true, 'over the limit: the save request is sent');
  assert.equal(asked.entries.at(-1).content, SAVE_MESSAGE);
  assert.deepEqual(over.notices, [], 'Pi shows no warning');

  const under = ctxWith(999);
  await startAgent({}, {});
  assert.equal(await settle(event('Report.\n✅ Done.'), under.ctx), undefined);
  assert.deepEqual(under.notices, [], 'under the limit: nothing');

  const noUsage = ctxWith(undefined);
  assert.equal(await settle(event('Report.\n✅ Done.'), noUsage.ctx), undefined, 'ctx without getContextUsage still works');
  assert.deepEqual(noUsage.notices, []);

  setLimit('0');
  await startAgent({}, {});
  const disabled = ctxWith(5000);
  assert.equal(await settle(event('Report.\n✅ Done.'), disabled.ctx), undefined);
  assert.deepEqual(disabled.notices, [], 'limit 0 disables it');

  console.log('B113 context notice checks passed');
} finally {
  setLimit(savedLimit);
  rmSync(temp, { recursive: true, force: true });
}
