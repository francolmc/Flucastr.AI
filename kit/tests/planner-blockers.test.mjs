import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(new URL('../..', import.meta.url).pathname);
const agentPath = resolve(root, 'kit/agents/planner.md');
const guidePath = resolve(root, 'kit/directives/builder-blockers.md');
const agent = readFileSync(agentPath, 'utf8');
const guide = readFileSync(guidePath, 'utf8');

// Blocker guidance lives separately; the planner agent must point to it.
assert.ok(agent.includes('{{KIT}}/directives/builder-blockers.md'), 'planner agent must point to blocker guide');

for (const heading of ['## Evidence and status', '## Next step and boundaries', '## Handoff files and retries']) {
  assert.ok(guide.split('\n').includes(heading), `blocker guide lacks heading: ${heading}`);
}

console.log('planner points to the blocker guide; blocker guide checks passed');
