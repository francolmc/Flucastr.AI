import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const agentPath = 'kit/agents/builder.md';
const directivePath = 'kit/directives/handoff.md';
const templatePath = 'kit/templates/report.md';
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
  'rerun after fixing the cause, at most twice for the same cause',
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
for (const phrase of ['**Status:** completed, blocked or interrupted', '**Attempts:**', 'Never reword failures', 'does not validate a report without it'])
  assert.ok(directive.includes(phrase), `report format lacks: ${phrase}`);

// Completion keeps original safety/validation obligations intact.
for (const phrase of [
  'Run every scenario', 'never reword a failure', 'Touch only the paths listed under **Areas**',
  'Never commit, push, open or merge a PR, or deploy', 'Never read secrets',
]) assert.ok(agent.includes(phrase), `builder baseline safeguard missing: ${phrase}`);
assert.match(directive, /Under 2,500 decimal bytes/);

// B95: multi-repository wording and the located-tool check are the builder's current text.
assert.ok(agent.includes('- Multi-repository handoff: stay at the main project root, where handoff and report live; Areas are main-root-relative; run each repository command from that repository\'s directory. A single repository keeps root-relative behavior.'), 'builder lacks the B95 multi-repository bullet');
assert.ok(agent.includes("- Before calling a tool unavailable, check the project's dependencies and scripts."), 'builder lacks the located-tool bullet');
assert.ok(!agent.includes('For a confirmed multi-repository handoff'), 'builder keeps the replaced multi-repository bullet');

// Report size is measured by the builder before finishing and by the planner before validating.
for (const phrase of [
  'Under 2,500 decimal bytes',
  'wc -c',
  'The builder measures its report with `wc -c` before finishing',
  'The planner measures the report with `wc -c` before validating it',
  'without truncating, rewriting or validating silently',
  'asks the person',
]) assert.ok(directive.includes(phrase), `report size guidance lacks: ${phrase}`);
for (const phrase of ['Keep the report under 2,500 decimal bytes', 'measure it with `wc -c` before finishing', 'Existing section'])
  assert.ok(agent.includes(phrase), `builder report size guidance lacks: ${phrase}`);

// Report template matches the directive's report format and stays small.
const template = read(templatePath);
for (const phrase of [
  '**Status:** completed | blocked | interrupted',
  '## Done',
  '## Files',
  '## Existing',
  'Read:',
  'Reused or preserved:',
  '## Attempts',
  '## Evidence',
  'pass | fail | not run',
  'reason if not run',
  '## Deviations',
]) assert.ok(template.includes(phrase), `report template lacks: ${phrase}`);
assert.ok(Buffer.byteLength(template, 'utf8') < 800, 'report template exceeds 800 bytes');

// Design conflicts with existing code are declared under Deviations, not overridden silently.
assert.ok(agent.includes('keep the existing code and list the conflict under Deviations'), 'builder guidance lacks design conflict rule');
for (const phrase of ['or its design', 'existing code already covers it'])
  assert.ok(template.includes(phrase), `report template lacks: ${phrase}`);

// Read boundary: the builder reads the repository but writes only in Areas and never reads secrets, the backlog or other handoffs.
assert.ok(agent.includes('to see what already exists'), 'builder guidance lacks repository read boundary');
assert.ok(agent.includes('never secrets, the backlog or other handoffs'), 'builder guidance lacks exclusions');
assert.ok(read('kit/agents/flucastr-builder.md').includes('any repository files you need'), 'builder wrapper lacks repository read boundary');
assert.ok(directive.includes('writes only in Areas'), 'handoff directive lacks write boundary');

assert.ok(statSync(resolve(root, agentPath)).size <= 2_400, `${agentPath} exceeds 2400 bytes`);
assert.ok(statSync(resolve(root, directivePath)).size <= 4_000, `${directivePath} exceeds 4000 bytes`);
console.log('builder blocker guidance, safety, report and size checks passed');
