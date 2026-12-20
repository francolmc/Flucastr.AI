import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-dev-events-pi-'));
const launcher = join(kit, 'bin/flucastr');
const capture = join(temp, 'captured.json');
const fakeBin = join(temp, 'bin');
mkdirSync(fakeBin);
for (const tool of ['pi', 'claude', 'codex']) {
  const file = join(fakeBin, tool);
  writeFileSync(file, `#!/bin/sh\nprintf '%s\\n' "$@" > "$CAPTURE"\n`);
  spawnSync('chmod', ['+x', file]);
}
const envBase = { ...process.env, PATH: `${fakeBin}:${process.env.PATH}`, CAPTURE: capture, HOME: join(temp, 'home') };
mkdirSync(envBase.HOME);
const runPi = (args, env = {}) => spawnSync(launcher, ['pi', ...args], { encoding: 'utf8', env: { ...envBase, ...env } });
const args = () => readFileSync(capture, 'utf8').trimEnd().split('\n');
const piExtension = join(kit, 'extensions/dev-events-pi.ts');

const originalHome = process.env.HOME;
process.env.HOME = envBase.HOME;

try {
  // Explicit opt-in only; no environment value other than exactly "1" loads it.
  for (const value of [undefined, '', '0', 'true', '01']) {
    const result = runPi([], value === undefined ? {} : { FLUCASTR_DEV_EVENTS: value });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(args().includes(piExtension), false, `unexpectedly enabled for ${value}`);
    assert.equal(readFileSync(capture, 'utf8').includes('dev-events-store'), false);
    assert.equal(existsSync(join(envBase.HOME, '.flucastr/dev-events')), false, 'disabled extension created the store');
  }
  assert.equal(runPi([], { FLUCASTR_DEV_EVENTS: '1' }).status, 0);
  assert.equal(args().filter(x => x === piExtension).length, 1);
  assert.equal(existsSync(join(envBase.HOME, '.flucastr/dev-events')), false, 'launcher eagerly created the store');
  for (const tool of ['claude', 'codex']) {
    const result = spawnSync(launcher, [tool], { encoding: 'utf8', env: { ...envBase, FLUCASTR_DEV_EVENTS: '1' } });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(capture, 'utf8').includes(piExtension), false, `${tool} got experimental extension`);
  }
  assert.equal(runPi(['builder', 'B50.3'], { FLUCASTR_DEV_EVENTS: '1' }).status, 0);
  assert.equal(args().includes(piExtension), false, 'Pi builder got experimental extension');

  // Load the extension factory against an isolated mock store and fake Pi API.
  const source = readFileSync(piExtension, 'utf8').replace(
    /^import \{ createDevEventsStore \} from "\.\/dev-events-store\.mjs";\s*/,
    'const createDevEventsStore = globalThis.__createDevEventsStore;\n',
  );
  const storeCalls = [];
  const instances = [];
  globalThis.__createDevEventsStore = directory => {
    instances.push(directory);
    return {
      record: async row => { storeCalls.push({ ...row }); },
      cleanup: async () => { storeCalls.push('cleanup'); },
    };
  };
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
  const { default: register } = await import(moduleUrl);
  const handlers = new Map();
  let customTool;
  register({ on: (name, fn) => handlers.set(name, fn), registerTool: tool => { customTool = tool; } });
  assert.deepEqual([...handlers.keys()].sort(), ['session_shutdown', 'session_start', 'tool_execution_end']);
  await handlers.get('session_start')({ reason: 'startup', sessionFile: '/private/session' }, {});
  await handlers.get('session_shutdown')({ reason: 'quit' }, {});
  await handlers.get('tool_execution_end')({ toolName: 'bash', isError: false, result: '/private/output' }, {});
  await handlers.get('tool_execution_end')({ toolName: 'bash', isError: true, result: '/private/output' }, {});
  assert.deepEqual(storeCalls, [
    { category: 'session_start', source: 'automatic' },
    { category: 'session_end', source: 'automatic' },
    { category: 'technical_error', source: 'automatic' },
  ]);
  assert.ok(instances.every(p => p === join(envBase.HOME, '.flucastr/dev-events')));
  assert.equal(JSON.stringify(storeCalls).includes('/private'), false, 'private event data was retained');

  assert.equal(customTool.name, 'record_repeated_confirmation');
  assert.deepEqual(customTool.parameters, { type: 'object', properties: {}, additionalProperties: false });
  let accepted = false;
  const execute = () => customTool.execute('fake-id', {}, undefined, undefined, {
    ui: { confirm: async () => accepted },
  });
  const beforeReject = storeCalls.length;
  await execute();
  assert.equal(storeCalls.length, beforeReject, 'rejection wrote a record');
  accepted = true;
  await execute();
  assert.deepEqual(storeCalls.at(-1), { category: 'repeated_confirmation', source: 'manual' });
  const beforeNoUI = storeCalls.length;
  await customTool.execute('fake-id', {}, undefined, undefined, {});
  assert.equal(storeCalls.length, beforeNoUI, 'missing UI wrote a record');
  let noUiConfirmCalls = 0;
  await customTool.execute('fake-id', {}, undefined, undefined, {
    hasUI: false,
    ui: { confirm: async () => { noUiConfirmCalls++; return true; } },
  });
  assert.equal(noUiConfirmCalls, 0, 'confirmation was attempted despite hasUI=false');
  assert.equal(storeCalls.length, beforeNoUI, 'no-UI context wrote a manual record');
  assert.equal(storeCalls.includes('cleanup'), false, 'extension ran cleanup separately after record');

  // Actual store errors remain generic and cannot escape into Pi's event loop.
  globalThis.__createDevEventsStore = () => ({
    // Models an exception after durable write: the extension must not claim
    // that no record exists or expose any details from the underlying error.
    record: async () => { throw new Error('/secret/path'); },
    cleanup: async () => { throw new Error('should not run'); },
  });
  const failingUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
  const { default: failingRegister } = await import(`${failingUrl}#failure`);
  const failingHandlers = new Map();
  let failingTool;
  failingRegister({ on: (name, fn) => failingHandlers.set(name, fn), registerTool: tool => { failingTool = tool; } });
  const notices = [];
  await assert.doesNotReject(failingHandlers.get('session_start')({}, { ui: { notify: (...x) => notices.push(x) } }));
  assert.deepEqual(notices, [['Flucastr dev-events write failed or outcome is uncertain; Pi continues.', 'warning']]);
  assert.equal(JSON.stringify(notices).includes('/secret'), false);
  const failedTool = await failingTool.execute('fake-id', {}, undefined, undefined, {
    ui: { confirm: async () => true, notify: (...x) => notices.push(x) },
  });
  assert.match(failedTool.content[0].text, /outcome is uncertain/);
  assert.equal(failedTool.content[0].text.includes('/secret'), false);

  // Without UI, the generic failure still reaches stderr and does not escape.
  const errors = [];
  const oldConsoleError = console.error;
  console.error = (...x) => errors.push(x);
  try {
    await assert.doesNotReject(failingHandlers.get('session_start')({}, {}));
  } finally { console.error = oldConsoleError; }
  assert.deepEqual(errors, [['Flucastr dev-events write failed or outcome is uncertain; Pi continues.']]);
  assert.equal(JSON.stringify(errors).includes('/secret'), false);

  // Pi can expose a notify function even when there is no UI; do not silently
  // drop failure warnings in that case.
  const noUiErrors = [];
  const beforeNoUiNotice = notices.length;
  console.error = (...x) => noUiErrors.push(x);
  try {
    await assert.doesNotReject(failingHandlers.get('session_start')({}, {
      hasUI: false,
      ui: { notify: () => { throw new Error('no-op notify should not be invoked'); } },
    }));
  } finally { console.error = oldConsoleError; }
  assert.equal(notices.length, beforeNoUiNotice);
  assert.deepEqual(noUiErrors, [['Flucastr dev-events write failed or outcome is uncertain; Pi continues.']]);

  console.log('PASS: opt-in Pi-only launcher, lifecycle/error categories, manual confirmation gate, privacy, uncertainty-safe failures and retention delegation');
} finally {
  delete globalThis.__createDevEventsStore;
  if (originalHome === undefined) delete process.env.HOME;
  else process.env.HOME = originalHome;
  rmSync(temp, { recursive: true, force: true });
}
