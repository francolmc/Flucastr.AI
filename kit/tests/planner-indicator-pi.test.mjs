import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const extensionPath = resolve(new URL('../extensions/planner-indicator.ts', import.meta.url).pathname);
let source = readFileSync(extensionPath, 'utf8');
source = source.replace(/^import type .*;\s*/m, '').replace('function (pi: ExtensionAPI)', 'function (pi)');
const extensionUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { default: register } = await import(extensionUrl);
const handlers = new Map();
register({ on: (event, callback) => handlers.set(event, callback) });
assert.equal(handlers.has('session_start'), true, 'indicator is not connected to Pi session_start');

for (const reason of ['startup', 'resume']) {
  const statuses = [];
  await handlers.get('session_start')({ reason }, {
    ui: { setStatus: (...args) => statuses.push(args) },
  });
  assert.deepEqual(statuses, [['flucastr-planner', 'Flucastr · Planner']], `${reason} did not set the expected footer status`);
}

console.log('Pi planner indicator extension event and footer status passed (deterministic mock)');
