import assert from 'node:assert/strict';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const realMktemp = spawnSync('sh', ['-c', 'command -v mktemp'], { encoding: 'utf8' }).stdout.trim();

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b22-'));
const runInstall = (env) => spawnSync(join(kit, 'install.sh'), [], { encoding: 'utf8', env: { ...process.env, ...env } });
const checkLinks = (bin, dest) => {
  for (const command of ['claude-flucastr', 'codex-flucastr', 'pi-flucastr']) {
    const link = join(bin, command);
    assert.equal(lstatSync(link).isSymbolicLink(), true, `${command} must be a symlink`);
    assert.equal(readlinkSync(link), join(dest, 'bin', command));
    assert.equal(existsSync(link), true, `${command} target must exist`);
  }
};
try {
  const fakeBin = join(temp, 'fake-bin');
  const tmpLog = join(temp, 'mktemp-tmpdir.log');
  mkdirSync(fakeBin);
  const mktempWrapper = join(fakeBin, 'mktemp');
  writeFileSync(mktempWrapper, `#!/bin/sh\nprintf 'TMPDIR:%s\\n' "\${TMPDIR-<unset>}" >> "$TMPDIR_LOG"\ncreated="$("${realMktemp}" "$@")" || exit $?\nprintf 'PATH:%s\\n' "$created" >> "$TMPDIR_LOG"\nprintf '%s\\n' "$created"\n`);
  chmodSync(mktempWrapper, 0o755);
  const home = join(temp, 'home');
  const installHome = join(temp, 'install-home');
  const bin = join(temp, 'bin');
  const piDir = join(temp, 'pi');
  const missingTmp = join(temp, 'does-not-exist');
  mkdirSync(home);
  const isolated = { HOME: home, FLUCASTR_HOME: installHome, FLUCASTR_BIN: bin, PI_CODING_AGENT_DIR: piDir, TMPDIR: missingTmp, TMPDIR_LOG: tmpLog, PATH: `${fakeBin}:${process.env.PATH}` };

  // Missing TMPDIR: install succeeds without creating that path.
  let result = runInstall(isolated);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(installHome, 'kit/install.sh')), false);
  assert.equal(existsSync(join(piDir, 'agents/flucastr-builder.md')), true);
  assert.equal(existsSync(missingTmp), false, 'installer must not create the caller-provided TMPDIR');
  let log = readFileSync(tmpLog, 'utf8').trimEnd().split('\n');
  assert.equal(log.length, 3, 'invalid TMPDIR must be tried once, then fallback must make one successful call');
  assert.equal(log[0], `TMPDIR:${missingTmp}`);
  assert.equal(log[1], 'TMPDIR:<unset>', 'fallback must run with TMPDIR absent');
  assert.match(log[2], /^PATH:.+$/, 'fallback must use real mktemp without assuming its default directory');
  const fallbackPath = log[2].slice('PATH:'.length);
  assert.equal(existsSync(fallbackPath), false, 'installer must remove its own fallback temporary file');
  checkLinks(bin, join(installHome, 'kit'));

  // Valid TMPDIR and reinstall: links remain usable and the copied kit is replaced.
  const validTmp = join(temp, 'valid-tmp');
  mkdirSync(validTmp);
  writeFileSync(join(installHome, 'kit/reinstall-marker'), 'stale');
  writeFileSync(tmpLog, '');
  result = runInstall({ ...isolated, TMPDIR: validTmp });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(installHome, 'kit/reinstall-marker')), false, 'reinstall must replace the prior kit copy');
  log = readFileSync(tmpLog, 'utf8').trimEnd().split('\n');
  assert.equal(log.length, 2, 'valid TMPDIR must produce exactly one mktemp call');
  assert.equal(log[0], `TMPDIR:${validTmp}`, 'valid TMPDIR must be used without falling back');
  assert.ok(log[1].startsWith(`PATH:${validTmp}/`), 'valid TMPDIR temporary file must be recorded');
  assert.equal(existsSync(log[1].slice('PATH:'.length)), false, 'installer must remove the valid-TMPDIR temporary file');
  checkLinks(bin, join(installHome, 'kit'));

  // A conflicting Pi agent is preserved and reported with missing TMPDIR.
  const piAgent = join(piDir, 'agents/flucastr-builder.md');
  writeFileSync(piAgent, 'existing different agent\n');
  writeFileSync(tmpLog, '');
  result = runInstall(isolated);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(piAgent, 'utf8'), 'existing different agent\n');
  assert.match(result.stderr, /Warning: pi-subagents agent conflict; leaving existing/);
  assert.equal(existsSync(missingTmp), false);
  log = readFileSync(tmpLog, 'utf8').trimEnd().split('\n');
  assert.equal(log.length, 3, 'conflict run must try invalid TMPDIR, then make one successful fallback call');
  assert.equal(log[0], `TMPDIR:${missingTmp}`);
  assert.equal(log[1], 'TMPDIR:<unset>', 'conflict fallback must run with TMPDIR absent');
  assert.match(log[2], /^PATH:.+$/);
  assert.equal(existsSync(log[2].slice('PATH:'.length)), false, 'conflict run must remove its fallback temporary file');
  checkLinks(bin, join(installHome, 'kit'));

  console.log('B22 installer TMPDIR scenarios passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
