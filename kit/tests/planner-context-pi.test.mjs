import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const extension = join(kit, 'extensions/turn-handover.ts');
const { HANDOVER_MESSAGE } = await import(pathToFileURL(join(kit, 'hooks/turn-handover.mjs')).href);
const {
  CLOSE_COMPACT_TOKENS,
  COMPACT_INSTRUCTIONS,
  SAVE_MESSAGE,
  compactFailedNotice,
  compactLimit,
  compactingNotice,
} = await import(pathToFileURL(join(kit, 'hooks/planner-context.mjs')).href);
const savedLimit = process.env.FLUCASTR_CONTEXT_WARN;
const setLimit = (value) => {
  if (value === undefined) delete process.env.FLUCASTR_CONTEXT_WARN;
  else process.env.FLUCASTR_CONTEXT_WARN = value;
};

// A fake Pi session: the extension registered on a fake pi, a context whose usage the test changes, and recorded compact calls.
async function session({ tokens = 100000, contextWindow, hasUI = true, failWith } = {}) {
  const extensionModule = await import(pathToFileURL(extension).href);
  const handlers = new Map();
  const subagentHandlers = new Map();
  extensionModule.default({
    on: (name, handler) => handlers.set(name, handler),
    events: { on: (name, handler) => subagentHandlers.set(name, handler) },
  });
  const usage = { tokens, contextWindow };
  const notices = [];
  const compacts = [];
  const ctx = {
    hasUI,
    getContextUsage: () => usage,
    ui: { notify: (message, level) => notices.push([message, level]) },
    compact: (options) => {
      compacts.push(options);
      if (failWith !== undefined) options.onError(new Error(failWith));
    },
  };
  const assistant = (text) => ({ role: 'assistant', content: [{ type: 'text', text }] });
  const event = (text, outcome = 'completed') => ({ outcome, entries: [], context: { contextMessages: [assistant(text)] } });
  const sent = (result) => result?.entries.at(-1).content;
  return {
    usage,
    notices,
    compacts,
    ctx,
    startAgent: () => handlers.get('before_agent_start')({}, ctx),
    before: (text, outcome) => handlers.get('agent_before_settle')(event(text, outcome), ctx),
    settled: (outcome = 'completed') => handlers.get('agent_settled')({ type: 'agent_settled', aborted: outcome === 'aborted' }, ctx),
    toolResult: (input, isError = false) => handlers.get('tool_result')({ toolName: 'bash', input: { command: input }, isError }),
    subagentStart: (id) => subagentHandlers.get('subagent:async-started')({ id }),
    subagentDone: (id) => subagentHandlers.get('subagent:async-complete')({ id }),
    sent,
  };
}

