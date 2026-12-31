import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');

// Both planner entry points must send approved tasks to the autonomy directive.
for (const path of ['kit/agents/planner.md', 'kit/directives/planner.md']) {
  assert.match(read(path), /directives\/autonomy\.md/, `${path} must point to autonomy.md`);
}

// Retired phrases must not survive anywhere in the directives.
const directiveDir = resolve(root, 'kit/directives');
for (const file of readdirSync(directiveDir)) {
  const text = readFileSync(resolve(directiveDir, file), 'utf8');
  assert.doesNotMatch(text, /No automatic retries/, `${file} keeps «No automatic retries»`);
  assert.doesNotMatch(text, /Never automatically rerun/, `${file} keeps «Never automatically rerun»`);
}

// The debugging method asks for the approval line the person gives after three failed fixes.
assert.ok(read('kit/directives/debugging.md').includes('`Approved by the person: <date>`'), 'debugging directive lacks the approval line');

// B168.2: what the task's check does not cover is noted, not chased.
assert.match(read('kit/directives/autonomy.md'), /Correct only what the task's check covers: [^\n]*do not chase it/, 'autonomy lets the planner chase findings outside the check');

console.log('autonomy: planner entry points present; retired wording and debugging method checked (not a real model session)');
