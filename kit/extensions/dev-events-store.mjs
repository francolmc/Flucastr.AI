import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

const MAX_BYTES = 1_048_576;
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const FILE_NAME = 'events.jsonl';
const LOCK_NAME = '.events.lock';
const CATEGORIES = new Set(['session_start', 'session_end', 'technical_error', 'repeated_confirmation']);
const SOURCES = new Set(['automatic', 'manual']);
const IS_UNIX = process.platform !== 'win32';

function fail(message) { throw new Error(`dev-events-store: ${message}`); }
function modeIsPrivate(mode, directory) {
  if (!IS_UNIX) return true;
  const bits = mode & 0o777;
  return directory ? (bits & 0o077) === 0 : (bits & 0o177) === 0;
}
function ownedByCurrentUser(stat) {
  return !IS_UNIX || stat.uid === process.getuid();
}

async function lstatOrNull(file) {
  try { return await fs.lstat(file); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

// Refuse symlinks at every existing component, including ancestors. This is a
// best-effort static check; it intentionally does not claim race-free path safety.
async function checkPathComponents(target) {
  const absolute = path.resolve(target);
  const parsed = path.parse(absolute);
  let current = parsed.root;
  for (const part of absolute.slice(parsed.root.length).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    const stat = await lstatOrNull(current);
    if (!stat) break;
    if (stat.isSymbolicLink()) fail(`symlink path component rejected: ${current}`);
    if (!stat.isDirectory()) fail(`non-directory path component: ${current}`);
  }
}

async function ensureDirectory(directory) {
  const absolute = path.resolve(directory);
  await checkPathComponents(absolute);
  try { await fs.mkdir(absolute, { mode: 0o700 }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  const stat = await fs.lstat(absolute);
  if (stat.isSymbolicLink() || !stat.isDirectory()) fail('store path is not a real directory');
  if (!ownedByCurrentUser(stat)) fail('store directory is not owned by current user');
  if (!modeIsPrivate(stat.mode, true)) fail('store directory permissions are insecure');
  return absolute;
}

async function validateStoreFile(file) {
  const stat = await lstatOrNull(file);
  if (!stat) return null;
  if (stat.isSymbolicLink() || !stat.isFile()) fail('store file is not a regular file');
  if (!ownedByCurrentUser(stat)) fail('store file is not owned by current user');
  if (!modeIsPrivate(stat.mode, false)) fail('store file permissions are insecure');
  return stat;
}

async function readEvents(file) {
  const stat = await validateStoreFile(file);
  if (!stat) return [];
  const text = await fs.readFile(file, 'utf8');
  if (!text) return [];
  if (!text.endsWith('\n')) fail('store file is incomplete');
  try {
    return text.trimEnd().split('\n').map(line => {
      const value = JSON.parse(line);
      if (!value || typeof value !== 'object' || Array.isArray(value) ||
          Object.keys(value).sort().join(',') !== 'category,occurredAt,source' ||
          !CATEGORIES.has(value.category) || !SOURCES.has(value.source) ||
          typeof value.occurredAt !== 'string' || !Number.isFinite(Date.parse(value.occurredAt))) {
        fail('store contains an invalid record');
      }
      return value;
    });
  } catch (error) {
    if (error.message.startsWith('dev-events-store:')) throw error;
    fail('store contains invalid JSON');
  }
}

async function acquireLock(directory) {
  const lock = path.join(directory, LOCK_NAME);
  try { await fs.mkdir(lock, { mode: 0o700 }); }
  catch (error) {
    if (error.code === 'EEXIST') fail('lock exists; refusing possibly stale or concurrent lock');
    throw error;
  }
  const stat = await fs.lstat(lock);
  if (stat.isSymbolicLink() || !stat.isDirectory() || !ownedByCurrentUser(stat) || !modeIsPrivate(stat.mode, true)) {
    fail('lock directory is unsafe');
  }
  let released = false;
  return async () => {
    if (released) return;
    released = true;
    try {
      const entries = await fs.readdir(lock);
      if (entries.length !== 0) fail('lock directory is not empty; refusing removal');
      await fs.rmdir(lock);
    } catch (error) { throw error; }
  };
}

async function persistEvents(directory, events) {
  const destination = path.join(directory, FILE_NAME);
  await validateStoreFile(destination);
  const content = events.map(event => JSON.stringify(event)).join('\n') + (events.length ? '\n' : '');
  const temporary = path.join(directory, `.events-${process.pid}-${randomBytes(8).toString('hex')}.tmp`);
  let created = false;
  try {
    const handle = await fs.open(temporary, 'wx', 0o600);
    created = true;
    await handle.writeFile(content, 'utf8');
    await handle.sync();
    await handle.close();
    await fs.rename(temporary, destination);
    created = false;
  } finally {
    if (created) await fs.unlink(temporary).catch(() => {});
  }
}

function validateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).sort().join(',') !== 'category,source') fail('event must contain only category and source');
  if (!CATEGORIES.has(input.category) || !SOURCES.has(input.source)) fail('unknown event category or source');
}

export function createDevEventsStore(directory, { now = () => new Date() } = {}) {
  if (typeof directory !== 'string' || directory.length === 0) throw new TypeError('directory must be an explicit non-empty path');
  const record = async input => {
    validateInput(input);
    const occurredAt = now();
    const timestamp = occurredAt instanceof Date ? occurredAt : new Date(occurredAt);
    if (!Number.isFinite(timestamp.getTime())) fail('clock returned an invalid date');
    const event = { occurredAt: timestamp.toISOString(), source: input.source, category: input.category };
    const root = await ensureDirectory(directory);
    const release = await acquireLock(root);
    try {
      const cutoff = timestamp.getTime() - MAX_AGE_MS;
      const events = (await readEvents(path.join(root, FILE_NAME)))
        .filter(item => Date.parse(item.occurredAt) >= cutoff);
      events.push(event);
      // Retain newest events first when enforcing byte limit; preserve chronological
      // (timestamp) ordering in the resulting file, independent of append order.
      events.sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
      while (events.length && Buffer.byteLength(events.map(e => JSON.stringify(e)).join('\n') + '\n') > MAX_BYTES) events.shift();
      await persistEvents(root, events);
    } finally { await release(); }
    return event;
  };
  const cleanup = async () => {
    const root = await ensureDirectory(directory);
    const release = await acquireLock(root);
    try {
      const events = await readEvents(path.join(root, FILE_NAME));
      const cutoff = now();
      const time = cutoff instanceof Date ? cutoff.getTime() : new Date(cutoff).getTime();
      if (!Number.isFinite(time)) fail('clock returned an invalid date');
      const retained = events.filter(item => Date.parse(item.occurredAt) >= time - MAX_AGE_MS)
        .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
      while (retained.length && Buffer.byteLength(retained.map(e => JSON.stringify(e)).join('\n') + '\n') > MAX_BYTES) retained.shift();
      await persistEvents(root, retained);
      return retained.length;
    } finally { await release(); }
  };
  return Object.freeze({ record, cleanup });
}

export const DEV_EVENTS_STORE_LIMITS = Object.freeze({ maxBytes: MAX_BYTES, maxAgeMs: MAX_AGE_MS });
