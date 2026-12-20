import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const agentPath = 'kit/agents/builder.md';
const directivePath = 'kit/directives/handoff.md';
const agent = read(agentPath);
const directive = read(directivePath);

// Repeated failure is a blocker, not a reason for inertial retries.
for (const phrase of [
  'same step fails twice without relevant new information',
  'stop attempting it',
  'both attempts and their evidence',
  'do not retry automatically from inertia',
]) assert.ok(agent.includes(phrase), `builder guidance lacks: ${phrase}`);
for (const phrase of [
  'stop after two same-step failures absent new information',
  'No automatic retries',
  'blocked step, count, exact commands/observations and results',
]) assert.ok(directive.includes(phrase), `report protocol lacks: ${phrase}`);

// Safety/scope doubts stop immediately; no guessing or permission expansion.
for (const text of [agent, directive]) {
  assert.match(text, /security, scope or authorization doubt/i);
  assert.match(text, /immediately/);
  assert.match(text, /do not guess/);
  assert.match(text, /widen permissions/);
}

// Reports distinguish outcomes and preserve honest scenario evidence.
for (const phrase of ['completed', 'blocked', 'interrupted', 'pass, fail or not run', 'pending validation', 'reason if not run'])
  assert.ok(agent.includes(phrase) || directive.includes(phrase), `protocol lacks: ${phrase}`);
for (const phrase of ['**Status:** completed, blocked or interrupted', '**Attempts:**', '**Evidence:**', 'with reason', 'Never reword failures'])
  assert.ok(directive.includes(phrase), `report format lacks: ${phrase}`);

// Completion keeps original safety/validation obligations intact.
for (const phrase of [
  'Run every scenario', 'never reword a failure', 'Touch only the paths listed under **Areas**',
  'Never commit, push, open or merge a PR, or deploy', 'Never read secrets',
]) assert.ok(agent.includes(phrase), `builder baseline safeguard missing: ${phrase}`);
assert.match(directive, /Under 2 KB/);
assert.ok(statSync(resolve(root, agentPath)).size <= 2_200, `${agentPath} exceeds 2200 bytes`);
assert.ok(statSync(resolve(root, directivePath)).size <= 3_500, `${directivePath} exceeds 3500 bytes`);
console.log('builder blocker guidance, safety, report and size checks passed');
