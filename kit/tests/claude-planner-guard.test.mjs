import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const sourceKit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b16.2-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
const hook = join(sourceKit, 'hooks/claude-planner-guard.mjs');
try {
  // Exercise Claude's documented tool_name/tool_input event shape without running blocked commands.
  const invokeHook = (toolName, toolInput) => run('node', [hook], { input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }) });
  for (const command of ['git commit -m test', 'git push origin main']) {
    const result = invokeHook('Bash', { command });
    assert.equal(result.status, 2, `${command} should be denied`);
  }
  assert.equal(invokeHook('Bash', { command: 'git status' }).status, 0);
  for (const path of ['.env', '.env.local', '.env.production', '.env.staging', '.env.custom', 'dir/.env', 'dir/.env.local', 'dir/.env.production', 'dir/.env.staging', 'dir/.env.custom']) {
    assert.equal(invokeHook('Read', { file_path: path }).status, 2, `${path} Read should be denied`);
    assert.equal(invokeHook('Bash', { command: `cat ${path}` }).status, 2, `${path} cat should be denied`);
  }
  for (const path of ['.env.example', 'dir/.env.example']) {
    assert.equal(invokeHook('Read', { file_path: path }).status, 0);
    assert.equal(invokeHook('Bash', { command: `cat ${path}` }).status, 0);
  }
  // B153.1: every cat in a chained command line is judged by its own arguments.
  for (const command of ["cat a && rg -g '!**/.env' x", 'cat a; ls .env', 'cat a | grep .env']) {
    assert.equal(invokeHook('Bash', { command }).status, 0, `${command} must be allowed`);
  }
  for (const command of ['true && cat .env', 'ls; cat .env', 'false || cat .env.local', 'ls | cat .env', 'cat .env|head', '(cat .env)', 'ls\ncat .env']) {
    const result = invokeHook('Bash', { command });
    assert.equal(result.status, 2, `${JSON.stringify(command)} must be denied`);
    assert.match(result.stderr, /reading environment secret files is denied/);
  }
  for (const command of ['cat a 2>&1 .env', "cat 'a;b' .env", 'cat $(echo a) .env', 'cat a \\\n.env']) {
    assert.equal(invokeHook('Bash', { command }).status, 2, `${JSON.stringify(command)} must be denied`);
  }
  // Operators glued to the next command, and quotes or escapes right before a separator or a secret.
  for (const command of ['true &&cat .env', 'true ||cat .env', 'ls |cat .env', 'echo "a"; cat .env', 'echo "a\\""; cat .env', 'echo a\\ ;cat .env', 'cat a \\; .env', 'cat a &> out .env']) {
    assert.equal(invokeHook('Bash', { command }).status, 2, `${JSON.stringify(command)} must be denied`);
  }

  // B148.2: saved tool outputs are read in parts by the planner; builder agents may read them whole.
  const invokeRead = (filePath, extra = {}, agentType) => run('node', [hook], { input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: filePath, ...extra }, ...(agentType ? { agent_type: agentType } : {}) }) });
  const saved = '/home/u/.claude/projects/p/s/tool-results/a.txt';
  const wholeRead = invokeRead(saved);
  assert.equal(wholeRead.status, 2, 'a saved output read whole must be denied');
  assert.match(wholeRead.stderr, /grep/);
  assert.match(wholeRead.stderr, /200 lines/);
  assert.equal(invokeRead(saved, { limit: 200 }).status, 0);
  assert.equal(invokeRead(saved, { offset: 10, limit: 200 }).status, 0);
  assert.equal(invokeRead(saved, { limit: 201 }).status, 2);
  assert.equal(invokeRead(saved, { offset: 10, limit: 201 }).status, 2);
  assert.equal(invokeRead('/home/u/notes.txt').status, 0, 'an ordinary file without limit is allowed');
  assert.equal(invokeRead('/home/u/tool-results/a.txt').status, 0, 'tool-results outside projects/<p>/<session>/ is allowed');
  assert.equal(invokeRead('/home/u/.claude/projects/p/s/tool-results/a.pdf').status, 0, 'a pdf in the saved folder is allowed');
  assert.equal(invokeRead(saved, {}, 'flucastr-builder').status, 0, 'flucastr-builder may read a saved output whole');
  assert.equal(invokeRead(saved, {}, 'flucastr-builder-retry').status, 0, 'flucastr-builder-retry may read a saved output whole');
  assert.equal(invokeRead(saved, {}, 'general-purpose').status, 2, 'other subagents follow the planner rule');

  const fakeBin = join(temp, 'fake tools');
  mkdirSync(fakeBin);
  const capture = join(temp, 'args.json');
  for (const tool of ['claude', 'codex', 'pi']) {
    const executable = join(fakeBin, tool);
    writeFileSync(executable, `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(process.env.CAPTURE_ARGS, JSON.stringify(process.argv.slice(2)));\n`);
    chmodSync(executable, 0o755);
  }
  const env = { ...process.env, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE_ARGS: capture };
  const readArgs = () => JSON.parse(readFileSync(capture, 'utf8'));

  // Install to isolated destinations with a kit path containing spaces.
  const home = join(temp, 'home');
  const installedHome = join(temp, 'flucastr home');
  const bin = join(temp, 'installed bin');
  const piAgentDir = join(temp, 'pi-agent');
  const installTmp = join(temp, 'tmp');
  mkdirSync(home);
  mkdirSync(installTmp);
  const installResult = run(join(sourceKit, 'install.sh'), [], {
    env: { ...env, HOME: home, FLUCASTR_HOME: installedHome, FLUCASTR_BIN: bin, PI_CODING_AGENT_DIR: piAgentDir, TMPDIR: installTmp },
  });
  assert.equal(installResult.status, 0, installResult.stderr);
  const installedKit = join(installedHome, 'kit');
  assert.equal(existsSync(join(installedKit, 'hooks/claude-planner-guard.mjs')), true, 'installation must include the hook');
  writeFileSync(join(installedKit, 'models.conf'), 'claude planner model-x high\nclaude builder builder-x low\n');
  const launchInstalled = (args, tool = 'claude') => run(join(installedKit, 'bin/flucastr'), [tool, ...args], { env });
  const plannerResult = launchInstalled(['--extra', 'value']);
  assert.equal(plannerResult.status, 0, plannerResult.stderr);
  const claudeArgs = readArgs();
  assert.equal(claudeArgs.filter((arg) => arg === '--settings').length, 1, 'Claude planner must receive exactly one settings argument');
  const settingsIndex = claudeArgs.indexOf('--settings');
  assert.notEqual(settingsIndex, -1, 'Claude planner should receive session settings');
  const settings = JSON.parse(claudeArgs[settingsIndex + 1]);
  // B139.1: PreToolUse[0] is the planner guard for every tool; PreToolUse[1] is the builder guard for builder subagents only.
  assert.equal(settings.hooks.PreToolUse.length, 2, 'Claude planner must have exactly two PreToolUse entries');
  assert.equal(settings.hooks.PreToolUse[0].matcher, '*', 'PreToolUse[0] must be the planner guard matcher');
  assert.equal(settings.hooks.PreToolUse[0].hooks.length, 1);
  const configuredCommand = settings.hooks.PreToolUse[0].hooks[0].command;
  assert.match(configuredCommand, /^node /);
  const decodedHookPath = run('bash', ['-c', `printf '%s' ${configuredCommand.slice(5)}`]);
  const hookPath = decodedHookPath.stdout;
  assert.equal(hookPath, join(installedKit, 'hooks/claude-planner-guard.mjs'));
  assert.equal(existsSync(hookPath), true, 'configured hook must exist in the installed kit');
  const builderSubagentEntry = settings.hooks.PreToolUse[1];
  assert.equal(builderSubagentEntry.matcher, 'Edit|MultiEdit|Write|NotebookEdit', 'PreToolUse[1] must match the write tools');
  assert.equal(builderSubagentEntry.hooks.length, 1);
  const builderSubagentCommand = builderSubagentEntry.hooks[0].command;
  assert.equal(builderSubagentEntry.hooks[0].type, 'command');
  assert.ok(builderSubagentCommand.endsWith(' --subagent'), `builder guard of the planner must run with --subagent: ${builderSubagentCommand}`);
  assert.equal(builderSubagentCommand.includes('claude-planner-guard.mjs'), false, 'PreToolUse[1] must not be the planner guard');
  const builderHookPath = run('bash', ['-c', `printf '%s' ${builderSubagentCommand.slice(5, -' --subagent'.length)}`]).stdout;
  assert.equal(builderHookPath, join(installedKit, 'hooks/builder-write-guard.mjs'), 'PreToolUse[1] must run the installed builder guard');
  assert.equal(existsSync(builderHookPath), true, 'configured builder guard must exist in the installed kit');
  // The planner's subagent guard, run as the shell runs it: builder agents are judged by the record; the planner is not.
  const subagentRepo = join(temp, 'subagent repo');
  mkdirSync(join(subagentRepo, 'docs/handoffs'), { recursive: true });
  assert.equal(run('git', ['init', '-q'], { cwd: subagentRepo }).status, 0);
  writeFileSync(join(subagentRepo, 'docs/handoffs/T1.md'), '# T1\n\n## Areas\n- `src/a.txt`\n\n## Scenarios\n- x\n');
  const recordPath = join(subagentRepo, run('git', ['rev-parse', '--git-path', 'flucastr-builder'], { cwd: subagentRepo }).stdout.trim());
  writeFileSync(recordPath, 'T1\n');
  const guardEnv = { ...env };
  delete guardEnv.CLAUDE_PROJECT_DIR;
  delete guardEnv.FLUCASTR_BUILDER_ID;
  const runBuilderGuard = (event) => run('bash', ['-c', builderSubagentCommand], { input: JSON.stringify({ cwd: subagentRepo, ...event }), env: guardEnv });
  assert.equal(runBuilderGuard({ tool_name: 'Write', tool_input: { file_path: join(subagentRepo, 'BACKLOG.md') }, agent_type: 'flucastr-builder' }).status, 2, 'a planner record outside Areas is denied');
  assert.equal(runBuilderGuard({ tool_name: 'Write', tool_input: { file_path: join(subagentRepo, 'README.md') }, agent_type: 'flucastr-builder' }).status, 0, 'an ordinary file outside Areas is allowed');
  assert.equal(runBuilderGuard({ tool_name: 'Write', tool_input: { file_path: join(subagentRepo, 'src/a.txt') }, agent_type: 'flucastr-builder' }).status, 0);
  assert.equal(runBuilderGuard({ tool_name: 'Write', tool_input: { file_path: join(subagentRepo, 'README.md') } }).status, 0, 'the planner (no agent_type) is not judged');
  assert.ok(claudeArgs.includes('--model') && claudeArgs.includes('model-x'));
  assert.ok(claudeArgs.includes('--effort') && claudeArgs.includes('high'));
  assert.ok(claudeArgs.includes('--append-system-prompt'));
  assert.equal(claudeArgs.includes('--add-dir'), false, 'Claude planner must not receive --add-dir (it triggers the folder-trust prompt)');
  assert.deepEqual(settings.permissions, { allow: [`Read(//${installedKit.slice(1)}/**)`] }, 'kit read rule must carry the exact installed path, spaces included');
  assert.ok(claudeArgs.includes('--extra') && claudeArgs.includes('value'));

  const builderResult = launchInstalled(['builder', 'B16.2', '--extra', 'builder-value']);
  assert.equal(builderResult.status, 0, builderResult.stderr);
  const builderArgs = readArgs();
  assert.equal(builderArgs.filter((arg) => arg === '--settings').length, 1, 'Claude builder must receive exactly one settings argument (no planner guard)');
  const builderSettingsIndex = builderArgs.indexOf('--settings');
  assert.notEqual(builderSettingsIndex, -1, 'Claude builder should receive write-guard settings');
  const builderSettings = JSON.parse(builderArgs[builderSettingsIndex + 1]);
  const builderHook = builderSettings.hooks.PreToolUse[0];
  assert.equal(builderHook.matcher, 'Edit|MultiEdit|Write|NotebookEdit');
  assert.match(builderHook.hooks[0].command, /builder-write-guard\.mjs/);
  assert.equal(builderHook.hooks[0].command.includes('claude-planner-guard.mjs'), false, 'Claude builder must not run the planner guard');
  assert.equal(builderArgs.includes('--add-dir'), false, 'Claude builder must not receive --add-dir');
  assert.deepEqual(builderSettings.permissions, { allow: [`Read(//${installedKit.slice(1)}/**)`] }, 'builder kit read rule must match the installed path');
  assert.ok(builderArgs.includes('--extra') && builderArgs.includes('builder-value'));
  for (const tool of ['pi', 'codex']) {
    const result = launchInstalled(['--extra', 'value'], tool);
    assert.equal(result.status, 0, result.stderr);
    const args = readArgs();
    assert.equal(args.includes('--settings'), false, `${tool} must not receive Claude settings`);
    assert.ok(args.includes('--extra') && args.includes('value'));
  }
  // No global or project Claude settings are created or changed by the launcher.
  assert.equal(existsSync(join(home, '.claude/settings.json')), false);
  assert.equal(existsSync(join(installedKit, '.claude/settings.json')), false);

  // A missing Node runtime must fail closed before invoking Claude.
  const noNodeBin = join(temp, 'without node');
  mkdirSync(noNodeBin);
  for (const utility of ['readlink', 'dirname', 'awk']) {
    const utilityPath = run('sh', ['-c', `command -v ${utility}`]).stdout.trim();
    assert.ok(utilityPath, `${utility} must be available for the isolated launcher test`);
    run('ln', ['-s', utilityPath, join(noNodeBin, utility)]);
  }
  const noNodeCapture = join(temp, 'unexpected-claude-launch');
  writeFileSync(join(noNodeBin, 'claude'), `#!/bin/sh\nprintf launched > "${noNodeCapture}"\n`);
  chmodSync(join(noNodeBin, 'claude'), 0o755);
  const noNodeResult = run('/bin/bash', [join(installedKit, 'bin/flucastr'), 'claude'], {
    env: { ...env, PATH: noNodeBin },
  });
  assert.notEqual(noNodeResult.status, 0, 'launcher must fail when Node is unavailable');
  assert.match(noNodeResult.stderr, /Node\.js is required/);
  assert.equal(existsSync(noNodeCapture), false, 'Claude must not launch without the guard runtime');

  console.log('B16.2 Claude planner guard checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
