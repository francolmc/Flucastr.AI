// B173.3: the Claude Code builder handover. The PostToolUse hook (hooks/builder-context.mjs) asks each builder once at
// the cap, and the launcher's --settings run that hook for the planner and the builder.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const hook = join(kit, 'hooks/builder-context.mjs');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b173.3-'));
const markers = join(temp, 'markers');
const transcripts = join(temp, 'transcripts');
const SESSION = 'session-b173-3';
const parent = join(transcripts, `${SESSION}.jsonl`);
const manual = join(transcripts, 'manual.jsonl');
const subagentDir = join(transcripts, SESSION, 'subagents');
const REQUEST = 'Write the handoff report now';

// A last-assistant line with `total` tokens, split over input, cache read and cache creation.
const usage = (total) => ({ input_tokens: total - 20, cache_read_input_tokens: 10, cache_creation_input_tokens: 10 });
const line = (tokens, sidechain) => JSON.stringify({ type: 'assistant', isSidechain: sidechain, message: { usage: tokens } }) + '\n';
const writeSubagent = (agentId, lines) => {
  mkdirSync(subagentDir, { recursive: true });
  writeFileSync(join(subagentDir, `agent-${agentId}.jsonl`), lines.join(''));
};
const envWith = (extra = {}) => {
  const env = { PATH: process.env.PATH, HOME: temp, TMPDIR: markers, FLUCASTR_BUILDER_CONTEXT: '100000' };
  for (const [key, value] of Object.entries(extra)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
  return env;
};
const run = (event, extra = {}) => {
  const input = typeof event === 'string' ? event : JSON.stringify(event);
  const r = spawnSync('node', [hook], { input, env: envWith(extra), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() === '' ? undefined : JSON.parse(r.stdout);
};
const subEvent = (agentId, extra = {}) => ({
  hook_event_name: 'PostToolUse',
  session_id: SESSION,
  transcript_path: parent,
  agent_type: 'flucastr-builder',
  agent_id: agentId,
  tool_name: 'Read',
  ...extra,
});
const assertRequest = (out, text) => {
  assert.ok(out, 'a request is printed');
  assert.equal(out.hookSpecificOutput.hookEventName, 'PostToolUse');
  assert.ok(out.hookSpecificOutput.additionalContext.includes(REQUEST), 'the request is the handover message');
  if (text) assert.ok(out.hookSpecificOutput.additionalContext.includes(text), `request names ${text}`);
};

try {
  mkdirSync(markers);
  mkdirSync(transcripts);
  // The planner's own transcript is far over the cap: a subagent must be measured in its own file, never this one.
  writeFileSync(parent, line(usage(150000), false));

  // Subagent at the cap: asked once per session and agent (marker under the temp folder).
  writeSubagent('a1', [line(usage(60000), true), line(usage(100000), true)]);
  assertRequest(run(subEvent('a1')));
  assert.ok(readdirSync(markers).some((name) => name.startsWith('flucastr-builder-handover-')), 'the marker is written');
  assert.equal(run(subEvent('a1')), undefined, 'the same agent is not asked twice');

  // The retry builder counts too; a subagent under the cap is not asked.
  writeSubagent('a2', [line(usage(99999), true)]);
  assert.equal(run(subEvent('a2')), undefined, 'one token under the cap: none');
  writeSubagent('a3', [line(usage(100000), true)]);
  assertRequest(run(subEvent('a3', { agent_type: 'flucastr-builder-retry' })));

  // The last assistant usage counts, and the parent's transcript is never measured for a subagent.
  writeSubagent('a4', [line(usage(150000), true), line(usage(10), true)]);
  assert.equal(run(subEvent('a4')), undefined, 'the last usage is under the cap');
  writeSubagent('a5', [line(usage(10), true)]);
  assert.equal(run(subEvent('a5')), undefined, 'the parent is over the cap, the subagent is not');

  // Input, cache read and cache creation all count.
  writeSubagent('a6', [line({ input_tokens: 1, cache_read_input_tokens: 99998 }, true)]);
  assert.equal(run(subEvent('a6')), undefined, 'cache read counted: 99999 is under');
  writeSubagent('a7', [line({ input_tokens: 1, cache_creation_input_tokens: 99999 }, true)]);
  assertRequest(run(subEvent('a7')), undefined);

  // transcript_path can be the subagent file itself.
  writeSubagent('a8', [line(usage(100000), true)]);
  assertRequest(run(subEvent('a8', { transcript_path: join(subagentDir, 'agent-a8.jsonl') })));

  // Other subagent types, a missing transcript, no agent_id, a cap of 0 and bad input print nothing.
  writeSubagent('a9', [line(usage(100000), true)]);
  assert.equal(run(subEvent('a9', { agent_type: 'Explore' })), undefined, 'another subagent type: none');
  assert.equal(run(subEvent('missing')), undefined, 'a missing transcript: none');
  assert.equal(run(subEvent('a9', { agent_id: undefined })), undefined, 'no agent_id: none');
  assert.equal(run(subEvent('a9'), { FLUCASTR_BUILDER_CONTEXT: '0' }), undefined, 'cap 0: none');
  assert.equal(run('not json'), undefined, 'bad input: none');
  assert.equal(run(''), undefined, 'empty input: none');
  assert.equal(run('null'), undefined, 'null input: none');

  // The planner (no agent_type, no builder ID) prints nothing, even over the cap.
  assert.equal(run({ hook_event_name: 'PostToolUse', session_id: SESSION, transcript_path: parent }), undefined, 'the planner: none');

  // A manually launched builder is asked about its own transcript.
  writeFileSync(manual, line(usage(100000), false));
  const manualEvent = { hook_event_name: 'PostToolUse', session_id: 'manual-1', transcript_path: manual };
  assertRequest(run(manualEvent, { FLUCASTR_BUILDER_ID: 'B1.1' }), 'docs/handoffs/B1.1.report.md');
  assert.equal(run(manualEvent, { FLUCASTR_BUILDER_ID: 'B1.1' }), undefined, 'the manual builder is asked once');
  writeFileSync(manual, line(usage(99999), false));
  assert.equal(run({ ...manualEvent, session_id: 'manual-2' }, { FLUCASTR_BUILDER_ID: 'B1.1' }), undefined, 'manual under the cap: none');
  writeFileSync(manual, line(usage(100000), false));
  assert.equal(run(manualEvent), undefined, 'no FLUCASTR_BUILDER_ID and no agent_type: none');

  // Launcher: the planner and the builder get the PostToolUse hook beside the unchanged hooks.
  const bin = join(temp, 'bin');
  mkdirSync(bin);
  const capture = join(temp, 'claude-args.json');
  writeFileSync(join(bin, 'claude'), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
  chmodSync(join(bin, 'claude'), 0o755);
  const launchClaude = (role, id) => {
    const args = role === 'builder' ? [join(kit, 'bin/flucastr'), 'claude', 'builder', id] : [join(kit, 'bin/flucastr'), 'claude'];
    const r = spawnSync('bash', args, { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const argv = JSON.parse(readFileSync(capture, 'utf8'));
    const index = argv.indexOf('--settings');
    assert.notEqual(index, -1, 'claude receives --settings');
    return JSON.parse(argv[index + 1]);
  };
  const postCommand = (settings) => {
    assert.equal(settings.hooks.PostToolUse.length, 1, 'one PostToolUse entry');
    const entry = settings.hooks.PostToolUse[0];
    assert.equal(entry.hooks.length, 1);
    assert.equal(entry.hooks[0].type, 'command');
    assert.match(entry.hooks[0].command, /^node .*builder-context\.mjs$/, 'PostToolUse runs builder-context.mjs');
    return entry.hooks[0].command;
  };

  const planner = launchClaude('planner');
  assert.deepEqual(Object.keys(planner.hooks).sort(), ['PostToolUse', 'PreCompact', 'PreToolUse', 'Stop'], 'planner hook events (B173.5 adds PreCompact)');
  assert.equal(planner.hooks.PreToolUse.length, 2, 'planner PreToolUse unchanged');
  assert.equal(planner.hooks.PreToolUse[0].matcher, '*');
  assert.match(planner.hooks.PreToolUse[0].hooks[0].command, /claude-planner-guard\.mjs$/);
  assert.equal(planner.hooks.PreToolUse[1].matcher, 'Edit|MultiEdit|Write|NotebookEdit');
  assert.match(planner.hooks.PreToolUse[1].hooks[0].command, /builder-write-guard\.mjs' --subagent$|builder-write-guard\.mjs --subagent$/);
  assert.equal(planner.hooks.Stop.length, 1, 'planner Stop unchanged');
  assert.match(planner.hooks.Stop[0].hooks[0].command, /turn-handover\.mjs --claude$/);

  const builder = launchClaude('builder', 'B1.1');
  assert.deepEqual(Object.keys(builder.hooks).sort(), ['PostToolUse', 'PreToolUse'], 'builder hook events');
  assert.equal(builder.hooks.PreToolUse.length, 1, 'builder PreToolUse unchanged');
  assert.equal(builder.hooks.PreToolUse[0].matcher, 'Edit|MultiEdit|Write|NotebookEdit');
  assert.match(builder.hooks.PreToolUse[0].hooks[0].command, /builder-write-guard\.mjs$/);

  // The configured commands run the hook: a planner-launched builder subagent is asked, a manual builder is asked by its ID.
  const runCommand = (command, event, extra) => {
    const r = spawnSync('/bin/sh', ['-c', command], { input: JSON.stringify(event), env: envWith(extra), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim() === '' ? undefined : JSON.parse(r.stdout);
  };
  writeSubagent('e1', [line(usage(100000), true)]);
  assertRequest(runCommand(postCommand(planner), subEvent('e1')));
  assertRequest(runCommand(postCommand(builder), { ...manualEvent, session_id: 'manual-3' }, { FLUCASTR_BUILDER_ID: 'B1.1' }), 'docs/handoffs/B1.1.report.md');
  assert.equal(existsSync(join(kit, 'hooks/builder-context.mjs')), true, 'the hook is in the kit');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('builder context (Claude Code): the builder is asked once at the cap through the PostToolUse hook, and the launcher wires it');
