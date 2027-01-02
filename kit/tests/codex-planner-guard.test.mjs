import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const sourceKit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b16.3-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
try {
  const hook = join(sourceKit, 'hooks/claude-planner-guard.mjs');
  const invokeHook = (command) => run('node', [hook], { input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }) });
  for (const command of ['git commit -m test', 'git push origin main', 'cat .env', 'cat .env.staging', 'cat config/.env.production']) {
    assert.equal(invokeHook(command).status, 2, `${command} should be denied`);
  }
  for (const command of ['git status', 'cat .env.example']) assert.equal(invokeHook(command).status, 0, `${command} should be allowed`);

  const fakeBin = join(temp, 'fake tools');
  mkdirSync(fakeBin);
  const capture = join(temp, 'captured.json');
  writeFileSync(join(fakeBin, 'codex'), '#!/usr/bin/env node\nrequire("node:fs").writeFileSync(process.env.CAPTURE_ARGS, JSON.stringify(process.argv.slice(2)));\n');
  chmodSync(join(fakeBin, 'codex'), 0o755);
  const env = { ...process.env, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE_ARGS: capture };
  const home = join(temp, 'home');
  const installedHome = join(temp, 'flucastr home');
  const bin = join(temp, 'installed bin');
  const piAgentDir = join(temp, 'pi-agent');
  const installTmp = join(temp, 'tmp');
  mkdirSync(home);
  mkdirSync(installTmp);
  const install = run(join(sourceKit, 'install.sh'), [], { env: { ...env, HOME: home, FLUCASTR_HOME: installedHome, FLUCASTR_BIN: bin, PI_CODING_AGENT_DIR: piAgentDir, TMPDIR: installTmp } });
  assert.equal(install.status, 0, install.stderr);
  const installedKit = join(installedHome, 'kit');
  const installedHook = join(installedKit, 'hooks/claude-planner-guard.mjs');
  assert.equal(existsSync(installedHook), true, 'installed kit must include the configured compatible hook');
  writeFileSync(join(installedKit, 'models.conf'), 'codex planner model-x high\ncodex builder builder-x low\n');
  const launch = (args, path = env.PATH) => run(join(installedKit, 'bin/flucastr'), ['codex', ...args], { env: { ...env, PATH: path } });
  assert.equal(launch(['--extra', 'value']).status, 0);
  const plannerArgs = JSON.parse(readFileSync(capture, 'utf8'));
  const configIndex = plannerArgs.indexOf('-c');
  assert.notEqual(configIndex, -1);
  const config = plannerArgs[configIndex + 1];
  const parsedConfig = run('python3', ['-c', `import json, sys, tomllib\nprint(json.dumps(tomllib.loads(sys.argv[1])))`, config]);
  assert.equal(parsedConfig.status, 0, `captured -c override must be valid TOML: ${parsedConfig.stderr}`);
  const parsedHooks = JSON.parse(parsedConfig.stdout).hooks;
  const registration = parsedHooks.PreToolUse[0];
  assert.equal(registration.matcher, 'Bash');
  assert.equal(registration.hooks[0].type, 'command');
  const configuredCommand = registration.hooks[0].command;
  const commandParts = run('python3', ['-c', 'import json, shlex, sys; print(json.dumps(shlex.split(sys.argv[1])))', configuredCommand]);
  assert.equal(commandParts.status, 0, commandParts.stderr);
  assert.deepEqual(JSON.parse(commandParts.stdout), ['node', installedHook]);
  // B149.3: the apply_patch guard of the builder subagents, registered after the Bash hook, with --subagent.
  const patchRegistration = parsedHooks.PreToolUse[1];
  assert.equal(patchRegistration.matcher, 'apply_patch');
  assert.equal(patchRegistration.hooks[0].type, 'command');
  const patchParts = run('python3', ['-c', 'import json, shlex, sys; print(json.dumps(shlex.split(sys.argv[1])))', patchRegistration.hooks[0].command]);
  assert.equal(patchParts.status, 0, patchParts.stderr);
  const patchArgv = JSON.parse(patchParts.stdout);
  assert.deepEqual(patchArgv, ['node', join(installedKit, 'hooks/builder-write-guard.mjs'), '--subagent']);
  assert.equal(parsedHooks.PreToolUse.length, 2, 'only the Bash and apply_patch entries');
  assert.ok(plannerArgs.includes('-c') && plannerArgs.includes('agents.flucastr-builder.description="Build one Flucastr handoff."'));
  assert.ok(plannerArgs.includes('agents.flucastr-builder-retry.description="Build one Flucastr handoff after a verified failure."'));
  assert.ok(plannerArgs.includes('--model') && plannerArgs.includes('model-x'));
  assert.ok(plannerArgs.some((arg) => arg.includes('model_reasoning_effort="high"')));
  assert.ok(plannerArgs.some((arg) => arg.includes('developer_instructions=')));
  assert.ok(plannerArgs.includes('--extra') && plannerArgs.includes('value'));
  assert.equal(plannerArgs.some((arg) => arg.includes('dangerously-bypass-hook-trust')), false);
  assert.equal(plannerArgs.some((arg) => /hooks.*(approve|allow)/i.test(arg)), false);

  assert.equal(launch(['builder', 'B16.3', '--extra', 'builder-value']).status, 0);
  const builderArgs = JSON.parse(readFileSync(capture, 'utf8'));
  assert.equal(builderArgs.some((arg) => arg.startsWith('hooks=')), false, 'Codex builder must not receive hook settings');
  assert.ok(builderArgs.includes('--extra') && builderArgs.includes('builder-value'));
  assert.equal(existsSync(join(home, '.codex/config.toml')), false);
  assert.equal(existsSync(join(installedKit, '.codex/config.toml')), false);
  assert.equal(builderArgs.some((arg) => arg.startsWith('agents.')), false, 'Codex builder defines no agent descriptions');

  // B149.3: the apply_patch hook from the launcher, run as Codex runs it, in a temporary repository with a builder
  // record and handoff. A planner record outside the Areas exits 2; inside it exits 0; an ordinary file outside the
  // Areas exits 0 (B171.2); a planner event (no agent_type) exits 0.
  const patchRepo = join(temp, 'patch repo');
  mkdirSync(join(patchRepo, 'src'), { recursive: true });
  mkdirSync(join(patchRepo, 'docs/handoffs'), { recursive: true });
  assert.equal(run('git', ['init', '-q'], { cwd: patchRepo }).status, 0);
  writeFileSync(join(patchRepo, 'docs/handoffs/B149.3.md'), '# B149.3 fixture\n\n## Areas\n- `src/a.txt`\n');
  const recordPath = join(patchRepo, run('git', ['rev-parse', '--git-path', 'flucastr-builder'], { cwd: patchRepo }).stdout.trim());
  writeFileSync(recordPath, 'B149.3\n');
  const patchEnv = { ...env };
  delete patchEnv.CLAUDE_PROJECT_DIR;
  delete patchEnv.FLUCASTR_BUILDER_ID;
  const patchCli = (command, agentType = 'flucastr-builder') => {
    const event = { tool_name: 'apply_patch', tool_input: { command }, cwd: patchRepo };
    if (agentType !== null) event.agent_type = agentType;
    return run(patchArgv[0], patchArgv.slice(1), { input: JSON.stringify(event), env: patchEnv });
  };
  const insidePatch = '*** Begin Patch\n*** Update File: src/a.txt\n@@\n-a\n+b\n*** End Patch';
  const outsidePatch = '*** Begin Patch\n*** Add File: BACKLOG.md\n+ok\n*** End Patch';
  const ordinaryPatch = '*** Begin Patch\n*** Add File: README.md\n+ok\n*** End Patch';
  assert.equal(patchCli(insidePatch).status, 0, 'inside the Areas must be allowed');
  assert.equal(patchCli(ordinaryPatch).status, 0, 'an ordinary file outside the Areas must be allowed');
  const patchDenied = patchCli(outsidePatch);
  assert.equal(patchDenied.status, 2, patchDenied.stderr);
  assert.match(patchDenied.stderr, /planner record outside the Areas of B149\.3/);
  assert.equal(patchCli(outsidePatch, null).status, 0, 'the planner (no agent_type) is not judged');

  const noNodeBin = join(temp, 'without node');
  mkdirSync(noNodeBin);
  for (const utility of ['readlink', 'dirname', 'awk']) {
    const utilityPath = run('sh', ['-c', `command -v ${utility}`]).stdout.trim();
    assert.ok(utilityPath);
    run('ln', ['-s', utilityPath, join(noNodeBin, utility)]);
  }
  const noNodeCapture = join(temp, 'unexpected-launch');
  writeFileSync(join(noNodeBin, 'codex'), `#!/bin/sh\nprintf launched > "${noNodeCapture}"\n`);
  chmodSync(join(noNodeBin, 'codex'), 0o755);
  const noNode = run('/bin/bash', [join(installedKit, 'bin/flucastr'), 'codex'], { env: { ...env, PATH: noNodeBin } });
  assert.notEqual(noNode.status, 0);
  assert.match(noNode.stderr, /Node\.js is required for the Codex planner guard/);
  assert.equal(existsSync(noNodeCapture), false);

  console.log('B16.3 Codex planner guard checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
