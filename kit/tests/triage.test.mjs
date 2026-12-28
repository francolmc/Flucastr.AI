import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const triage = read('kit/directives/triage.md');

// The planner must send task approval through triage: rule §G12 points to it, and the planner agent names delegating.md.
const planner = read('kit/agents/planner.md');
const pointer = planner.split('\n').find((line) => /^(\s*(?:[-*]|\d+\.)\s+)?§G12 /.test(line));
assert.ok(pointer, 'planner.md lacks rule §G12');
assert.ok(pointer.includes('`{{KIT}}/directives/triage.md`'), '§G12 must point to triage.md');
assert.ok(planner.includes('`{{KIT}}/directives/delegating.md`'), 'planner.md must name delegating.md');

// The directive: the four numbered questions of the approval.
assert.equal(triage.split('\n').filter((line) => /^\d+\. /.test(line)).length, 4, 'triage directive must hold the four approval questions');

// The delegation directive keeps its Running one section.
assert.ok(read('kit/directives/delegating.md').split('\n').includes('## Running one'), 'delegating.md lacks the section ## Running one');

// The task template: the Check section comes before the closing section.
const template = read('kit/templates/task.md');
assert.ok(template.includes('## Check\n'), 'task template lacks the Check section');
assert.ok(template.includes('## Could block closing\n'), 'task template lacks the «Could block closing» section');
assert.ok(template.indexOf('## Could block closing') > template.indexOf('## Check'), '«Could block closing» must follow «Check»');

console.log('triage textual contract passed (not a real model session)');
