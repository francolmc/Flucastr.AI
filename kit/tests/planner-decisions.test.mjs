import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const agent = readFileSync(resolve(root, 'kit/agents/planner.md'), 'utf8');
const directive = readFileSync(resolve(root, 'kit/directives/planner.md'), 'utf8');
const backlog = readFileSync(resolve(root, 'kit/directives/backlog.md'), 'utf8');

// Textual contract: decisions are selectively retrieved and scoped, never blanket approval.
assert.match(agent, /relevant authoritative project records and task files/i);
assert.match(agent, /decision, scope and context match/i);
assert.match(agent, /repeat confirmed decisions without repeating approval only while decision, scope and context match/i);
assert.doesNotMatch(agent, /repeat confirmed decisions without approval only when decision, scope and context match/i);
assert.match(agent, /absent, conflicting, outdated, ambiguous/i);
assert.match(directive, /relevant authoritative records\/task files/i);
assert.match(directive, /decision, scope and context match/i);
assert.match(directive, /same-scope approval/i);
assert.match(directive, /absent\/conflicting\/outdated\/ambiguous\/out-of-scope decisions/i);
for (const phrase of [
  'safety', 'scope/priority', 'repo/base before first builder', 'handoff',
]) assert.ok(directive.includes(phrase), `mandatory approval must remain: ${phrase}`);

// Repository discovery is bounded; exact recorded membership is reusable, discrepancies are not.
for (const phrase of [
  'root/immediate children', 'Candidates, not assumed members', 'candidate match',
  'new/changed/ambiguous/discrepant candidates',
  'record membership/roles/bases after confirmation',
]) assert.ok(directive.includes(phrase), `repository protocol must cover: ${phrase}`);

// Authoritative records retain the established responsibilities.
for (const [text, phrases] of [
  [directive, ['Record tasks/scope/priority in `BACKLOG.md`', 'context in `docs/project.md`', 'rules in `AGENTS.md`', 'confirmed roles/bases in `docs/project.md`']],
  [agent, ['record and YOLO directive before deciding applicability', 'propose it as the choice; the person must still confirm']],
]) for (const phrase of phrases) assert.ok(text.includes(phrase), `record/approval guidance must include: ${phrase}`);

// YOLO permits routine in-scope exploration without per-action approval, within its guards.
assert.match(directive, /YOLO waives repeat confirmation only for routine in-scope exploration\/decisions/);
assert.match(directive, /never authorizes planner rule changes, confirmed edits or work outside delegated Areas/);
assert.match(directive, /never overrides safety, mandatory approval, validation or builder\/branch rules/);

// Protections lost during compaction remain explicit and aligned between both instructions.
for (const [text, phrases] of [
  [agent, ['fictitious data', 'preparation, execution and cleanup', 'After every change, list changed files']],
  [directive, ['fictitious data', 'preparation, execution and cleanup', 'List changed files/uncommitted state']],
]) for (const phrase of phrases) assert.ok(text.includes(phrase), `restored protection missing: ${phrase}`);
assert.match(directive, /Planner logic and kit instructions are in English/);
assert.match(directive, /Only requested subtasks exempt; don't infer approval/i);
assert.match(directive, /plausible repairs\/features/i);
assert.match(directive, /ask which tasks, scope, section\/position to approve/i);
assert.match(directive, /Don't turn comments into tasks/i);
assert.match(backlog, /ask which tasks, scope, section and position to approve/i);
assert.match(backlog, /Do not treat each comment as a task/i);
assert.match(agent, /only subtasks explicitly requested by the person are exempt(?: from confirmation)?/i);
assert.doesNotMatch(agent, /repeat all confirmed decisions without approval/i);

// Deterministic discovery model: exact documented identity/role is reusable; all drift asks.
const recorded = { path: 'child', name: 'service', role: 'API' };
const reusable = (candidate, documented) =>
  candidate.path === documented.path && candidate.name === documented.name && candidate.role === documented.role;
assert.equal(reusable({ ...recorded }, recorded), true);
for (const changed of [
  { ...recorded, path: 'other' }, { ...recorded, name: 'different' },
  { ...recorded, role: 'worker' },
]) assert.equal(reusable(changed, recorded), false);
assert.match(directive, /reuse membership\/role\/base only on exact candidate match/i);

assert.ok(statSync(resolve(root, 'kit/agents/planner.md')).size <= 6_000, 'planner agent exceeds 6000 bytes');
assert.ok(statSync(resolve(root, 'kit/directives/planner.md')).size <= 4_000, 'planner directive exceeds 4000 bytes');
console.log('planner decision/repository/approval textual contract passed (not a real model session)');
