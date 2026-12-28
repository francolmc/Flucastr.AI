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

// Historical exploration is bounded, separately agreed, and never elevates history
// into current authority or silently resolves duplicate/conflicting memory sources.
for (const phrase of [
  'propose a bounded follow-up in the root backlog',
  'record only after scope and priority are agreed',
  'Explore pertinent sources',
  'separate history from current instructions',
  'identify decisions and unresolved work',
  'propose document/task destinations',
  'Ask the person about ambiguities',
  '`memory.md` and `memoria.md` as possible duplicates or conflicts',
  'not precedence',
  'ask before consolidating or moving contents',
  'Kit memory is optional; do not create it empty',
]) assert.ok(health.includes(phrase), `historical exploration guidance lacks: ${phrase}`);

// Missing foundations are proposed, not silently created; existing rules and
// useful material receive specific, approval-gated, information-preserving treatment.
for (const phrase of [
  'Check whether root `AGENTS.md` and `BACKLOG.md` exist',
  'propose preparing both',
  'offer to create a missing backlog from the template and wait for acceptance',
  'Preserve existing rules before editing instructions',
  'map every useful rule, decision, and pending item to exact destinations and affected references',
  'Distinguish current from historical',
  'Suggest `docs/archive/` only for relevant history, never in bulk',
  'Do not silently reconcile conflicts, assert unverified facts, or create/replace existing documents',
  'Before editing instructions or moving, archiving, backing up, or deleting, ask confirmation of concrete changes',
  'with rationale, exact source/destination, and reference effects',
  'No wholesale deletion/archiving or default backups',
  'Until confirmed, provide findings and proposal only',
]) assert.ok(health.includes(phrase), `migration guidance lacks: ${phrase}`);

// Approved continuation proceeds only within scope, records agreed tasks, and
// preserves repository boundaries and approval requirements.
for (const phrase of [
  'After approval of concrete migration changes and continuation tasks',
  'apply approved changes within planner permissions',
  'do not ask again for already authorized edits',
  'Distinguish current from historical material',
  'record agreed continuation tasks in the root backlog',
  'Never silently create or replace existing documents',
  'Report what was applied and remains pending',
  'Approval does not cover unspecified changes',
  'For a single repository, follow its root-relative locations and rules',
  'In a confirmed workspace, honor each repository\'s location and rules and use one root backlog',
  'Changes outside the planner\'s permissions follow the builder handoff workflow',
  'Do not silently alter repository membership, permissions, or approvals required for other changes',
]) assert.ok(health.includes(phrase), `approved continuation guidance lacks: ${phrase}`);

// Discovery/privacy/history boundaries and on-demand loading remain explicit.
for (const phrase of [
  'root and immediate children only, no symlinks or recursion',
  'do not change it',
  'Exclude secrets and credentials',
  'personal data, dependencies, generated/temporary data',
  'label it historical, not current instruction',
]) assert.ok(health.includes(phrase), `health boundary lacks: ${phrase}`);
assert.match(planner, /On request, follow `directives\/health\.md`/);
assert.match(agent, /On a requested health review or migration, also read .*directives\/health\.md/);

// Health guidance remains within its explicit 4000-byte task limit.
assert.ok(statSync(resolve(root, 'kit/directives/health.md')).size <= 4_000, 'kit/directives/health.md exceeds 4000 bytes');

// Always-loaded files remain under their documented caps.
for (const [path, cap] of [
  ['kit/agents/planner.md', 6_000],
  ['kit/directives/planner.md', 4_000],
  ['kit/directives/budget.md', 4_000],
]) assert.ok(statSync(resolve(root, path)).size <= cap, `${path} exceeds ${cap} bytes`);
// B86.3: the doctor is referenced from health.md; its directive is short, fixed, and lists every finding id.
assert.ok(health.includes('bin/flucastr-doctor'), 'health.md does not reference bin/flucastr-doctor');
assert.ok(health.includes('directives/doctor.md'), 'health.md does not reference directives/doctor.md');
const doctorDirective = read('kit/directives/doctor.md');
assert.ok(statSync(resolve(root, 'kit/directives/doctor.md')).size <= 4_000, 'kit/directives/doctor.md exceeds 4000 bytes');
for (const phrase of ['read-only and deterministic', 'Ask for one approval for all of it', 'do not ask again', 'contrast current documents', 'Remove only the entries naming a missing file', 'never delete or back up by default', 'exactly the approved paths',
  'propose renaming or mapping it instead', 'Covers `.claude/settings*.json` and `.codex/hooks.json`.', 'propose which rules to map into `AGENTS.md` and `BACKLOG.md` before archiving']) {
  assert.ok(doctorDirective.includes(phrase), `doctor directive lacks: ${phrase}`);
}
const doctorScript = read('kit/bin/flucastr-doctor');
for (const [, id] of doctorScript.matchAll(/id: '([^']+)'/g)) {
  assert.ok(doctorDirective.includes(id), `doctor directive lacks finding id: ${id}`);
}

console.log('health guidance fixture and always-loaded size checks passed');
