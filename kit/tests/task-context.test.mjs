import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const backlog = readFileSync(resolve(root, 'kit/directives/backlog.md'), 'utf8');

// Retired wording must stay out of the backlog directive.
assert.doesNotMatch(backlog, /per-project configuration and YOLO/i);
assert.doesNotMatch(backlog, /docs\/tasks\/B47\.md/i);
console.log('task-context retired wording stays out (not a real model session)');
