// B155.1: `planner` typed after the tool is rejected, because it would reach the tool as the person's message.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-planner-word-'));
const tools = ['claude', 'codex', 'pi'];
const recordOf = (tool) => join(temp, `${tool}-argv.json`);
try {
  const bin = join(temp, 'bin');
  mkdirSync(bin);
  // Fake tools record their argv; the record is deleted before each launch, so "never run" is observable.
  for (const tool of tools) {
    writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(recordOf(tool))}, JSON.stringify(process.argv.slice(2)));\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  // Runs a launcher script with args; returns its status, stderr and the fake tool's argv (null when it did not run).
  const launch = (script, tool, args) => {
    rmSync(recordOf(tool), { force: true });
    const r = spawnSync('bash', [script, ...args], { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp }, encoding: 'utf8' });
    const argv = existsSync(recordOf(tool)) ? JSON.parse(readFileSync(recordOf(tool), 'utf8')) : null;
    return { status: r.status, stderr: r.stderr, argv };
  };
  const launcher = join(kit, 'bin/flucastr');
  const rejection = (tool) => `flucastr: 'planner' is not an argument; start the planner with 'flucastr ${tool}'\n`;

  for (const tool of tools) {
    // The word alone, and with a message after it, is rejected before the tool runs.
    for (const args of [[tool, 'planner'], [tool, 'planner', 'hello']]) {
      const r = launch(launcher, tool, args);
      assert.equal(r.status, 2, `${args.join(' ')}: exit 2`);
      assert.equal(r.stderr, rejection(tool), `${args.join(' ')}: rejection message`);
      assert.equal(r.argv, null, `${args.join(' ')}: ${tool} is never run`);
    }

    // No role: the tool runs.
    const bare = launch(launcher, tool, [tool]);
    assert.equal(bare.status, 0, `${tool}: no role exits 0`);
    assert.notEqual(bare.argv, null, `${tool}: no role runs the tool`);

    // A message that only starts with the word is passed unchanged.
    const message = launch(launcher, tool, [tool, 'planner: plan this']);
    assert.equal(message.status, 0, `${tool}: message exits 0`);
    assert.ok(message.argv.includes('planner: plan this'), `${tool}: receives the message unchanged`);

    // The builder role keeps its own arguments, so the word after the handoff ID is passed on.
    const builder = launch(launcher, tool, [tool, 'builder', 'B1', 'planner']);
    assert.equal(builder.status, 0, `${tool}: builder exits 0`);
    assert.equal(builder.argv.at(-2), 'planner', `${tool}: builder receives the word`);
    assert.equal(builder.argv.at(-1), 'Build handoff B1.', `${tool}: builder keeps its handoff prompt`);
  }

  // The Claude wrapper goes through the same launcher, so the name in the message is the real tool.
  const wrapper = launch(join(kit, 'bin/claude-flucastr'), 'claude', ['planner']);
  assert.equal(wrapper.status, 2, 'claude-flucastr planner: exit 2');
  assert.equal(wrapper.stderr, rejection('claude'), 'claude-flucastr planner: rejection message');
  assert.equal(wrapper.argv, null, 'claude-flucastr planner: claude is never run');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log("launcher planner word: 'planner' after the tool is rejected; messages and builder launches pass through");
