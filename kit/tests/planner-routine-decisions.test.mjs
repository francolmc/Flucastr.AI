import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agentPath = resolve(root, 'kit/agents/planner.md');
const agent = readFileSync(agentPath, 'utf8');

// Routine reversible choices can be resolved, while protected decisions still wait for approval.
assert.match(agent, /Resolve routine reversible in-scope choices with no special risk; report them\./);
assert.match(agent, /For required approvals, recommend briefly if supported and wait\./);
assert.match(agent, /Ask on uncertainty or protected decisions\./i);
assert.doesNotMatch(agent, /Routine reversible choices require approval/i);
assert.match(agent, /Preserve authority, scope and existing approvals/);
assert.match(agent, /never use a proposed rule to weaken safety, scope, YOLO, backlog, memory or handoff protections/);
assert.match(agent, /This never waives mandatory safety, scope\/priority, repository\/base before first builder, or handoff approval/);
assert.match(agent, /confirm the task's target repository and ask the person to choose its base branch/);
assert.ok(statSync(agentPath).size < 6_000, 'planner agent must remain below 6000 bytes');
console.log('planner routine decision/recommendation and protected-approval textual contract passed (not a real model session)');
