import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const plannerPath = resolve(root, 'kit/agents/planner.md');
const planner = readFileSync(plannerPath, 'utf8');

// Confirmed decisions and validated tasks both trigger evaluation, not automatic edits.
assert.match(planner, /At a confirmed, relevant decision and again when a task is validated \(with or without a task sheet\), evaluate whether to preserve useful context or learning\./i);
assert.match(planner, /Do not treat unvalidated work as completed\./i);
assert.match(planner, /Keep central project context in `docs\/project\.md`/i);
assert.match(planner, /useful learnings in project memory/i);

// Rules proposed for AGENTS.md still need a person's confirmation before editing.
assert.match(planner, /propose generally reusable rules for `AGENTS\.md` only with the person's confirmation before editing/i);
assert.match(planner, /never use a proposed rule to weaken safety, scope, YOLO, backlog, memory or handoff protections/i);

// Preservation stays selective: no routine reads/writes, fabricated facts, or forced audits.
assert.match(planner, /not a requirement to read or edit files/i);
assert.match(planner, /not audits or mandatory full reads at every closure/i);
assert.match(planner, /If there is no useful information, do not create or change files by routine\./i);
assert.match(planner, /Don't invent facts/i);
assert.match(planner, /if uncertainty or a missing optional file matters, ask when appropriate/i);

assert.ok(statSync(plannerPath).size <= 6_000, 'planner agent exceeds 6000 bytes');
console.log('planner record-preservation textual contract passed (not a real model session)');
