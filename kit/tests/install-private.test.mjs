import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b70-'));
const mode = (path) => statSync(path).mode & 0o777;

// Run install.sh under umask 022 with every location inside the temporary folder.
const runInstall = ({ home, homeDir, bin, pi }) => {
  const env = {
    ...process.env,
    HOME: home,
    FLUCASTR_BIN: bin,
    PI_CODING_AGENT_DIR: pi,
  };
  delete env.FLUCASTR_HOME;
  if (homeDir !== undefined) env.FLUCASTR_HOME = homeDir;
  return spawnSync('/bin/sh', ['-c', 'umask 022 && exec "$0"', join(kit, 'install.sh')], { encoding: 'utf8', env });
};

try {
  // Scenario 1: a missing custom FLUCASTR_HOME is created private.
  {
    const home = join(temp, 's1-home');
    const custom = join(temp, 's1-custom-home');
    mkdirSync(home);
    const result = runInstall({ home, homeDir: custom, bin: join(temp, 's1-bin'), pi: join(temp, 's1-pi') });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(mode(custom), 0o700);
  }

  // Scenario 2: the default folder is private whether it is created or already existed at 755.
  {
    const home = join(temp, 's2-home-new');
    mkdirSync(home);
    let result = runInstall({ home, bin: join(temp, 's2-bin-new'), pi: join(temp, 's2-pi-new') });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(mode(join(home, '.flucastr')), 0o700);

    const existing = join(temp, 's2-home-existing');
    mkdirSync(existing);
    mkdirSync(join(existing, '.flucastr'));
    chmodSync(join(existing, '.flucastr'), 0o755);
    result = runInstall({ home: existing, bin: join(temp, 's2-bin-existing'), pi: join(temp, 's2-pi-existing') });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(mode(join(existing, '.flucastr')), 0o700);
  }

  // Scenario 3: an existing custom folder at 755 keeps its mode and gets a warning that names it.
  {
    const home = join(temp, 's3-home');
    const custom = join(temp, 's3-custom-home');
    mkdirSync(home);
    mkdirSync(custom);
    chmodSync(custom, 0o755);
    const result = runInstall({ home, homeDir: custom, bin: join(temp, 's3-bin'), pi: join(temp, 's3-pi') });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(mode(custom), 0o755);
    assert.match(result.stderr, /Warning:/);
    assert.ok(result.stderr.includes(custom), 'the warning must name the custom folder');
  }

  // An existing custom folder that is already private stays private and gets no privacy warning.
  {
    const home = join(temp, 's3b-home');
    const custom = join(temp, 's3b-custom-home');
    mkdirSync(home);
    mkdirSync(custom);
    chmodSync(custom, 0o700);
    const result = runInstall({ home, homeDir: custom, bin: join(temp, 's3b-bin'), pi: join(temp, 's3b-pi') });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(mode(custom), 0o700);
    assert.doesNotMatch(result.stderr, /not private/);
  }

  // Scenario 4: the default install lets the usage store accept its folder and round-trip a fictional snapshot.
  {
    const home = join(temp, 's4-home');
    mkdirSync(home);
    const result = runInstall({ home, bin: join(temp, 's4-bin'), pi: join(temp, 's4-pi') });
    assert.equal(result.status, 0, result.stderr);
    const installed = join(home, '.flucastr', 'kit', 'extensions');
    const { createUsageStore } = await import(pathToFileURL(join(installed, 'usage-store.mjs')).href);
    const { createUsageSnapshot } = await import(pathToFileURL(join(installed, 'usage-accounting.mjs')).href);
    const store = createUsageStore({ home, projectPath: '/fictional/p' });
    const snapshot = createUsageSnapshot({
      sessionId: 'fake-session',
      reference: 1,
      builderCoverage: 'complete',
      metrics: { input: { value: 3, provenance: 'reported' } },
    });
    const saved = await store.save(snapshot);
    assert.equal(saved.saved, true);
    assert.deepEqual(await store.list(), [snapshot]);
  }

  console.log('B70 installer private-folder scenarios passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
