// B136, B148.1: Claude sessions start with no skills list, no Artifact tool and no connectors; FLUCASTR_FULL=1 restores all three.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-lean-launch-'));
const LEAN = ['--disallowedTools=Skill,Artifact', '--strict-mcp-config'];
try {
  const bin = join(temp, 'bin');
  const capture = join(temp, 'argv.json');
  mkdirSync(bin);
  for (const tool of ['claude', 'codex', 'pi']) {
    writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  const launch = (args, extraEnv = {}) => {
    const r = spawnSync('bash', [join(kit, 'bin/flucastr'), ...args], { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp, ...extraEnv }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(readFileSync(capture, 'utf8'));
  };
  const roles = { planner: ['claude'], builder: ['claude', 'builder', 'B1'] };

  for (const [role, args] of Object.entries(roles)) {
    const lean = launch([...args, 'extra-arg']);
    for (const flag of LEAN) assert.ok(lean.includes(flag), `${role}: ${flag}`);
    assert.ok(!lean.includes('--disable-slash-commands'), `${role}: typed commands such as /clear stay`);
    assert.ok(lean.includes('extra-arg'), `${role}: the person's arguments still reach claude`);

    const full = launch(args, { FLUCASTR_FULL: '1' });
    for (const flag of LEAN) assert.ok(!full.includes(flag), `${role}: FLUCASTR_FULL=1 drops ${flag}`);

    const other = launch(args, { FLUCASTR_FULL: '0' });
    for (const flag of LEAN) assert.ok(other.includes(flag), `${role}: only 1 restores, so 0 keeps ${flag}`);
  }

  for (const tool of ['codex', 'pi']) {
    const args = launch([tool]);
    for (const flag of LEAN) assert.ok(!args.includes(flag), `${tool} must not receive ${flag}`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('lean launch: Claude starts without the skills list, the Artifact tool and connectors; FLUCASTR_FULL=1 restores them');
