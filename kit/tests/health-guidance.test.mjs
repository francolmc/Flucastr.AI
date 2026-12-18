import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const health = read('kit/directives/health.md');
const planner = read('kit/directives/planner.md');
const agent = read('kit/agents/planner.md');
const budget = read('kit/directives/budget.md');

// Fixture contract: root + child instructions, another source, a linked partial
// plan and useful technical docs must be covered without assuming plan completion.
for (const phrase of [
  'root and repository-specific `AGENTS.md`',
  'linked partial plans',
  'useful technical/project documentation',
  'A partial plan remains partial unless its completion is evidenced',
  'verified evidence, inference, uncertainty, and gaps',
  'conflicts, duplicates, useful rules, recorded decisions, open/pending work',
]) assert.ok(health.includes(phrase), `health review lacks: ${phrase}`);

// Migration must preserve information, account for references/repo rules, and await approval.
for (const phrase of [
  'propose an information-preserving destination',
  'every affected reference',
  "Ask the person to confirm the concrete changes before editing instructions",
  'Do not prescribe wholesale deletion or archiving',
  'do not create backups by default',
]) assert.ok(health.includes(phrase), `migration guidance lacks: ${phrase}`);

// Discovery/privacy/history boundaries and on-demand loading remain explicit.
for (const phrase of [
  'root and immediate children only, no symlinks or recursion',
  'do not change membership',
  'Exclude secrets and credentials',
  'personal data, dependencies, generated/temporary data',
  'label it historical, not current instruction',
]) assert.ok(health.includes(phrase), `health boundary lacks: ${phrase}`);
assert.match(planner, /On request, follow `directives\/health\.md`/);
assert.match(agent, /On a requested health review or migration, also read .*directives\/health\.md/);

// Always-loaded files remain under their documented caps.
for (const [path, cap] of [
  ['kit/agents/planner.md', 6_000],
  ['kit/directives/planner.md', 4_000],
  ['kit/directives/budget.md', 4_000],
]) assert.ok(statSync(resolve(root, path)).size <= cap, `${path} exceeds ${cap} bytes`);
console.log('health guidance fixture and always-loaded size checks passed');
