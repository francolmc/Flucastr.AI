import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createDevEventsStore, DEV_EVENTS_STORE_LIMITS } from '../extensions/dev-events-store.mjs';

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const moduleUrl = new URL('../extensions/dev-events-store.mjs', import.meta.url).href;
const category = 'technical_error';
const fixed = new Date('2025-01-20T12:00:00.000Z');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const temp = async () => fs.mkdtemp(path.join(os.tmpdir(), 'dev-events-test-'));
const readRows = async dir => {
  const text = await fs.readFile(path.join(dir, 'events.jsonl'), 'utf8');
  return text ? text.trimEnd().split('\n').map(line => JSON.parse(line)) : [];
};

async function testPrivateValidation() {
  const base = await temp();
  const dir = path.join(base, 'store');
  const store = createDevEventsStore(dir, { now: () => fixed });
  const event = await store.record({ category, source: 'automatic' });
  assert.equal(event.occurredAt, fixed.toISOString());
  assert.deepEqual(Object.keys(event).sort(), ['category', 'occurredAt', 'source']);
  assert.equal((await fs.stat(dir)).mode & 0o777, process.platform === 'win32' ? (await fs.stat(dir)).mode & 0o777 : 0o700);
  assert.equal((await fs.stat(path.join(dir, 'events.jsonl'))).mode & 0o777, process.platform === 'win32' ? (await fs.stat(path.join(dir, 'events.jsonl'))).mode & 0o777 : 0o600);
  for (const invalid of [
    { category, source: 'manual', text: 'no' }, { category, source: 'manual', path: '/secret' },
    { category: 'unknown', source: 'manual' }, { category, source: 'unknown' },
    { category: 'session_start', source: 'automatic', args: ['x'] },
  ]) await assert.rejects(store.record(invalid));
  assert.equal((await readRows(dir)).length, 1);
  await fs.rm(base, { recursive: true, force: true });
}

async function testAgeSizeAndDateOrder() {
  const base = await temp(); const dir = path.join(base, 'events');
  const now = new Date('2025-02-01T00:00:00.000Z');
  const store = createDevEventsStore(dir, { now: () => now });
  const old = new Date(now.getTime() - DEV_EVENTS_STORE_LIMITS.maxAgeMs - 1);
  const recent = new Date(now.getTime() - 1000);
  // Intentionally store out of timestamp order; cleanup must size-trim oldest timestamps.
  await fs.mkdir(dir, { mode: 0o700 });
  const records = [
    { occurredAt: recent.toISOString(), source: 'manual', category },
    { occurredAt: new Date(now.getTime() - 500).toISOString(), source: 'automatic', category: 'session_start' },
    { occurredAt: old.toISOString(), source: 'manual', category: 'session_end' },
  ];
  await fs.writeFile(path.join(dir, 'events.jsonl'), records.map(x => JSON.stringify(x)).join('\n') + '\n', { mode: 0o600 });
  await store.cleanup();
  let rows = await readRows(dir);
  assert.equal(rows.length, 2);
  assert.ok(rows.every(row => Date.parse(row.occurredAt) >= now.getTime() - DEV_EVENTS_STORE_LIMITS.maxAgeMs));
  assert.ok(Date.parse(rows[0].occurredAt) < Date.parse(rows[1].occurredAt));
  // Oversized valid fixture verifies byte trimming deterministically, without waiting.
  const bulk = Array.from({ length: 16000 }, (_, i) => ({
    occurredAt: new Date(now.getTime() - 16000 + i).toISOString(),
    source: i % 2 ? 'manual' : 'automatic', category,
  }));
  await fs.writeFile(path.join(dir, 'events.jsonl'), bulk.map(x => JSON.stringify(x)).join('\n') + '\n', { mode: 0o600 });
  await store.cleanup();
  const bytes = (await fs.stat(path.join(dir, 'events.jsonl'))).size;
  assert.ok(bytes <= DEV_EVENTS_STORE_LIMITS.maxBytes);
  rows = await readRows(dir);
  assert.ok(rows.length < bulk.length);
  assert.equal(rows.at(-1).occurredAt, bulk.at(-1).occurredAt);
  await fs.rm(base, { recursive: true, force: true });
}

async function testMultiProcessSerialization() {
  const base = await temp(); const dir = path.join(base, 'parallel');
  const script = `import { createDevEventsStore } from ${JSON.stringify(moduleUrl)};\nconst s=createDevEventsStore(process.argv[1]);\nawait s.record({category:'technical_error',source:'manual'});`;
  const children = Array.from({ length: 12 }, () => spawn(process.execPath, ['--input-type=module', '-e', script, dir], { cwd: rootDir, stdio: 'ignore' }));
  const exits = await Promise.all(children.map(child => new Promise(resolve => child.on('exit', code => resolve(code)))));
  // Contention is explicitly allowed to fail, but each reported success must remain present.
  const successes = exits.filter(code => code === 0).length;
  assert.ok(successes > 0, `no process acquired lock: ${exits}`);
  assert.equal((await readRows(dir)).length, successes);
  await fs.rm(base, { recursive: true, force: true });
}

async function testUnsafePathsAndIO() {
  const base = await temp();
  const outside = path.join(base, 'outside'); await fs.mkdir(outside);
  const target = path.join(outside, 'untouched'); await fs.writeFile(target, 'keep');
  const link = path.join(base, 'link'); await fs.symlink(outside, link);
  await assert.rejects(createDevEventsStore(path.join(link, 'nested', 'store')).record({ category, source: 'manual' }));
  assert.equal(await fs.readFile(target, 'utf8'), 'keep');

  const dir = path.join(base, 'secure'); const store = createDevEventsStore(dir, { now: () => fixed });
  await store.record({ category, source: 'manual' });
  const file = path.join(dir, 'events.jsonl');
  const content = await fs.readFile(file, 'utf8');
  const symlink = path.join(base, 'redirect'); await fs.symlink(target, symlink);
  await fs.unlink(file); await fs.symlink(symlink, file);
  await assert.rejects(store.cleanup());
  assert.equal(await fs.readFile(target, 'utf8'), 'keep');
  await fs.unlink(file); await fs.writeFile(file, content, { mode: 0o600 });
  if (process.platform !== 'win32') {
    await fs.chmod(file, 0o644);
    await assert.rejects(store.cleanup(), /permissions are insecure/);
    await fs.chmod(file, 0o600);
    await fs.chmod(dir, 0o755);
    await assert.rejects(store.cleanup(), /permissions are insecure/);
    await fs.chmod(dir, 0o700);
  }
  // A non-empty lock is never cleaned recursively or removed.
  const lock = path.join(dir, '.events.lock'); await fs.mkdir(lock, { mode: 0o700 });
  const foreign = path.join(lock, 'foreign'); await fs.writeFile(foreign, 'keep');
  await assert.rejects(store.record({ category, source: 'manual' }), /lock exists/);
  assert.equal(await fs.readFile(foreign, 'utf8'), 'keep');
  assert.equal(await fs.readFile(file, 'utf8'), content);

  const notDirectory = path.join(base, 'regular-file'); await fs.writeFile(notDirectory, 'x');
  await assert.rejects(createDevEventsStore(path.join(notDirectory, 'child')).record({ category, source: 'manual' }));
  await fs.rm(base, { recursive: true, force: true });
}

await testPrivateValidation();
await testAgeSizeAndDateOrder();
await testMultiProcessSerialization();
await testUnsafePathsAndIO();
console.log('PASS: private validation, retention/size, multiprocess locking, unsafe paths and I/O');
