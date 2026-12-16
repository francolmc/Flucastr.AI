import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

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

  for (const tool of ['claude', 'codex', 'pi']) {
    const pty = run('python3', ['-c', ptyRunner, ...argsFor(tool)], { env });
    assert.equal(pty.status, 0, `${tool} PTY launch failed: ${pty.stderr}`);
    const indicatorAt = pty.stdout.indexOf('Flucastr · Planner');
    const toolAt = pty.stdout.indexOf('TOOL_STARTED');
    assert.ok(indicatorAt >= 0, `${tool} planner indicator absent from PTY output`);
    assert.ok(toolAt > indicatorAt, `${tool} tool started before the planner indicator`);
    let captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
    assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} planner extra args were not preserved`);

    const redirected = run(launcher, [tool, '--extra', 'extra-value'], { env });
    assert.equal(redirected.status, 0, `${tool} redirected launch failed: ${redirected.stderr}`);
    assert.equal(redirected.stdout, 'TOOL_STARTED\n', `${tool} stdout changed when non-interactive`);
    assert.equal(redirected.stderr.includes('Flucastr · Planner'), false, `${tool} emitted an indicator non-interactively`);
    captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
    assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} redirected extra args were not preserved`);

    const builder = run('python3', ['-c', ptyRunner, ...argsFor(tool, ['builder', 'B28'])], { env });
    assert.equal(builder.status, 0, `${tool} builder PTY launch failed: ${builder.stderr}`);
    assert.equal(builder.stdout.includes('Flucastr · Planner'), false, `${tool} builder emitted the planner indicator`);
    captured = readFileSync(capture, 'utf8').trimEnd().split('\n');
    assert.ok(captured.includes('--extra') && captured.includes('extra-value'), `${tool} builder extra args were not preserved`);
    assert.ok(captured.includes('Build handoff B28.'), `${tool} builder handoff argument was not preserved`);
  }

  console.log('B28 planner indicator scenarios passed (real PTYs and redirected launches)');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
