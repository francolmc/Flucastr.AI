import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const directive = read('kit/directives/task-yolo.md');
const operations = read('kit/directives/task-yolo-operations.md');
const yoloGuidance = `${directive}\n${operations}`;
const planner = read('kit/directives/planner.md');
const agent = read('kit/agents/planner.md');
const backlog = read('kit/directives/backlog.md');

for (const phrase of [
  'Do not activate automatically',
  "person's explicit request",
  'existing open top-level task',
  'agreement on a positive integer exploration budget',
  'Missing, malformed, ambiguous, unreadable, closed, abandoned, or otherwise stale records grant no YOLO permissions',
  'A different task receives normal permissions',
  'As soon as any task work is discussed, read the record and this directive before deciding applicability',
  'parse the record first to identify its authorized task',
  'only routine exploratory confirmations',
  'workspace/repository boundaries',
  'directives/task-yolo-operations.md',
]) assert.ok(yoloGuidance.includes(phrase), `task YOLO guidance lacks: ${phrase}`);
for (const phrase of [
  'For the recorded task and its existing direct subtasks',
  'remind the person that YOLO is active and can be disabled',
  'No recursive subtasks',
  'Before each action',
  'persist the record before acting',
  'pause exploration',
  'keep the record active',
  'When the person disables YOLO, or the task is closed or abandoned',
  'write the same record with `state: inactive`',
  'preserving task and counters',
  'report the change',
  'YOLO is behavioral guidance, not a security enforcement mechanism',
  'Never use YOLO for secrets, commit, push, PR, merge, deploy',
  'Task validation and builder/branch rules remain mandatory',
]) assert.ok(yoloGuidance.includes(phrase), `task YOLO guidance lacks: ${phrase}`);
const recordRead = directive.indexOf('read the record and this directive before deciding applicability');
const parseFirst = directive.indexOf('parse the record first to identify its authorized task');
const verifyTask = directive.indexOf('then verify that task and any discussed direct subtask');
assert.ok(recordRead >= 0 && parseFirst > recordRead && verifyTask > parseFirst, 'task discussion must read, parse, then verify');
assert.ok(directive.indexOf('For activation or any use of YOLO, read') > verifyTask, 'routine applicability precedes complementary-guide requirement');
assert.ok(directive.includes('not required at routine startup or merely to decide applicability'));
assert.ok(read('kit/install.sh').includes('cp -R "$src" "$stage"'), 'installation copies the new directive with the kit');
assert.ok(planner.includes('docs/task-yolo.md') && planner.includes('directives/task-yolo.md'));
assert.ok(planner.includes('never child copies'));
assert.ok(agent.includes('docs/task-yolo.md') && agent.includes('directives/task-yolo.md'));
assert.ok(agent.includes('propose it as the choice; the person must still confirm'));
assert.ok(agent.includes('need not be consulted when absent or irrelevant'));
assert.ok(backlog.includes('two-level task limit'));

// Deterministic fixture parser and authorization gate model the documented record.
const parse = (text) => {
  const match = /^format: task-yolo-v1\nstate: (active|inactive)\ntask: (B\d+(?:\.\d+)?)\nbudget: (0|[1-9]\d*)\nused: (0|[1-9]\d*)\n?$/.exec(text);
  if (!match) return null;
  const [, state, task, budgetText, usedText] = match;
  if (task.includes('.')) return null; // Authorization records name only a top-level task.
  const budget = Number(budgetText);
  const used = Number(usedText);
  if (!Number.isSafeInteger(budget) || !Number.isSafeInteger(used) || used > budget) return null;
  return { state, task, budget, used };
};
const authorize = (text, discussedTask, statusByTask) => {
  const record = parse(text);
  const directSubtask = record && /^B\d+\.\d+$/.test(discussedTask) && discussedTask.startsWith(`${record.task}.`);
  const inScope = record && (discussedTask === record.task || directSubtask);
  if (!record || record.state !== 'active' || !inScope || statusByTask[record.task] !== 'open' || statusByTask[discussedTask] !== 'open') return null;
  return record;
};
const record = (state = 'active', task = 'B46', budget = 3, used = 1) =>
  `format: task-yolo-v1\nstate: ${state}\ntask: ${task}\nbudget: ${budget}\nused: ${used}\n`;
const statuses = { B46: 'open', 'B46.1': 'open', 'B46.1.1': 'open', B45: 'open', B44: 'closed' };

assert.deepEqual(authorize(record(), 'B46', statuses), { state: 'active', task: 'B46', budget: 3, used: 1 });
assert.ok(authorize(record(), 'B46.1', statuses), 'existing subtasks inherit their authorized task scope');
assert.equal(authorize(record(), 'B46.1.1', statuses), null, 'sub-subtasks are outside the two-level backlog limit');
assert.equal(authorize(record(), 'B45', statuses), null, 'task switching does not transfer authorization');
assert.equal(authorize(record('active', 'B44'), 'B44', statuses), null, 'closed task fails closed');
assert.equal(authorize(record('active', 'B43'), 'B43', statuses), null, 'missing backlog task fails closed');
assert.equal(authorize(record('active', 'B46.1'), 'B46.1', statuses), null, 'authorization cannot name a subtask');
assert.equal(authorize(record('inactive'), 'B46', statuses), null, 'inactive record is revoked');
assert.equal(authorize('', 'B46', statuses), null, 'missing record fails closed');
assert.equal(authorize(record() + 'extra: yes\n', 'B46', statuses), null, 'extra fields fail closed');
assert.equal(authorize(record().replace('used: 1', 'used: 4'), 'B46', statuses), null, 'invalid counters fail closed');
const exhausted = authorize(record('active', 'B46', 3, 3), 'B46', statuses);
assert.equal(exhausted.state, 'active', 'budget exhaustion pauses exploration but does not revoke YOLO');
assert.equal(exhausted.used, exhausted.budget);

// Each split directive remains under the 4,000-byte cap.
for (const path of ['kit/directives/task-yolo.md', 'kit/directives/task-yolo-operations.md']) {
  assert.ok(statSync(resolve(root, path)).size <= 4_000, `${path} exceeds 4000 bytes`);
}

// Always-loaded guidance remains under the established byte caps.
for (const [path, cap] of [
  ['kit/agents/planner.md', 6_000],
  ['kit/directives/planner.md', 4_000],
  ['kit/directives/backlog.md', 4_000],
]) assert.ok(statSync(resolve(root, path)).size <= cap, `${path} exceeds ${cap} bytes`);
console.log('task YOLO textual/fixture contract passed (not a real model session)');
