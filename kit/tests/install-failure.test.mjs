import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b66-'));
const home = join(temp, 'home');
const installHome = join(temp, 'install-home');
const bin = join(temp, 'bin');
const piDir = join(temp, 'pi');
const fakeBin = join(temp, 'fake-bin');
const dest = join(installHome, 'kit');

const listTree = (dir, base = dir) => readdirSync(dir).sort().flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? listTree(path, base) : [path.slice(base.length + 1)];
});
const leftovers = () => readdirSync(installHome).filter((name) => name.startsWith('kit.new.') || name === 'kit.prev');
const runInstall = (extraPath = '') => spawnSync(join(kit, 'install.sh'), [], {
  encoding: 'utf8',
  env: {
    ...process.env,
    HOME: home,
    FLUCASTR_HOME: installHome,
    FLUCASTR_BIN: bin,
    PI_CODING_AGENT_DIR: piDir,
    PATH: extraPath ? `${extraPath}:${process.env.PATH}` : process.env.PATH,
  },
});
const fakeCommand = (name) => {
  const path = join(fakeBin, name);
  writeFileSync(path, '#!/bin/sh\nexit 1\n');
  chmodSync(path, 0o755);
};

try {
  mkdirSync(home);
  mkdirSync(fakeBin);

  // Fresh destination: a clean install leaves no temporary or backup folders.
  let result = runInstall();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(dest, 'install.sh')), false);
  assert.equal(existsSync(join(dest, 'agents/builder.md')), true);
  assert.deepEqual(leftovers(), [], 'fresh install must leave no kit.new.* or kit.prev');

  // An installed kit with a marker; a failing sed or cp must leave it intact.
  const marker = join(dest, 'MARK');
  const builder = join(dest, 'agents/builder.md');
  const builderBefore = readFileSync(builder, 'utf8');
  writeFileSync(marker, 'marker\n');
  const before = listTree(dest);
  for (const failing of ['sed', 'cp']) {
    fakeCommand(failing);
    result = runInstall(fakeBin);
    assert.notEqual(result.status, 0, `${failing} failure must make install fail`);
    assert.equal(existsSync(marker), true, `${failing} failure must keep the installed kit`);
    assert.deepEqual(listTree(dest), before, `${failing} failure must keep the file list identical`);
    assert.equal(readFileSync(builder, 'utf8'), builderBefore, `${failing} failure must keep builder.md unchanged`);
    assert.deepEqual(leftovers(), [], `${failing} failure must leave no kit.new.* or kit.prev`);
    rmSync(join(fakeBin, failing));
  }

  // A failing swap (the first move into the kit folder) must put the previous kit back.
  const realMv = spawnSync('sh', ['-c', 'command -v mv'], { encoding: 'utf8' }).stdout.trim();
  const seen = join(temp, 'mv-seen');
  writeFileSync(join(fakeBin, 'mv'), `#!/bin/sh\nfor last; do :; done\ncase "$last" in */kit) if [ ! -e "${seen}" ]; then : > "${seen}"; exit 1; fi;; esac\nexec ${realMv} "$@"\n`);
  chmodSync(join(fakeBin, 'mv'), 0o755);
  result = runInstall(fakeBin);
  assert.notEqual(result.status, 0, 'mv failure must make install fail');
  assert.ok(result.stderr.includes('the previous kit was restored'), result.stderr);
  assert.equal(existsSync(marker), true, 'mv failure must restore the installed kit');
  assert.deepEqual(listTree(dest), before, 'mv failure must restore the identical file list');
  assert.deepEqual(leftovers(), [], 'mv failure must leave no kit.new.* or kit.prev');
  rmSync(join(fakeBin, 'mv'));

  // A good reinstall replaces the kit and resolves the builder's paths.
  result = runInstall();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(marker), false, 'good reinstall must replace the installed kit');
  assert.equal(existsSync(join(dest, 'install.sh')), false);
  assert.equal(readFileSync(builder, 'utf8').includes('{{KIT}}'), false, 'builder.md must not contain {{KIT}}');
  assert.ok(readFileSync(builder, 'utf8').includes(`${dest}/`), 'builder.md must point at the installed kit');
  assert.deepEqual(leftovers(), [], 'good reinstall must leave no kit.new.* or kit.prev');

  console.log('B66 installer failure scenarios passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
