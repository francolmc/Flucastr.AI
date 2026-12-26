import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const planner = readFileSync(resolve(root, 'kit/directives/planner.md'), 'utf8');
const backlog = readFileSync(resolve(root, 'kit/directives/backlog.md'), 'utf8');

// Task sheets are optional, linked by stable ID, and only follow task approval.
for (const phrase of [
  'approved task', '`docs/tasks/<ID>.md`', 'linked by the stable backlog ID',
  'Do not add this file to required startup reading', 'empty/unapproved sheet',
  'problem, ideas, confirmed decisions and pending questions',
  'distinguish confirmed facts from open options', 'preserve uncertainty', 'invent no facts',
  'Task-specific context belongs here, not in central `docs/project.md`',
  'only the main project root',
  'consult its sheet selectively when one exists and is needed',
  'absence is no blocker and never justifies an empty sheet',
  'Apply confirmed decisions only while scope/context remain current',
  'ask on conflicts, uncertainty or stale information',
  'At validated closure, review useful decisions',
  'propose durable context for `docs/project.md`',
  'memory under `directives/memory.md` (optional)',
  'Record preservation outcome and limits in `Done`',
  'When its entry reaches `docs/backlog-archive.md`, `bin/flucastr-archive` moves it to `docs/archive/tasks/` without further approval',
  'preserving context is never automatic.',
  'the planner maintains `docs/tasks/<ID>.md`', 'it needs a second handoff',
  'a decision or condition of the person must outlive the conversation',
]) assert.ok(backlog.includes(phrase), `task-context guidance missing: ${phrase}`);
assert.match(backlog, /ask which tasks, scope, section and position to approve/i);

// The B47-like idea is a coverage prompt, not a constant fixture or real task sheet.
assert.match(backlog, /preserve uncertainty and invent no facts/i);
assert.match(backlog, /confirmed decisions and pending questions/i);
assert.doesNotMatch(backlog, /per-project configuration and YOLO/i);
assert.doesNotMatch(backlog, /docs\/tasks\/B47\.md/i);
assert.match(planner, /Edit only[^\n]*and `docs\/tasks\/<ID>\.md`; others:/);
assert.ok(statSync(resolve(root, 'kit/directives/planner.md')).size <= 4_000, 'planner directive exceeds 4000 bytes');
console.log('task-context guidance, explicit edit authorization, and B47-like uncertainty safeguards passed (not a real model session)');
