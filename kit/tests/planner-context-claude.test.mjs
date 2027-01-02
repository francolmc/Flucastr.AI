// B173.5: Claude Code compacts the planner at the limit, asks it to save at 70% of the limit, and gives the compaction its instructions.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const launcher = join(kit, 'bin/flucastr');
const codexHook = join(kit, 'hooks/turn-handover.mjs');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-planner-claude-'));
const { HANDOVER_MESSAGE, CLAUDE_SAVE_MESSAGE } = await import(pathToFileURL(codexHook).href);
const { COMPACT_INSTRUCTIONS } = await import(pathToFileURL(join(kit, 'hooks/planner-context.mjs')).href);

try {
  // Fake tools record the Claude compaction variables and the arguments they receive.
  const bin = join(temp, 'bin');
  mkdirSync(bin);
  for (const tool of ['claude', 'codex', 'pi']) {
    const capture = join(temp, `${tool}-capture.json`);
    writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ pct: process.env.CLAUDE_AUTOCOMPACT_PCT_OVERRIDE ?? null, window: process.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW ?? null, args: process.argv.slice(2) }));\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  const launch = (args, extraEnv = {}) => {
    const r = spawnSync('bash', [launcher, ...args], { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp, ...extraEnv }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(readFileSync(join(temp, `${args[0]}-capture.json`), 'utf8'));
  };

  // Launch: the planner row 150000 gives the window 250000 (150000 / 0.6); the person's values win; limit 0 gives neither.
  const planner = launch(['claude']);
  assert.equal(planner.pct, '60', 'Claude planner: autocompact at 60%');
  assert.equal(planner.window, '250000', '150000 gives 250000');
  assert.equal(launch(['claude'], { FLUCASTR_CONTEXT_WARN: '5000' }).window, '100000', 'the window is never under 100000');
  assert.equal(launch(['claude'], { FLUCASTR_CONTEXT_WARN: '300000' }).window, '500000', 'the person\'s limit gives its own window');
  const personal = launch(['claude'], { CLAUDE_AUTOCOMPACT_PCT_OVERRIDE: '40', CLAUDE_CODE_AUTO_COMPACT_WINDOW: '777777' });
  assert.equal(personal.pct, '40', 'the person\'s autocompact percentage wins');
  assert.equal(personal.window, '777777', 'the person\'s window wins');
  const off = launch(['claude'], { FLUCASTR_CONTEXT_WARN: '0' });
  assert.deepEqual([off.pct, off.window], [null, null], 'limit 0: neither variable');
  const builder = launch(['claude', 'builder', 'B1.1']);
  assert.deepEqual([builder.pct, builder.window], [null, null], 'a builder gets neither variable');
  const codex = launch(['codex']);
  assert.deepEqual([codex.pct, codex.window], [null, null], 'Codex gets neither variable');
  const pi = launch(['pi']);
  assert.deepEqual([pi.pct, pi.window], [null, null], 'Pi gets neither variable');

  // Settings of the Claude planner: a PreCompact hook that prints the instructions, and a Stop command marked --claude.
  const settings = JSON.parse(planner.args[planner.args.indexOf('--settings') + 1]);
  const compactHook = settings.hooks.PreCompact[0].hooks[0];
  assert.equal(compactHook.type, 'command');
  const shell = (command, input, extraEnv = {}) => spawnSync('sh', ['-c', command], {
    input: JSON.stringify(input),
    encoding: 'utf8',
    env: { PATH: process.env.PATH, TMPDIR: temp, ...extraEnv },
  });

  const pre = shell(compactHook.command, { hook_event_name: 'PreCompact', trigger: 'auto', session_id: randomUUID() });
  assert.equal(pre.status, 0, pre.stderr);
  assert.equal(pre.stdout, COMPACT_INSTRUCTIONS, 'PreCompact prints the compaction instructions');
  assert.match(COMPACT_INSTRUCTIONS, /decisions made/);

  const stop = settings.hooks.Stop[0].hooks[0].command;
  assert.match(stop, / --claude$/, 'the Claude Stop command carries --claude');
  // Warn limit 1000: the save request is due from 700 tokens (70%), the compaction notice from 1000.
  const transcript = (tokens) => {
    const path = join(temp, `transcript-${randomUUID()}.jsonl`);
    writeFileSync(path, `${JSON.stringify({ type: 'assistant', message: { usage: { input_tokens: tokens } } })}\n`);
    return path;
  };
  const stopRun = (command, input, warn = '1000') => {
    const r = shell(command, input, { FLUCASTR_CONTEXT_WARN: warn });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout === '' ? undefined : JSON.parse(r.stdout);
  };
  const turn = (session, tokens, message = 'Done.\n✅ ok', extra = {}) => ({
    session_id: session,
    transcript_path: transcript(tokens),
    last_assistant_message: message,
    ...extra,
  });

  // Blocked once per session at 70%; re-armed by a measure under that point.
  const first = randomUUID();
  assert.equal(stopRun(stop, turn(first, 699)), undefined, 'under 70%: no save request');
  assert.deepEqual(stopRun(stop, turn(first, 700)), { decision: 'block', reason: CLAUDE_SAVE_MESSAGE }, 'at 70%: save request');
  assert.equal(stopRun(stop, turn(first, 800)), undefined, 'asked once per session');
  assert.equal(stopRun(stop, turn(first, 650)), undefined, 'a measure under 70% re-arms');
  assert.deepEqual(stopRun(stop, turn(first, 700)), { decision: 'block', reason: CLAUDE_SAVE_MESSAGE }, 'asked again after the re-arm');
  assert.match(CLAUDE_SAVE_MESSAGE, /save the decisions, the state and the pending items/);
  assert.doesNotMatch(CLAUDE_SAVE_MESSAGE, /when the run ends|end of the run/, 'compaction is not tied to the end of the run');

  // stop_hook_active: never asked, and not remembered as asked.
  const looping = randomUUID();
  assert.equal(stopRun(stop, turn(looping, 800, 'Done.', { stop_hook_active: true })), undefined, 'stop_hook_active: no request');
  assert.deepEqual(stopRun(stop, turn(looping, 800)), { decision: 'block', reason: CLAUDE_SAVE_MESSAGE }, 'the request still comes after a looping stop');

  // The handover line has priority: a reply without it is sent back with the handover message, and no request is recorded.
  const handover = randomUUID();
  assert.deepEqual(stopRun(stop, turn(handover, 800, 'Done.')), { decision: 'block', reason: HANDOVER_MESSAGE }, 'handover line first');
  assert.deepEqual(stopRun(stop, turn(handover, 800)), { decision: 'block', reason: CLAUDE_SAVE_MESSAGE }, 'the request follows once the handover line is there');

  // Limit 0: never asked; the notice is off too.
  assert.equal(stopRun(stop, turn(randomUUID(), 10 ** 6), '0'), undefined, 'limit 0: no request');

  // The Claude notice says compaction, not a new session; stop_hook_active still gets it.
  const noticed = stopRun(stop, turn(randomUUID(), 1000, 'Done.\n✅ ok', { stop_hook_active: true }));
  assert.match(noticed.systemMessage, /will be compacted/, 'Claude notice at the limit');
  assert.doesNotMatch(noticed.systemMessage, /start a new session/);

  // Codex keeps its notice and never gets the request: its Stop command has no --claude.
  const codexStop = (tokens, message = 'Done.\n✅ ok') => {
    const r = shell(`node ${codexHook}`, turn(randomUUID(), tokens, message), { FLUCASTR_CONTEXT_WARN: '1000' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout === '' ? undefined : JSON.parse(r.stdout);
  };
  assert.equal(codexStop(800), undefined, 'Codex: no save request at 70%');
  assert.match(codexStop(1000).systemMessage, /start a new session/, 'Codex keeps the start-a-new-session notice');

  console.log('planner context (Claude Code): launch variables, PreCompact instructions and the save request at 70% checked');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
