import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const path = resolve(root, 'kit/directives/backlog.md');
const backlog = readFileSync(path, 'utf8');

// Every backlog change ends with a stated verdict on the order; only the person moves priorities.
assert.ok(
  backlog.includes('- **Order review:** after adding, changing or closing a task, say in your reply whether the order should change (your proposal and why) or stays the same. Never reorder without the person\'s yes.'),
  'backlog directive lacks the order-review rule',
);
assert.ok(statSync(path).size <= 4000, 'backlog directive exceeds 4000 bytes');
console.log('backlog order-review textual contract passed (not a real model session)');
