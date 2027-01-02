import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agent = readFileSync(resolve(root, 'kit/agents/planner.md'), 'utf8');

// Retired wording must not come back: decisions are never repeated without approval.
assert.doesNotMatch(agent, /repeat confirmed decisions without approval only when decision, scope and context match/i);
assert.doesNotMatch(agent, /repeat all confirmed decisions without approval/i);

// B169.11: the commit and the base confirmation are asked together, under the rule that asks for the commit.
const directive = readFileSync(resolve(root, 'kit/directives/planner.md'), 'utf8');
assert.match(directive, /§P8 [^\n]*ask the person to commit first;\n  - §P49 [^\n]*base[^\n]*same question/);

// Deterministic discovery model: exact documented identity/role is reusable; all drift asks.
const recorded = { path: 'child', name: 'service', role: 'API' };
const reusable = (candidate, documented) =>
  candidate.path === documented.path && candidate.name === documented.name && candidate.role === documented.role;
assert.equal(reusable({ ...recorded }, recorded), true);
for (const changed of [
  { ...recorded, path: 'other' }, { ...recorded, name: 'different' },
  { ...recorded, role: 'worker' },
]) assert.equal(reusable(changed, recorded), false);

console.log('planner retired decision wording stays out (not a real model session)');
