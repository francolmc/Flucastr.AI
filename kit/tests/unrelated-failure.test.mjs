import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');

// Autonomy: the title.
const autonomyPath = 'kit/directives/autonomy.md';
const autonomy = read(autonomyPath);
assert.equal(autonomy.split('\n')[0], '# Autonomy', 'autonomy.md title must be « # Autonomy »');

// Debugging: the « Is it this task's? » section sits right before « ## Before changing code ».
const headings = read('kit/directives/debugging.md').split('\n').filter((line) => line.startsWith('## '));
const at = headings.indexOf("## Is it this task's?");
assert.ok(at >= 0, "debugging.md lacks the « Is it this task's? » section");
assert.equal(headings[at + 1], '## Before changing code', "« Is it this task's? » must sit right before « ## Before changing code »");

console.log('unrelated-failure textual contract passed');
