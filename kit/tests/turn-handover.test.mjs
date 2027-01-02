import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const hook = join(kit, 'hooks/turn-handover.mjs');
const extension = join(kit, 'extensions/turn-handover.ts');
const launcher = join(kit, 'bin/flucastr');
const MESSAGE = 'Flucastr: your turn ends without a handover. If work remains that you can do now, do it instead of announcing it. Otherwise end your reply with one last line, in the person\'s language: "✅ <finished; what the person must do, or nothing>", "❓ <one question with your recommendation>", or "⏳ <what is still running>".';
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b102-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
try {
  // Shared rule: the last non-empty line, after leading > * _ # - and spaces, must start with a marker.
  const { handoverMissing, HANDOVER_MESSAGE, NOTHING_RUNNING_MESSAGE } = await import(pathToFileURL(hook));
  assert.equal(HANDOVER_MESSAGE, MESSAGE);
  assert.equal(NOTHING_RUNNING_MESSAGE, 'Flucastr: your reply ends with ⏳ but nothing is running. ⏳ is only for work running now that will call you back. If approved work remains that you can do now, do it. If it is blocked or waits on the person, end with "❓ <one question with your recommendation>".');
  assert.equal(handoverMissing('Done.\n✅ Nothing else to do.'), false);
  assert.equal(handoverMissing('Done.\n\n  > **❓ Should I continue with B2?**\n\n'), false);
  assert.equal(handoverMissing('- ✅ finished'), false);
  assert.equal(handoverMissing('Waiting.\n⏳ builder running', undefined), false, 'Codex and Pi have no background list');
  assert.equal(handoverMissing('Waiting.\n⏳ builder running', ['task-1']), false);
  assert.equal(handoverMissing('Waiting.\n⏳ builder running', []), true, 'empty background list makes ⏳ invalid');
  assert.equal(handoverMissing('✅ finished\nThe rest of the report.'), true, 'marker must be on the last line');
  assert.equal(handoverMissing('Evidence is attached.'), true);
  assert.equal(handoverMissing(''), true);
  assert.equal(handoverMissing(undefined), true);

  // Stop hook: stdin JSON in, block decision out, exit 0 in every case.
  const invoke = (input) => run(process.execPath, [hook], { input: typeof input === 'string' ? input : JSON.stringify(input) });
  const blocked = invoke({ last_assistant_message: 'Done.', stop_hook_active: false, background_tasks: [] });
  assert.equal(blocked.status, 0, blocked.stderr);
  assert.deepEqual(JSON.parse(blocked.stdout), { decision: 'block', reason: MESSAGE });
  assert.equal(invoke({ last_assistant_message: 'Done.\n✅ ok' }).stdout, '');
  assert.equal(invoke({ last_assistant_message: 'Done.', stop_hook_active: true }).stdout, '', 'stop_hook_active must not loop');
  assert.equal(invoke({ last_assistant_message: 'Waiting.\n⏳ builder', background_tasks: [] }).status, 0);
  assert.deepEqual(JSON.parse(invoke({ last_assistant_message: 'Waiting.\n⏳ builder', background_tasks: [] }).stdout).decision, 'block');
  assert.deepEqual(JSON.parse(invoke({ last_assistant_message: 'Waiting.\n⏳ x', background_tasks: [] }).stdout), { decision: 'block', reason: NOTHING_RUNNING_MESSAGE }, 'B141.1: ⏳ with nothing running');
  assert.equal(invoke({ last_assistant_message: 'Waiting.\n⏳ builder', background_tasks: ['x'] }).stdout, '');
  assert.equal(invoke({ stop_hook_active: false }).stdout, '', 'no message: no output');
  assert.equal(invoke({ last_assistant_message: '  \n ' }).stdout, '', 'blank message: no output');
  assert.equal(invoke('{not json').stdout, '');
  assert.equal(invoke('{not json').status, 0);

  // Pi extension: registers agent_before_settle, insists once per agent start, only with a UI.
  const extensionModule = await import(pathToFileURL(extension));
  const handlers = new Map();
  extensionModule.default({ on: (event, handler) => handlers.set(event, handler) });
  const settle = handlers.get('agent_before_settle');
  const startAgent = handlers.get('before_agent_start');
  assert.equal(typeof settle, 'function', 'extension should register agent_before_settle');
  assert.equal(typeof startAgent, 'function', 'extension should register before_agent_start');
  const contextWith = (...messages) => ({ contextMessages: messages });
  const assistant = (...texts) => ({ role: 'assistant', content: texts.map((text) => ({ type: 'text', text })) });
  const event = (context, outcome = 'completed') => ({ outcome, entries: [{ type: 'custom', customType: 'x' }], context });
  const ui = { hasUI: true };
  const noUi = { hasUI: false };
  const missing = event(contextWith({ role: 'user', content: 'hi' }, assistant('Report with evidence.')));
  const result = await settle(missing, ui);
  assert.equal(result.continue, true);
  assert.equal(result.entries.length, 2);
  assert.deepEqual(result.entries[0], missing.entries[0], 'existing entries are kept first');
  assert.deepEqual(result.entries[1], { type: 'custom_message', customType: 'flucastr-turn-handover', content: MESSAGE, display: false });
  assert.equal(await settle(missing, ui), undefined, 'insists only once until the next agent start');
  await startAgent({}, ui);
  assert.equal((await settle(missing, ui))?.continue, true, 'a new agent start re-arms the check');
  await startAgent({}, ui);
  assert.equal(await settle(event(contextWith(assistant('Report.\n✅ Done.'))), ui), undefined);
  assert.equal(await settle(event(contextWith(assistant('Report.\n❓ Next?'))), ui), undefined);
  const pendingPi = await settle(event(contextWith(assistant('Working.\n⏳ builder'))), ui);
  assert.equal(pendingPi?.entries.at(-1).content, NOTHING_RUNNING_MESSAGE, 'B141.1: Pi ⏳ with no running subagent gets NOTHING_RUNNING_MESSAGE');
  await startAgent({}, ui);
  assert.equal(await settle(event(contextWith(assistant('Report with evidence.'))), noUi), undefined, 'no UI: nothing');
  assert.equal(await settle(event(contextWith(assistant('Report with evidence.')), 'aborted'), ui), undefined, 'aborted: nothing');
  assert.equal(await settle(event(undefined), ui), undefined, 'no context: nothing');
  assert.equal((await settle(event(contextWith(assistant('First line', ' second ✅ no'))), ui))?.continue, true, 'the last text blocks form the reply');

  await startAgent({}, ui);
  const trailing = contextWith(assistant('Report with evidence.'), { role: 'toolResult', content: [{ type: 'text', text: '✅ tool output' }] });
  assert.equal((await settle(event(trailing), ui))?.continue, true, 'only assistant messages count as the reply');

  // B141.1: pi.events tracks background subagents. A ⏳ is valid only while one runs.
  const subagentHandlers = new Map();
  const subagentEvents = new Map();
  extensionModule.default({
    on: (name, handler) => subagentHandlers.set(name, handler),
    events: { on: (name, handler) => subagentEvents.set(name, handler) },
  });
  const settleSub = subagentHandlers.get('agent_before_settle');
  const startSub = subagentHandlers.get('before_agent_start');
  const pendingSub = event(contextWith(assistant('Waiting.\n⏳ x')));
  const sentSub = (result) => result?.entries.at(-1).content;
  assert.equal(sentSub(await settleSub(pendingSub, ui)), NOTHING_RUNNING_MESSAGE, 'no running subagent: NOTHING_RUNNING_MESSAGE');
  await startSub({}, ui);
  subagentEvents.get('subagent:async-started')({ id: 'r1' });
  assert.equal(await settleSub(pendingSub, ui), undefined, 'a running subagent makes ⏳ valid');
  subagentEvents.get('subagent:async-complete')({ runId: 'r1' });
  await startSub({}, ui);
  assert.equal(sentSub(await settleSub(pendingSub, ui)), NOTHING_RUNNING_MESSAGE, 'the subagent completed: NOTHING_RUNNING_MESSAGE again');

  // B111: builder work. `flucastr-scope before` leaves a marker; the hook sends WORK_MESSAGE once and removes it.
  const work = await import(pathToFileURL(hook));
  const WORK = work.WORK_MESSAGE;
  const gitEnv = { ...process.env, HOME: temp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const gitRepo = (name) => {
    const repo = join(temp, name);
    mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
    for (const args of [['init', '-q'], ['config', 'user.email', 'fixture@example.invalid'], ['config', 'user.name', 'fixture'], ['commit', '-q', '--allow-empty', '-m', 'fixture']]) {
      assert.equal(run('git', args, { cwd: repo, env: gitEnv }).status, 0);
    }
    writeFileSync(join(repo, 'docs/handoffs/T1.md'), '# T1 fixture\n\n## Goal\nWork.\n\n## Areas\n- `src/a.txt`\n\n## Scenarios\n- none\n');
    return repo;
  };
  const marker = (repo) => join(repo, '.git', 'flucastr-work');
  const scopeScript = join(kit, 'bin/flucastr-scope');
  const scopeBefore = (repo) => run('bash', [scopeScript, 'before', 'T1'], { cwd: repo, env: gitEnv, encoding: 'utf8' });
  const hookAt = (repo, input) => run(process.execPath, [hook], { input: JSON.stringify({ cwd: repo, ...input }), encoding: 'utf8' });

  const builderRepo = gitRepo('builder-work');
  assert.equal(scopeBefore(builderRepo).status, 0, 'before succeeds in a fresh repository');
  assert.equal(existsSync(marker(builderRepo)), true, 'a successful before leaves the marker');
  const refused = gitRepo('refused-before');
  assert.equal(scopeBefore(refused).status, 0);
  rmSync(marker(refused));
  assert.notEqual(scopeBefore(refused).status, 0, 'a second before for the same ID is refused');
  assert.equal(existsSync(marker(refused)), false, 'a refused before leaves no marker');

  const finished = JSON.parse(hookAt(builderRepo, { last_assistant_message: 'Done.\n✅ ok' }).stdout);
  assert.deepEqual(finished, { decision: 'block', reason: WORK }, 'first stop after builder work sends WORK_MESSAGE');
  assert.equal(existsSync(marker(builderRepo)), false, 'the marker is removed when sent');
  assert.equal(hookAt(builderRepo, { last_assistant_message: 'Done.\n✅ ok' }).stdout, '', 'the second stop is silent');

  writeFileSync(marker(builderRepo), '');
  assert.equal(hookAt(builderRepo, { last_assistant_message: 'Waiting.\n⏳ builder' }).stdout, '', '⏳ without background_tasks keeps the marker');
  assert.equal(existsSync(marker(builderRepo)), true);
  assert.equal(hookAt(builderRepo, { last_assistant_message: 'Waiting.\n⏳ builder', background_tasks: ['x'] }).stdout, '', 'a running task keeps the marker');
  assert.equal(hookAt(builderRepo, { last_assistant_message: 'Done.\n✅ ok', background_tasks: ['x'] }).stdout, '', 'a running task keeps the marker even after ✅');
  assert.equal(existsSync(marker(builderRepo)), true);
  assert.deepEqual(JSON.parse(hookAt(builderRepo, { last_assistant_message: 'Waiting.\n⏳ builder', background_tasks: [] }).stdout), { decision: 'block', reason: WORK }, '⏳ with an empty list sends WORK_MESSAGE');
  assert.equal(existsSync(marker(builderRepo)), false);

  writeFileSync(marker(builderRepo), '');
  assert.equal(hookAt(builderRepo, { last_assistant_message: 'Done.', stop_hook_active: true }).stdout, '', 'stop_hook_active keeps the marker');
  assert.equal(existsSync(marker(builderRepo)), true);
  assert.equal(run(process.execPath, [hook], { input: JSON.stringify({ last_assistant_message: 'Done.\n✅ ok' }), encoding: 'utf8' }).stdout, '', 'no cwd: silent');
  assert.equal(existsSync(marker(builderRepo)), true, 'no cwd keeps the marker');
  assert.equal(work.takeBuilderWork(undefined), false);
  assert.equal(work.takeBuilderWork(join(temp, 'missing-folder')), false, 'a missing folder is not a repository');
  assert.equal(work.takeBuilderWork(temp), false, 'a folder without a marker returns false');
  assert.equal(work.takeBuilderWork(builderRepo), true, 'takeBuilderWork removes the marker');
  assert.equal(existsSync(marker(builderRepo)), false);

  // Pi: the same once-per-start check sends WORK_MESSAGE in place of the fixed text.
  writeFileSync(marker(builderRepo), '');
  await startAgent({}, ui);
  const piWork = await settle(event(contextWith(assistant('Report.\n✅ Done.'))), { hasUI: true, cwd: builderRepo });
  assert.equal(piWork?.continue, true);
  assert.equal(piWork.entries.at(-1).content, WORK, 'Pi sends WORK_MESSAGE when builder work ran');
  assert.equal(existsSync(marker(builderRepo)), false);
  assert.equal(await settle(event(contextWith(assistant('Report.\n✅ Done.'))), { hasUI: true, cwd: builderRepo }), undefined, 'Pi insists once per start');

  // Launcher wiring with fake binaries: planners get the handover check, builders do not.
  const fakeBin = join(temp, 'fake bin');
  mkdirSync(fakeBin);
  const capture = join(temp, 'args.json');
  for (const tool of ['claude', 'codex', 'pi']) {
    writeFileSync(join(fakeBin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(process.env.CAPTURE_ARGS, JSON.stringify(process.argv.slice(2)));\n`);
    chmodSync(join(fakeBin, tool), 0o755);
  }
  const env = { ...process.env, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE_ARGS: capture };
  const launch = (args) => {
    const result = run(launcher, args, { env, stdio: ['ignore', 'ignore', 'pipe'] });
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(readFileSync(capture, 'utf8'));
  };
  const claudeSettings = (args) => JSON.parse(args[args.indexOf('--settings') + 1]);
  const planner = claudeSettings(launch(['claude']));
  assert.equal(planner.hooks.Stop[0].hooks[0].type, 'command');
  assert.match(planner.hooks.Stop[0].hooks[0].command, /^node .*turn-handover\.mjs --claude$/, 'B173.5: Claude planner Stop carries --claude');
  assert.equal(planner.hooks.Stop[0].matcher, undefined);
  assert.equal(planner.hooks.PreToolUse[0].matcher, '*', 'existing planner guard stays');
  const builder = claudeSettings(launch(['claude', 'builder', 'B102']));
  assert.equal(builder.hooks.Stop, undefined, 'Claude builder has no Stop hook');
  assert.equal(builder.hooks.PreToolUse[0].matcher, 'Edit|MultiEdit|Write|NotebookEdit');

  const codexPlanner = launch(['codex']);
  const hooksArg = codexPlanner[codexPlanner.indexOf('-c') + 1];
  assert.match(hooksArg, /^hooks = /);
  assert.match(hooksArg, /Stop = \[\{ hooks = \[\{ type = "command", command = "node [^"]*turn-handover\.mjs" \}\] \}\]/);
  assert.match(hooksArg, /PreToolUse = /);
  const codexBuilder = launch(['codex', 'builder', 'B102']);
  assert.equal(codexBuilder.some((arg) => arg.startsWith('hooks = ')), false, 'Codex builder has no hooks');

  const piPlanner = launch(['pi']);
  const piExtensions = piPlanner.flatMap((arg, index) => (arg === '--extension' ? [piPlanner[index + 1]] : []));
  assert.ok(piExtensions.includes(extension), 'Pi planner loads the turn-handover extension');
  const piBuilder = launch(['pi', 'builder', 'B102']);
  assert.equal(piBuilder.some((arg) => arg.endsWith('turn-handover.ts')), false, 'Pi builder does not load it');

  console.log('B102 turn handover checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
