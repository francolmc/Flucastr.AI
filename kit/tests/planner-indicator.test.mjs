import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import vm from 'node:vm';

const kit = resolve(new URL('..', import.meta.url).pathname);
const launcher = join(kit, 'bin/flucastr');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-planner-indicator-'));
const ptyRunner = `import errno, os, subprocess, sys, time\nmaster, slave = os.openpty()\nchild = subprocess.Popen(sys.argv[1:], stdin=slave, stdout=slave, stderr=slave, close_fds=True)\nos.close(slave)\ndata = bytearray()\nwhile True:\n try: chunk = os.read(master, 4096)\n except OSError as e:\n  if e.errno == errno.EIO: break\n  raise\n if not chunk: break\n data.extend(chunk)\nchild.wait()\nos.close(master)\nsys.stdout.buffer.write(data)\nsys.exit(child.returncode)`;
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
try {
  const fakeBin = join(temp, 'fake-bin');
  mkdirSync(fakeBin);
  const capture = join(temp, 'tool-args');
  for (const tool of ['claude', 'codex', 'pi']) {
    const executable = join(fakeBin, tool);
    writeFileSync(executable, `#!/bin/sh\nprintf '%s\\n' "$@" > "$CAPTURE_ARGS"\nprintf 'TOOL_STARTED\\n'\n`);
    chmodSync(executable, 0o755);
  }
  const env = { ...process.env, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE_ARGS: capture };
  const argsFor = (tool, roleArgs = []) => [launcher, tool, ...roleArgs, '--extra', 'extra-value'];

  // Exercise the actual extension factory and its session_start callback without Pi/model access.
  const extensionSource = readFileSync(join(kit, 'extensions/planner-indicator.ts'), 'utf8')
    .replace(/^import type .*\n/m, '')
    .replace('export default function', 'globalThis.extension = function');
  const extensionContext = { globalThis: {} };
  vm.runInNewContext(extensionSource, extensionContext);
  let sessionStart;
  extensionContext.globalThis.extension({ on: (event, handler) => {
    assert.equal(event, 'session_start');
    sessionStart = handler;
  } });
  let displayedStatus;
  await sessionStart({}, { ui: { setStatus: (key, text) => { displayedStatus = { key, text }; } } });
  assert.deepEqual(displayedStatus, { key: 'flucastr-planner', text: 'Flucastr · Planner' });

  for (const tool of ['claude', 'codex', 'pi']) {
    const pty = run('python3', ['-c', ptyRunner, ...argsFor(tool)], { env });
    assert.equal(pty.status, 0, `${tool} PTY launch failed: ${pty.stderr}`);
    const indicatorAt = pty.stdout.indexOf('Flucastr · Planner');
    const toolAt = pty.stdout.indexOf('TOOL_STARTED');
    assert.ok(indicatorAt >= 0, `${tool} planner indicator absent from PTY output`);
    assert.ok(toolAt > indicatorAt, `${tool} tool started before the planner indicator`);
    let captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
    assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} planner extra args were not preserved`);
    if (tool === 'pi') {
      assert.ok(captured.includes(join(kit, 'extensions/planner-indicator.ts')), 'Pi planner indicator extension was not connected');
    }
    if (tool === 'claude') {
      const settingsIndex = captured.indexOf('--settings');
      assert.notEqual(settingsIndex, -1, 'Claude planner guard settings were not passed');
      const settings = JSON.parse(captured[settingsIndex + 1]);
      assert.equal(settings.statusLine, undefined, 'Claude statusLine was injected or replaced');
    }

    for (const noninteractiveArgs of [['-p'], ['--print'], ['--mode', 'json'], ['--mode=json'], ['--mode', 'rpc'], ['--mode=rpc']]) {
      const modeRun = run('python3', ['-c', ptyRunner, ...argsFor(tool, noninteractiveArgs)], { env });
      assert.equal(modeRun.status, 0, `${tool} ${noninteractiveArgs.join(' ')} PTY launch failed: ${modeRun.stderr}`);
      assert.equal(modeRun.stdout.split('Flucastr · Planner').length - 1, 1, `${tool} ${noninteractiveArgs.join(' ')} did not preserve exactly one startup notice`);
      assert.ok(modeRun.stdout.indexOf('Flucastr · Planner') < modeRun.stdout.indexOf('TOOL_STARTED'), `${tool} ${noninteractiveArgs.join(' ')} startup notice was not emitted before launch`);
      captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
      assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} non-interactive extra args were not preserved`);
      if (tool === 'pi') assert.equal(captured.includes(join(kit, 'extensions/planner-indicator.ts')), false, 'Non-interactive Pi launch loaded the planner indicator');
    }

    const redirected = run(launcher, [tool, '--extra', 'extra-value'], { env });
    assert.equal(redirected.status, 0, `${tool} redirected launch failed: ${redirected.stderr}`);
    assert.equal(redirected.stdout, 'TOOL_STARTED\n', `${tool} stdout changed when non-interactive`);
    assert.equal(redirected.stderr.includes('Flucastr · Planner'), false, `${tool} emitted an indicator non-interactively`);
    captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
    assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} redirected extra args were not preserved`);
    if (tool === 'pi') assert.equal(captured.includes(join(kit, 'extensions/planner-indicator.ts')), false, 'Non-interactive Pi launch loaded the planner indicator');

    const builder = run('python3', ['-c', ptyRunner, ...argsFor(tool, ['builder', 'B28'])], { env });
    assert.equal(builder.status, 0, `${tool} builder PTY launch failed: ${builder.stderr}`);
    assert.equal(builder.stdout.includes('Flucastr · Planner'), false, `${tool} builder emitted the planner indicator`);
    captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
    assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} builder extra args were not preserved`);
    assert.ok(captured.includes('Build handoff B28.'), `${tool} builder handoff argument was not preserved`);
    if (tool === 'pi') assert.equal(captured.includes(join(kit, 'extensions/planner-indicator.ts')), false, 'Pi builder loaded the planner indicator');
  }

  console.log('B28 planner indicator scenarios passed (simulated extension lifecycle, real PTYs, redirected launches, preserved startup notice)');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
