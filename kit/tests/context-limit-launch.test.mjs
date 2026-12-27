// B124.1: the planner launcher passes each tool the context_warn limit from models.conf; the Stop hook honours it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-context-limit-'));
const tools = ['claude', 'codex', 'pi'];
try {
  const bin = join(temp, 'bin');
  mkdirSync(bin);
  // Fake tools record whether FLUCASTR_CONTEXT_WARN reaches them, and its value.
  for (const tool of tools) {
    const capture = join(temp, `${tool}-env.json`);
    writeFileSync(join(bin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify({ set: 'FLUCASTR_CONTEXT_WARN' in process.env, value: process.env.FLUCASTR_CONTEXT_WARN ?? null }));\n`);
    chmodSync(join(bin, tool), 0o755);
  }
  const launch = (kitDir, tool, extraEnv = {}) => {
    const r = spawnSync('bash', [join(kitDir, 'bin/flucastr'), tool], { cwd: temp, env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp, ...extraEnv }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(readFileSync(join(temp, `${tool}-env.json`), 'utf8'));
  };
  const withConf = (name, rows) => {
    const copy = join(temp, name);
    cpSync(kit, copy, { recursive: true });
    writeFileSync(join(copy, 'models.conf'), rows);
    return copy;
  };
  // The Stop hook's notice for a transcript whose last reply used `tokens` input tokens, or '' when silent.
  const noticeOf = (limit, tokens) => {
    const transcript = join(temp, `transcript-${limit}-${tokens}.jsonl`);
    writeFileSync(transcript, JSON.stringify({ type: 'assistant', message: { usage: { input_tokens: tokens, output_tokens: 1 } } }) + '\n');
    const r = spawnSync(process.execPath, [join(kit, 'hooks/turn-handover.mjs')], {
      input: JSON.stringify({ transcript_path: transcript, last_assistant_message: 'Done.\n✅ ok' }),
      env: { PATH: process.env.PATH, FLUCASTR_CONTEXT_WARN: limit },
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout === '' ? '' : JSON.parse(r.stdout).systemMessage;
  };

  // No variable from the person: each planner receives its models.conf value.
  const received = {};
  for (const tool of tools) received[tool] = launch(kit, tool);
  assert.deepEqual(received.claude, { set: true, value: '150000' }, 'claude planner: 150000');
  assert.deepEqual(received.codex, { set: true, value: '100000' }, 'codex planner: 100000');
  assert.deepEqual(received.pi, { set: true, value: '100000' }, 'pi planner: 100000');

  // The hook notices one token under the received limit silently, and at the limit with the notice.
  for (const tool of tools) {
    const limit = Number(received[tool].value);
    assert.equal(noticeOf(String(limit), limit - 1), '', `${tool}: one token under the limit is silent`);
    assert.match(noticeOf(String(limit), limit) ?? '', /resends about \d+k tokens/, `${tool}: at the limit the notice shows`);
  }

  // A value the person sets is passed unchanged, including 0 (notice off).
  for (const value of ['5000', '0']) {
    for (const tool of tools) {
      assert.deepEqual(launch(kit, tool, { FLUCASTR_CONTEXT_WARN: value }), { set: true, value }, `${tool}: person's ${value} wins`);
    }
  }

  // A planner row without a fifth column, or with "-", leaves the variable unset.
  const unset = withConf('unset', 'claude planner sonnet high\npi planner gpt-6.1-terra high -\ncodex planner gpt-6.1-terra high -\n');
  for (const tool of tools) {
    assert.deepEqual(launch(unset, tool), { set: false, value: null }, `${tool}: no fifth column leaves it unset`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('context limit launch: planners receive models.conf context_warn; the Stop hook honours it at the limit');
