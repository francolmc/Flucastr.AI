import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agent = readFileSync(resolve(root, 'kit/agents/planner.md'), 'utf8');

// Retired wording must not come back: routine reversible choices never wait for approval.
assert.doesNotMatch(agent, /Routine reversible choices require approval/i);
console.log('planner retired routine-decision wording stays out (not a real model session)');
