// Special characters in the kit path: the installer and the launcher must put the exact kit path
// into the agent prompts. Covers &, |, \, a space and ' in the FLUCASTR_HOME folder name, plus a
// plain path as the baseline. Fake claude captures argv; no model, no network, no real home.
// Not covered: whether a real model follows the prompt; real Pi or Codex; newline in the path.

import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const kit = resolve(new URL('..', import.meta.url).pathname);
const sourceBuilder = readFileSync(join(kit, 'agents/builder.md'), 'utf8');
const sourcePlanner = readFileSync(join(kit, 'agents/planner.md'), 'utf8');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b65-'));

const cases = {
  plain: 'plain',
  ampersand: 'a&b',
  pipe: 'a|b',
  backslash: 'a\\b',
  space: 'a b',
  quote: "a'b",
};

const fakeBin = join(temp, 'fake-bin');
mkdirSync(fakeBin);
const capture = join(temp, 'claude-argv.json');
writeFileSync(join(fakeBin, 'claude'), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(process.env.CAPTURE_ARGV, JSON.stringify(process.argv.slice(2)));\n`);
chmodSync(join(fakeBin, 'claude'), 0o755);

const expectExact = (text, kitPath, source, label) => {
  // The launcher reads the agent with $(< file), which drops trailing newlines.
  const expected = source.split('{{KIT}}').join(kitPath).replace(/\n+$/, '');
  assert.equal(text.includes('{{KIT}}'), false, `${label} must not contain {{KIT}}`);
  assert.ok(text.includes(kitPath), `${label} must contain the exact kit path`);
  assert.ok(text.includes(expected), `${label} must keep the rest of the text intact`);
};

try {
  for (const [name, folder] of Object.entries(cases)) {
    const base = join(temp, name);
    mkdirSync(base);
    const home = join(base, 'home');
    const installHome = join(base, folder);
    const bin = join(base, 'bin');
    const piDir = join(base, 'pi');
    mkdirSync(home);
    const env = {
      ...process.env,
      HOME: home,
      FLUCASTR_HOME: installHome,
      FLUCASTR_BIN: bin,
      PI_CODING_AGENT_DIR: piDir,
      PATH: `${fakeBin}:${process.env.PATH}`,
      CAPTURE_ARGV: capture,
    };
    const kitPath = join(installHome, 'kit');

    const install = spawnSync(join(kit, 'install.sh'), [], { encoding: 'utf8', env });
    assert.equal(install.status, 0, `${name}: install failed: ${install.stderr}`);

    const builderMd = readFileSync(join(kitPath, 'agents/builder.md'), 'utf8');
    expectExact(builderMd, kitPath, sourceBuilder, `${name}: installed builder.md`);
    const piBuilder = readFileSync(join(piDir, 'agents/flucastr-builder.md'), 'utf8');
    assert.equal(piBuilder.includes('{{KIT}}'), false, `${name}: pi agent must not contain {{KIT}}`);
    assert.ok(piBuilder.includes(kitPath), `${name}: pi agent must contain the exact kit path`);

    const launcher = join(kitPath, 'bin/flucastr');
    for (const args of [['claude', 'builder', 'T1'], ['claude']]) {
      rmSync(capture, { force: true });
      const run = spawnSync(launcher, args, { encoding: 'utf8', env });
      assert.equal(run.status, 0, `${name}: launcher ${args.join(' ')} failed: ${run.stderr}`);
      const argv = JSON.parse(readFileSync(capture, 'utf8'));
      const i = argv.indexOf('--append-system-prompt');
      assert.notEqual(i, -1, `${name}: launch must pass --append-system-prompt`);
      const source = args.includes('builder') ? sourceBuilder : sourcePlanner;
      expectExact(argv[i + 1], kitPath, source, `${name}: ${args.join(' ')} prompt`);
      assert.ok(argv[i + 1].includes('Your handoff ID is: T1') === args.includes('builder'), `${name}: handoff ID line`);
    }
  }
  console.log(`special-paths: ${Object.keys(cases).length} path cases passed`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
