import assert from 'node:assert/strict';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b67-'));
const home = join(temp, 'home');
const installHome = join(temp, 'install-home');
const bin = join(temp, 'bin');
const piDir = join(temp, 'pi');
const dest = join(installHome, 'kit');
const commands = ['claude-flucastr', 'codex-flucastr', 'pi-flucastr'];

const runInstall = () => spawnSync(join(kit, 'install.sh'), [], {
  encoding: 'utf8',
  env: {
    ...process.env,
    HOME: home,
    FLUCASTR_HOME: installHome,
    FLUCASTR_BIN: bin,
    PI_CODING_AGENT_DIR: piDir,
  },
});
const isLinkTo = (path, target) => lstatSync(path).isSymbolicLink() && readlinkSync(path) === target;
const reset = () => {
  rmSync(bin, { recursive: true, force: true });
  mkdirSync(bin, { recursive: true });
};

try {
  mkdirSync(home);

  // A foreign pi-flucastr (regular file, folder, or symlink to another place): left intact, warned on stderr, the other two linked.
  const foreignTarget = join(temp, 'elsewhere', 'pi-flucastr');
  mkdirSync(join(temp, 'elsewhere'), { recursive: true });
  writeFileSync(foreignTarget, 'other tool\n');
  const foreignKinds = {
    file: (path) => writeFileSync(path, 'mine, not the kit\n'),
    folder: (path) => { mkdirSync(path); writeFileSync(join(path, 'inside.txt'), 'keep\n'); },
    symlink: (path) => symlinkSync(foreignTarget, path),
  };
  for (const [kind, make] of Object.entries(foreignKinds)) {
    reset();
    const foreign = join(bin, 'pi-flucastr');
    make(foreign);
    const result = runInstall();
    assert.equal(result.status, 0, `${kind}: ${result.stderr}`);
    assert.ok(lstatSync(foreign), `${kind}: foreign entry must stay`);
    if (kind === 'file') assert.equal(readFileSync(foreign, 'utf8'), 'mine, not the kit\n', 'foreign file must stay intact');
    if (kind === 'folder') {
      assert.equal(lstatSync(foreign).isDirectory(), true, 'foreign folder must remain a folder');
      assert.equal(readFileSync(join(foreign, 'inside.txt'), 'utf8'), 'keep\n', 'foreign folder contents must stay intact');
    }
    if (kind === 'symlink') assert.equal(readlinkSync(foreign), foreignTarget, 'foreign symlink must keep its target');
    assert.ok(result.stderr.includes(foreign), `${kind}: stderr must name the path`);
    assert.match(result.stderr, /leaving it unchanged/, `${kind}: stderr must warn`);
    assert.equal(isLinkTo(join(bin, 'claude-flucastr'), join(dest, 'bin/claude-flucastr')), true, `${kind}: claude must link`);
    assert.equal(isLinkTo(join(bin, 'codex-flucastr'), join(dest, 'bin/codex-flucastr')), true, `${kind}: codex must link`);
    const summary = result.stdout.split('\n').find((line) => line.startsWith('Commands linked'));
    assert.equal(summary, `Commands linked in ${bin}: claude-flucastr, codex-flucastr`, `${kind}: summary must not name pi-flucastr`);
  }

  // Our earlier links, including one into another installation's kit/bin, and nothing at all: linked, no warnings.
  reset();
  const otherKit = join(temp, 'old-install', 'kit', 'bin');
  symlinkSync(join(otherKit, 'claude-flucastr'), join(bin, 'claude-flucastr'));
  symlinkSync(join(dest, 'bin', 'codex-flucastr'), join(bin, 'codex-flucastr'));
  const ours = runInstall();
  assert.equal(ours.status, 0, ours.stderr);
  for (const command of commands) {
    assert.equal(isLinkTo(join(bin, command), join(dest, 'bin', command)), true, `${command} must link to the new kit`);
  }
  assert.doesNotMatch(ours.stderr, /leaving it unchanged|not a Flucastr link/, 'our links must not produce warnings');
  assert.match(ours.stdout, /Commands linked in .*: claude-flucastr, codex-flucastr, pi-flucastr/);

  // Nothing present: plain install links all three.
  reset();
  const fresh = runInstall();
  assert.equal(fresh.status, 0, fresh.stderr);
  for (const command of commands) assert.ok(existsSync(join(bin, command)), `${command} must be linked`);
  assert.doesNotMatch(fresh.stderr, /leaving it unchanged|not a Flucastr link/);

  console.log('B67 installer keeps foreign commands and links ours; checks passed (temporary folders only)');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
