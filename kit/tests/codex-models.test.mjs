import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const sourceKit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-codex-models-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
try {
  const sourceConfig = readFileSync(join(sourceKit, 'models.conf'), 'utf8');
  const configRows = sourceConfig.split(/\r?\n/).filter((line) => line && !line.trimStart().startsWith('#'));
  const row = (tool, role) => configRows.find((line) => line.trim().split(/\s+/)[0] === tool && line.trim().split(/\s+/)[1] === role)?.trim().split(/\s+/);
  assert.deepEqual(row('codex', 'planner'), ['codex', 'planner', 'gpt-6.1-terra', 'high', '100000']);
  assert.deepEqual(row('codex', 'builder'), ['codex', 'builder', 'gpt-6-luna', 'high']);
  assert.deepEqual(row('claude', 'planner'), ['claude', 'planner', 'sonnet', 'high', '150000']);
  assert.deepEqual(row('claude', 'builder'), ['claude', 'builder', 'haiku', 'high', '100000']);
  assert.deepEqual(row('pi', 'planner'), ['pi', 'planner', 'gpt-6.1-terra', 'high', '100000']);
  assert.deepEqual(row('pi', 'builder'), ['pi', 'builder', 'gpt-6-luna', 'high', '100000']);

  const fakeBin = join(temp, 'fake-bin');
  mkdirSync(fakeBin);
  const capture = join(temp, 'captured.json');
  writeFileSync(join(fakeBin, 'codex'), '#!/usr/bin/env node\nrequire("node:fs").writeFileSync(process.env.CAPTURE_ARGS, JSON.stringify(process.argv.slice(2)));\n');
  chmodSync(join(fakeBin, 'codex'), 0o755);
  const home = join(temp, 'home');
  const installedHome = join(temp, 'flucastr-home');
  const installedBin = join(temp, 'installed-bin');
  const piAgentDir = join(temp, 'pi-agent');
  const installTmp = join(temp, 'tmp');
  mkdirSync(home);
  mkdirSync(installTmp);
  const env = {
    ...process.env,
    PATH: `${fakeBin}:${process.env.PATH}`,
    HOME: home,
    PI_CODING_AGENT_DIR: piAgentDir,
    FLUCASTR_HOME: installedHome,
    FLUCASTR_BIN: installedBin,
    TMPDIR: installTmp,
    CAPTURE_ARGS: capture,
  };
  const install = run(join(sourceKit, 'install.sh'), [], { env });
  assert.equal(install.status, 0, install.stderr);
  const installedKit = join(installedHome, 'kit');
  assert.equal(existsSync(join(installedKit, 'models.conf')), true);
  assert.equal(readFileSync(join(installedKit, 'models.conf'), 'utf8'), sourceConfig, 'installed models.conf must be unchanged');

  for (const [role, expectedModel] of [['planner', 'gpt-6.1-terra'], ['builder', 'gpt-6-luna']]) {
    const roleArgs = role === 'planner' ? ['codex'] : ['codex', 'builder', 'B21.1'];
    const launch = run(join(installedKit, 'bin/flucastr'), roleArgs, { env });
    assert.equal(launch.status, 0, `${role} launch failed: ${launch.stderr}`);
    const args = JSON.parse(readFileSync(capture, 'utf8'));
    const modelIndex = args.indexOf('--model');
    assert.notEqual(modelIndex, -1, `${role} launch must pass --model`);
    assert.equal(args[modelIndex + 1], expectedModel);
    assert.ok(args.includes('-c'), `${role} launch must pass Codex config override`);
    assert.ok(args.includes('model_reasoning_effort="high"'), `${role} launch must set high reasoning effort`);
  }

  console.log('Codex models configuration and installed launcher argument checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
