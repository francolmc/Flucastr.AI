import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');

// The YOLO mode is retired: its files are gone and its wording is not in the kit's instructions.
for (const path of [
  'kit/directives/task-yolo.md',
  'kit/directives/task-yolo-operations.md',
  'kit/tests/task-yolo.test.mjs',
]) assert.equal(existsSync(resolve(root, path)), false, `retired YOLO file still exists: ${path}`);

for (const dir of ['kit/directives', 'kit/agents']) {
  for (const file of readdirSync(resolve(root, dir))) {
    if (!file.endsWith('.md')) continue;
    assert.doesNotMatch(read(`${dir}/${file}`), /yolo/i, `${dir}/${file} must not mention YOLO`);
  }
}

console.log('YOLO retirement contract passed');
