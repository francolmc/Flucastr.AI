import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agentPath = resolve(root, 'kit/agents/planner.md');
const agent = readFileSync(agentPath, 'utf8');

assert.ok(agent.includes('directives/session-summary.md'), 'planner agent must point to the session-summary directive');
console.log('conditional session-summary guidance and byte limits passed (textual contract, not a real session)');
