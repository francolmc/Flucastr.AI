import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agentPath = resolve(root, 'kit/agents/planner.md');
const guidePath = resolve(root, 'kit/directives/session-summary.md');
const agent = readFileSync(agentPath, 'utf8');
const guide = readFileSync(guidePath, 'utf8');

assert.match(agent, /identify the project root as the directory from which the planner was launched/i);
assert.match(agent, /inspecting only that root and its immediate children for `\.git` entries; don't follow symlinks, recurse, inspect dependencies\/temp dirs or repo contents, or read secrets/i);
assert.match(agent, /When preparing or resuming a task, repeat this bounded discovery and compare candidates with relevant documented membership\/roles in root `docs\/project\.md`; reuse them only on an exact match/i);
assert.match(agent, /Confirm new, changed, ambiguous or discrepant candidates before recording membership\/roles there/i);
assert.match(agent, /For a requested summary or explicit session close, consult `\{\{KIT\}\}\/directives\/session-summary\.md`/);
assert.match(agent, /do not detect terminal closure automatically/i);
assert.match(guide, /asks for a session summary or explicitly announces that the session is closing/i);
assert.match(guide, /work completed and its validation status/i);
assert.match(guide, /known limits, interrupted or unvalidated work, and unresolved decisions/i);
assert.match(guide, /the next step, if known/i);
assert.match(guide, /files changed and whether changes are uncommitted/i);
assert.match(guide, /Separate confirmed facts from pending or unknown information/i);
assert.match(guide, /Do not invent results/i);
assert.match(guide, /Never infer closure from terminal state/i);
assert.match(guide, /Do not initiate routine reads, audits, validation, or secret requests/i);
assert.ok(statSync(agentPath).size < 6_000, 'planner agent must remain below 6000 bytes');
assert.ok(statSync(guidePath).size < 4_000, 'session summary directive must remain below 4000 bytes');
console.log('conditional session-summary guidance and byte limits passed (textual contract, not a real session)');