try {
  // Limit: the lower of FLUCASTR_CONTEXT_WARN (default 100000) and 60% of the context window; 0 is off.
  setLimit(undefined);
  assert.equal(compactLimit(undefined), 100000, 'no window: the default token limit');
  assert.equal(compactLimit(100000), 60000, '60% of a smaller window is lower');
  assert.equal(compactLimit(1000000), 100000, 'the token limit is lower for a large window');
  setLimit('50000');
  assert.equal(compactLimit(200000), 50000);
  setLimit('0');
  assert.equal(compactLimit(200000), undefined, 'limit 0 turns compaction off');
  setLimit(undefined);

  // Over the limit: one save request at agent_before_settle, then one compaction at the next agent_settled.
  let s = await session({ tokens: 100000 });
  await s.startAgent();
  const saved = await s.before('Report.\n✅ Done.');
  assert.equal(saved?.continue, true, 'the run continues once');
  assert.equal(s.sent(saved), SAVE_MESSAGE, 'the save request asks for decisions, state and pending items');
  assert.match(SAVE_MESSAGE, /decisions, the state and the pending items/);
  assert.equal(await s.before('Saved.\n✅ Saved the state.'), undefined, 'the save is asked once');
  await s.settled();
  assert.equal(s.compacts.length, 1, 'ctx.compact runs once at the next settle');
  assert.equal(s.compacts[0].customInstructions, COMPACT_INSTRUCTIONS);
  assert.equal(s.compacts[0].customInstructions.includes('decisions'), true);
  assert.equal(typeof s.compacts[0].onComplete, 'function');
  assert.equal(typeof s.compacts[0].onError, 'function');
  assert.deepEqual(s.notices, [[compactingNotice(), 'info']], 'a short notice that it is compacting');
  await s.settled();
  assert.equal(s.compacts.length, 1, 'no second compaction');
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'still over the limit: not asked again');
  s.usage.tokens = 1000;
  await s.before('Report.\n✅ Done.');
  s.usage.tokens = 100000;
  assert.equal(s.sent(await s.before('Report.\n✅ Done.')), SAVE_MESSAGE, 'a measure under the limit re-arms the save');

  // The handover line is still checked after the save request.
  s = await session({ tokens: 100000 });
  await s.startAgent();
  assert.equal(s.sent(await s.before('Report with evidence.')), HANDOVER_MESSAGE, 'missing handover first');
  assert.equal(s.sent(await s.before('Report.\n✅ ok')), SAVE_MESSAGE, 'then the save request');
  assert.equal(s.sent(await s.before('Saved.')), HANDOVER_MESSAGE, 'the save reply without a handover line is sent back');
  assert.equal(await s.before('Saved.\n✅ Done.'), undefined);
  await s.settled();
  assert.equal(s.compacts.length, 1, 'compacted after the handover check');

  // Failure: onError produces a short notice; the session is not compacted again until under the limit.
  s = await session({ tokens: 100000, failWith: 'boom' });
  await s.startAgent();
  await s.before('Report.\n✅ Done.');
  await s.settled();
  assert.deepEqual(s.notices.at(-1), [compactFailedNotice('boom'), 'warning'], 'a failed compaction says so');

  // Nothing happens: under the limit, limit 0, null tokens, no UI, an aborted run, background subagents running.
  s = await session({ tokens: 59999, contextWindow: 100000 });
  await s.startAgent();
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'under 60% of the window');
  await s.settled();
  assert.equal(s.compacts.length, 0);

  setLimit('0');
  s = await session({ tokens: 10 ** 7 });
  await s.startAgent();
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'limit 0');
  await s.settled();
  assert.equal(s.compacts.length, 0);
  setLimit(undefined);

  s = await session({ tokens: null });
  await s.startAgent();
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'null tokens');
  await s.settled();
  assert.equal(s.compacts.length, 0);

  s = await session({ tokens: 100000, hasUI: false });
  await s.startAgent();
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'no UI');
  await s.settled();
  assert.equal(s.compacts.length, 0);

  s = await session({ tokens: 100000 });
  await s.startAgent();
  assert.equal(await s.before('Report.\n✅ Done.', 'aborted'), undefined, 'aborted run');
  await s.settled('aborted');
  assert.equal(s.compacts.length, 0, 'an aborted run is not compacted');

  // Cancelled after the save request: the settle says `aborted`, so nothing is compacted.
  s = await session({ tokens: 100000 });
  await s.startAgent();
  assert.equal(s.sent(await s.before('Report.\n✅ Done.')), SAVE_MESSAGE);
  await s.settled('aborted');
  assert.equal(s.compacts.length, 0, 'cancelled during the save: no compaction');

  s = await session({ tokens: 100000 });
  await s.startAgent();
  s.subagentStart('r1');
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'background subagent running: no save');
  await s.settled();
  assert.equal(s.compacts.length, 0);
  s.subagentDone('r1');
  assert.equal(s.sent(await s.before('Report.\n✅ Done.')), SAVE_MESSAGE, 'once no subagent runs, the save is asked');

  // Closing a task: a successful `flucastr-handoff close` at 40000 tokens compacts at the settle, without the save request.
  assert.equal(CLOSE_COMPACT_TOKENS, 40000);
  s = await session({ tokens: 40000 });
  await s.startAgent();
  s.toolResult('bin/flucastr-handoff close B173');
  assert.equal(await s.before('Report.\n✅ Done.'), undefined, 'no save request when closing');
  await s.settled();
  assert.equal(s.compacts.length, 1, 'closing compacts at the settle');
  assert.equal(s.compacts[0].customInstructions, COMPACT_INSTRUCTIONS);

  s = await session({ tokens: 40000 });
  await s.startAgent();
  s.toolResult('bin/flucastr-handoff close B173', true);
  await s.before('Report.\n✅ Done.');
  await s.settled();
  assert.equal(s.compacts.length, 0, 'a failed close does not compact');

  s = await session({ tokens: 39999 });
  await s.startAgent();
  s.toolResult('bin/flucastr-handoff close B173');
  await s.before('Report.\n✅ Done.');
  await s.settled();
  assert.equal(s.compacts.length, 0, 'under 40000 tokens a close does not compact');

  s = await session({ tokens: 50000 });
  await s.startAgent();
  s.toolResult('bin/flucastr-handoff list');
  await s.before('Report.\n✅ Done.');
  await s.settled();
  assert.equal(s.compacts.length, 0, 'another command does not compact');

  // After a compaction, later settles over the limit do not compact again until a measure under the limit.
  s = await session({ tokens: 100000 });
  await s.startAgent();
  await s.before('Report.\n✅ Done.');
  await s.settled();
  s.toolResult('bin/flucastr-handoff close B173');
  await s.before('Report.\n✅ Done.');
  await s.settled();
  assert.equal(s.compacts.length, 1, 'compacted already: a close over the limit is not compacted again');

  setLimit(undefined);
  console.log('B173.4 Pi planner compaction checks passed');
} finally {
  setLimit(savedLimit);
}
