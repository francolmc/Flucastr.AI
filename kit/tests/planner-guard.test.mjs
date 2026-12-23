import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const launcher = join(kit, 'bin/flucastr');
const extension = join(kit, 'extensions/planner-guard.ts');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b16.1-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
try {
  // Capture and invoke the handler registered by the actual extension factory.
  // This verifies registration and decisions without executing blocked commands.
  const extensionModule = await import(pathToFileURL(extension));
  const registrations = new Map();
  extensionModule.default({ on: (event, handler) => registrations.set(event, handler) });
  const toolCall = registrations.get('tool_call');
  assert.equal(typeof toolCall, 'function', 'extension should register a tool_call handler');
  const decide = async (toolName, input) => toolCall({ toolName, input });
  for (const command of ['git commit -m test', 'git push origin main']) {
    assert.equal((await decide('bash', { command }))?.block, true, `${command} should block`);
  }
  assert.equal(await decide('bash', { command: 'git status' }), undefined);
  for (const path of ['.env', '.env.local', '.env.production', 'dir/.env', 'dir/.env.local', 'dir/.env.production']) {
    assert.equal((await decide('read', { path }))?.block, true, `${path} should block`);
  }
  for (const path of ['.env.example', 'dir/.env.example']) assert.equal(await decide('read', { path }), undefined);
  for (const command of ['cat .env', 'cat .env.local', 'cat .env.production', 'cat dir/.env', 'cat dir/.env.local', 'cat dir/.env.production']) {
    assert.equal((await decide('bash', { command }))?.block, true, `${command} should block`);
  }
  for (const command of ['cat .env.example', 'cat dir/.env.example']) assert.equal(await decide('bash', { command }), undefined);

  // Fake tool captures launcher arguments; model, role prompt and extras are preserved.
  const fakeBin = join(temp, 'fake-bin');
  mkdirSync(fakeBin);
  const capture = join(temp, 'captured');
  for (const tool of ['pi', 'claude', 'codex']) {
    writeFileSync(join(fakeBin, tool), `#!/bin/sh\nprintf '%s\\n' "$@" > "$CAPTURE_ARGS"\n`);
    run('chmod', ['+x', join(fakeBin, tool)]);
  }
  const env = { ...process.env, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE_ARGS: capture };
  let result = run(launcher, ['pi', '--extra', 'value'], { env });
  assert.equal(result.status, 0, result.stderr);
  let args = readFileSync(capture, 'utf8');
  assert.ok(args.includes(`--extension\n${join(kit, 'extensions/planner-guard.ts')}`));
  assert.ok(args.includes('--model\n') && args.includes('--thinking\n'));
  assert.ok(args.includes('--extra\nvalue'));
  result = run(launcher, ['pi', 'builder', 'B16.1', '--extra', 'value'], { env });
  assert.equal(result.status, 0, result.stderr);
  // Builder: the write guard extension is loaded, the planner guard is not.
  const builderArgs = readFileSync(capture, 'utf8').split('\n');
  const builderExtensions = builderArgs.flatMap((arg, index) => (arg === '--extension' ? [builderArgs[index + 1]] : []));
  assert.ok(builderExtensions.includes(join(kit, 'extensions/builder-write-guard.ts')), 'pi builder should load the write guard');
  assert.equal(builderExtensions.some((path) => path.endsWith('planner-guard.ts')), false, 'pi builder must not load the planner guard');
  for (const tool of ['claude', 'codex']) {
    result = run(launcher, [tool, '--extra', 'value'], { env });
    assert.equal(result.status, 0, result.stderr);
    const captured = readFileSync(capture, 'utf8');
    if (tool === 'claude') {
      assert.ok(captured.includes('--settings'));
      assert.ok(captured.includes('claude-planner-guard.mjs'));
    } else {
      assert.ok(captured.includes('hooks = {'));
      assert.ok(captured.includes('PreToolUse'));
      assert.ok(captured.includes('matcher = "Bash"'));
    }
    assert.ok(captured.includes('--extra'));
  }

  // Install to isolated destinations; assert copied extension/launcher and no global Pi settings.
  const home = join(temp, 'home');
  const piDir = join(temp, 'pi-agent');
  const bin = join(temp, 'bin');
  const installTmp = join(temp, 'tmp');
  mkdirSync(home);
  mkdirSync(installTmp);
  result = run(join(kit, 'install.sh'), [], {
    env: { ...process.env, HOME: home, FLUCASTR_HOME: join(temp, 'flucastr-home'), FLUCASTR_BIN: bin, PI_CODING_AGENT_DIR: piDir, TMPDIR: installTmp },
  });
  assert.equal(result.status, 0, result.stderr);
  const installed = join(temp, 'flucastr-home/kit');
  const installedLauncher = readFileSync(join(installed, 'bin/flucastr'), 'utf8');
  assert.ok(installedLauncher.includes('extensions/planner-guard.ts'));
  assert.ok(readFileSync(join(installed, 'extensions/planner-guard.ts'), 'utf8'));
  assert.equal(existsSync(join(bin, 'pi-flucastr')), true);
  result = run(join(bin, 'pi-flucastr'), ['--installed-check'], { env });
  assert.equal(result.status, 0, result.stderr);
  args = readFileSync(capture, 'utf8');
  assert.ok(args.includes(`--extension\n${join(installed, 'extensions/planner-guard.ts')}`));
  assert.ok(readFileSync(join(piDir, 'agents/flucastr-builder.md'), 'utf8').includes(installed));
  assert.equal(existsSync(join(home, '.pi/agent/settings.json')), false);

  console.log('B16.1 focused checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
