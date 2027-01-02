// B173.2: the builder handover limit (pure logic), the Pi builder extension's turn_end request, and the launcher's env.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const logic = join(kit, 'hooks/builder-context.mjs');
const extension = join(kit, 'extensions/builder-write-guard.ts');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b173.2-'));
const savedCap = process.env.FLUCASTR_BUILDER_CONTEXT;
const savedId = process.env.FLUCASTR_BUILDER_ID;
const setCap = (value) => {
  if (value === undefined) delete process.env.FLUCASTR_BUILDER_CONTEXT;
  else process.env.FLUCASTR_BUILDER_CONTEXT = value;
};

try {
  const { builderContextLimit, builderHandoverDue, handoverRequest } = await import(pathToFileURL(logic).href);

  // Limit: the cap (default 100000) or 70% of the window, whichever is lower; 0 turns it off; a bad value uses the default.
  setCap(undefined);
  assert.equal(builderContextLimit(200000), 100000, 'window 200000: the cap is lower');
  assert.equal(builderContextLimit(100000), 70000, 'window 100000: 70% is lower');
  assert.equal(builderContextLimit(undefined), 100000, 'no window: the cap');
  setCap('50000');
  assert.equal(builderContextLimit(200000), 50000, 'env cap applies');
  setCap('0');
  assert.equal(builderContextLimit(200000), undefined, '0 turns the handover off');
  assert.equal(builderContextLimit(100000), undefined, '0 turns it off under the window limit too');
  setCap('abc');
  assert.equal(builderContextLimit(200000), 100000, 'invalid env value uses the default');
  setCap(undefined);

  // Due: a number at or over the limit; never without a count or without a limit.
  assert.equal(builderHandoverDue(69999, 70000), false, 'one token under: not due');
  assert.equal(builderHandoverDue(70000, 70000), true, 'at the limit: due');
  assert.equal(builderHandoverDue(null, 70000), false, 'null tokens: not due');
  assert.equal(builderHandoverDue(undefined, 70000), false, 'no tokens: not due');
  assert.equal(builderHandoverDue(500000, undefined), false, 'no limit: not due');

  // Request: names the report, the Status handover or completed choice, and stopping.
  const request = handoverRequest('B1.1');
  assert.ok(request.includes('docs/handoffs/B1.1.report.md'), 'names the report file');
  assert.ok(request.includes('**Status:** handover') && request.includes('**Status:** completed'), 'both statuses');
  assert.ok(request.includes('Then stop'), 'asks to stop');
  assert.ok(!handoverRequest(undefined).includes('docs/handoffs/'), 'no ID: no file name');

  // Pi extension: one request per session, only after a turn that ran tools, at the limit.
  const extensionModule = await import(pathToFileURL(extension));
  const register = (refuse = false) => {
    const handlers = new Map();
    const sent = [];
    extensionModule.default({
      on: (name, handler) => handlers.set(name, handler),
      sendMessage: (message, options) => {
        if (refuse) throw new Error('pi refused');
        sent.push({ message, options });
      },
    });
    return { turnEnd: handlers.get('turn_end'), toolCall: handlers.get('tool_call'), sent };
  };
  const ctxWith = (usage) => ({ cwd: temp, getContextUsage: usage === 'absent' ? undefined : () => usage });
  const ran = { toolResults: [{ toolName: 'edit' }] };
  const none = { toolResults: [] };

  const first = register();
  assert.equal(typeof first.turnEnd, 'function', 'registers turn_end');
  assert.equal(typeof first.toolCall, 'function', 'keeps tool_call');
  process.env.FLUCASTR_BUILDER_ID = 'B1.1';
  await first.turnEnd(ran, ctxWith({ tokens: 100000, contextWindow: 200000 }));
  assert.equal(first.sent.length, 1, 'at the cap: one message');
  assert.equal(first.sent[0].options.deliverAs, 'steer', 'steered');
  assert.equal(first.sent[0].message.display, false, 'not displayed');
  assert.ok(first.sent[0].message.content.includes('docs/handoffs/B1.1.report.md'), 'message names the report');
  await first.turnEnd(ran, ctxWith({ tokens: 150000, contextWindow: 200000 }));
  assert.equal(first.sent.length, 1, 'exactly one message per session');

  const window70 = register();
  await window70.turnEnd(ran, ctxWith({ tokens: 70000, contextWindow: 100000 }));
  assert.equal(window70.sent.length, 1, '70% of the window, when lower than the cap');

  const under = register();
  await under.turnEnd(ran, ctxWith({ tokens: 69999, contextWindow: 100000 }));
  await under.turnEnd(ran, ctxWith({ tokens: 99999, contextWindow: 200000 }));
  assert.equal(under.sent.length, 0, 'under both limits: none');

  const noTools = register();
  await noTools.turnEnd(none, ctxWith({ tokens: 150000, contextWindow: 200000 }));
  assert.equal(noTools.sent.length, 0, 'a turn without tools: none');

  const nullTokens = register();
  await nullTokens.turnEnd(ran, ctxWith({ tokens: null, contextWindow: 200000 }));
  assert.equal(nullTokens.sent.length, 0, 'null tokens: none');

  const noUsage = register();
  await noUsage.turnEnd(ran, ctxWith('absent'));
  assert.equal(noUsage.sent.length, 0, 'no getContextUsage: none');

  setCap('0');
  const off = register();
  await off.turnEnd(ran, ctxWith({ tokens: 150000, contextWindow: 200000 }));
  setCap(undefined);
  assert.equal(off.sent.length, 0, 'variable 0: none');

  // A refused sendMessage never reaches the builder as an error.
  const refused = register(true);
  await assert.doesNotReject(refused.turnEnd(ran, ctxWith({ tokens: 150000, contextWindow: 200000 })), 'a send error is swallowed');
  delete process.env.FLUCASTR_BUILDER_ID;

  // Launcher: the builder row's fifth column reaches claude and pi (planner and builder); a person's value wins; no column leaves it unset.
  const bin = join(temp, 'bin');
  mkdirSync(bin);
  const tools = ['claude', 'codex', 'pi'];
  for (const tool of tools) {
    const capture = join(temp, `${tool}-env.json`);
    writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ set: 'FLUCASTR_BUILDER_CONTEXT' in process.env, value: process.env.FLUCASTR_BUILDER_CONTEXT ?? null }));\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  const launch = (kitDir, tool, role, extraEnv = {}) => {
    const args = role === 'builder' ? [join(kitDir, 'bin/flucastr'), tool, 'builder', 'B1.1'] : [join(kitDir, 'bin/flucastr'), tool];
    const r = spawnSync('bash', args, { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp, ...extraEnv }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(readFileSync(join(temp, `${tool}-env.json`), 'utf8'));
  };
  const withConf = (name, rows) => {
    const copy = join(temp, name);
    cpSync(kit, copy, { recursive: true });
    writeFileSync(join(copy, 'models.conf'), rows);
    return copy;
  };
  for (const tool of ['claude', 'pi']) {
    assert.deepEqual(launch(kit, tool, 'builder'), { set: true, value: '100000' }, `${tool} builder: 100000`);
    assert.deepEqual(launch(kit, tool, 'planner'), { set: true, value: '100000' }, `${tool} planner: 100000`);
    assert.deepEqual(launch(kit, tool, 'builder', { FLUCASTR_BUILDER_CONTEXT: '5000' }), { set: true, value: '5000' }, `${tool}: person's 5000 wins`);
    assert.deepEqual(launch(kit, tool, 'builder', { FLUCASTR_BUILDER_CONTEXT: '0' }), { set: true, value: '0' }, `${tool}: person's 0 wins`);
  }
  assert.deepEqual(launch(kit, 'codex', 'builder'), { set: false, value: null }, 'codex builder row has no fifth column');
  const unset = withConf('unset', 'claude builder haiku high\npi builder gpt-6-luna high -\n');
  assert.deepEqual(launch(unset, 'claude', 'builder'), { set: false, value: null }, 'no fifth column leaves it unset');
  assert.deepEqual(launch(unset, 'pi', 'builder'), { set: false, value: null }, '"-" leaves it unset');
} finally {
  if (savedCap === undefined) delete process.env.FLUCASTR_BUILDER_CONTEXT;
  else process.env.FLUCASTR_BUILDER_CONTEXT = savedCap;
  if (savedId === undefined) delete process.env.FLUCASTR_BUILDER_ID;
  else process.env.FLUCASTR_BUILDER_ID = savedId;
  rmSync(temp, { recursive: true, force: true });
}
console.log('builder context: the Pi builder is asked once to hand over at the limit; the launcher passes the builder cap');
