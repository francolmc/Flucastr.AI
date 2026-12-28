// B115: the planner launcher hands each tool the builder's model and effort from models.conf.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-builder-launch-'));
try {
  const bin = join(temp, 'bin');
  const capture = join(temp, 'argv.json');
  mkdirSync(bin);
  for (const tool of ['claude', 'codex']) {
    writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  const launch = (kitDir, tool) => {
    const r = spawnSync('bash', [join(kitDir, 'bin/flucastr'), tool], { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(readFileSync(capture, 'utf8'));
  };
  const withConf = (name, rows) => {
    const copy = join(temp, name);
    cpSync(kit, copy, { recursive: true });
    writeFileSync(join(copy, 'models.conf'), rows);
    return copy;
  };
  const agentOf = (args) => JSON.parse(args[args.indexOf('--agents') + 1])['flucastr-builder'];

  const claude = launch(kit, 'claude');
  const agent = agentOf(claude);
  assert.equal(agent.model, 'haiku');
  assert.equal(agent.effort, 'high');
  assert.equal(agent.maxTurns, 80, 'B131.4: Claude builder turn cap');
  assert.ok(agent.prompt.startsWith('# Flucastr builder') && !agent.prompt.includes('{{KIT}}') && agent.prompt.includes(`${kit}/directives/handoff.md`));
  assert.match(claude[claude.indexOf('--append-system-prompt') + 1], /subagent_type flucastr-builder and no model override/);

  const codex = launch(kit, 'codex').join('\n');
  assert.ok(codex.includes('call spawn_agent with fork_turns "none", model "gpt-6-luna", reasoning_effort "high", agent_type "flucastr-builder" ('), 'Codex spawn line');
  assert.ok(codex.includes(`Read ${kit}/agents/builder.md and follow it.`), 'Codex builder message');

  const changed = withConf('changed', 'claude builder sonnet low\ncodex builder other-model medium\n');
  assert.deepEqual([agentOf(launch(changed, 'claude')).model, agentOf(launch(changed, 'claude')).effort], ['sonnet', 'low']);
  assert.ok(launch(changed, 'codex').join('\n').includes('fork_turns "none", model "other-model", reasoning_effort "medium", agent_type "flucastr-builder" ('));

  const unset = withConf('unset', 'claude builder - -\ncodex builder - -\n');
  const bare = agentOf(launch(unset, 'claude'));
  assert.ok(!('model' in bare) && !('effort' in bare), 'no configuration leaves the tool defaults');
  assert.equal(bare.maxTurns, 80, 'B131.4: the turn cap holds with rows of "-"');
  assert.ok(launch(unset, 'codex').join('\n').includes('call spawn_agent with fork_turns "none", agent_type "flucastr-builder" ('));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('builder launch: Claude and Codex receive the configured builder model and effort');
