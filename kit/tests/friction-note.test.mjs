import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const path = resolve(root, 'kit/directives/documents.md');
const documents = readFileSync(path, 'utf8');

// Every task closes saying what tripped it; a repeated trip-up becomes a task for code.
assert.ok(
  documents.includes('4. Add one friction line to the report: what tripped the task (failed check, retry, change outside Areas or blocked builder), or `none`. Keep what will help later as a `friction` entry under `directives/memory.md`; if one recorded there happens again, propose a task to settle it with code.'),
  'documents directive lacks the friction-note rule',
);
assert.ok(statSync(path).size <= 4000, 'documents directive exceeds 4000 bytes');
console.log('friction-note textual contract passed (not a real model session)');
