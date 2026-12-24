import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(new URL('../..', import.meta.url).pathname);
const plannerPath = resolve(root, 'kit/directives/planner.md');
const agentPath = resolve(root, 'kit/agents/planner.md');
const guidePath = resolve(root, 'kit/directives/builder-blockers.md');
const planner = readFileSync(plannerPath, 'utf8');
const agent = readFileSync(agentPath, 'utf8');
const guide = readFileSync(guidePath, 'utf8');

// Blocker guidance lives separately; preserve conditional consultation and size checks.
assert.ok(agent.includes('{{KIT}}/directives/builder-blockers.md'), 'planner agent must point to blocker guide');
assert.ok(agent.includes('for that case only'), 'blocker guide consultation must be conditional');
assert.ok(agent.includes('not required during routine planning/startup'), 'blocker guide must not be mandatory startup reading');

for (const phrase of [
  'completed/passed, failed, and pending/not-run',
  'If no report exists, say explicitly that it is missing',
  'infer neither results nor that no changes occurred',
  'within the planner\'s permissions and the handoff\'s Areas',
  'Never automatically rerun failed work',
  'minimum next step: clarify an ambiguity, split/re-scope work, or consult the person',
  'Respect safety, Areas, repository boundaries',
  'No automatic retries and no universal timeout rule',
  'A retry gets a new ID',
  'Never delete evidence automatically',
  'do not write a third as it is',
]) assert.ok(guide.includes(phrase), `missing blocker guidance: ${phrase}`);

assert.ok(statSync(plannerPath).size <= 4_000, 'planner directive exceeds 4000 bytes');
assert.ok(statSync(guidePath).size <= 4_000, 'blocker directive exceeds 4000 bytes');
assert.ok(statSync(agentPath).size <= 6_000, 'planner agent exceeds 6000 bytes');
console.log('planner restoration, conditional blocker guide and size checks passed');
