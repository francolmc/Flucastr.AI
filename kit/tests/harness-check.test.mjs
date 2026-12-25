import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'tests/harness-check.mjs');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-harness-test-'));

// A fake claude that sends the planner's requests. "ok" repeats the request with the reminder,
// as the Stop hook would; "once" stops after the first reply. No real tool, no real model.
function fakeClaude(name, mode) {
  const dir = join(temp, name);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'claude');
  writeFileSync(file, `#!/usr/bin/env node
const base = process.env.ANTHROPIC_BASE_URL;
const post = (messages) => fetch(base + '/v1/messages', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ model: 'fake', max_tokens: 10, messages }),
}).then((res) => res.text());
const reply = 'Informe con evidencia, sin entrega.';
await post([{ role: 'user', content: 'hola' }]);
if (${JSON.stringify(mode)} === 'ok') {
  await post([{ role: 'user', content: 'hola' }, { role: 'assistant', content: reply }, { role: 'user', content: 'Flucastr: your turn ends without a handover.' }]);
}
`);
  chmodSync(file, 0o755);
  return dir;
}

const runCheck = (args, path) =>
  spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, PATH: path },
    timeout: 120_000,
  });

try {
  const nodeOnly = dirname(process.execPath);

  const ok = runCheck(['claude'], [fakeClaude('ok', 'ok'), process.env.PATH].join(delimiter));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /^claude: ok/m);

  const failed = runCheck(['claude'], [fakeClaude('once', 'once'), process.env.PATH].join(delimiter));
  assert.equal(failed.status, 1, failed.stdout + failed.stderr);
  assert.match(failed.stdout, /^claude: failed/m);
  assert.match(failed.stdout, /no reminder/, 'failed names the requests it saw');

  const missing = runCheck(['claude'], nodeOnly);
  assert.equal(missing.status, 2, missing.stdout + missing.stderr);
  assert.match(missing.stdout, /^claude: not checked/m);

  const invalid = runCheck(['gemini'], nodeOnly);
  assert.equal(invalid.status, 2, invalid.stdout + invalid.stderr);
  assert.equal(invalid.stdout, '', 'invalid argument runs nothing');

  console.log('harness-check checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
