import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const triagePath = 'kit/directives/triage.md';
const triage = read(triagePath);

// The planner must send task approval through triage, right before the first builder execution.
const planner = read('kit/agents/planner.md');
const pointer = 'Before asking the person to approve a task, follow `{{KIT}}/directives/triage.md`.';
const paragraphs = planner.split('\n\n');
const next = paragraphs.findIndex((p) => p.startsWith("Before a task's first builder execution"));
assert.ok(next > 0, "planner.md lacks the paragraph starting «Before a task's first builder execution»");
assert.equal(paragraphs[next - 1], pointer, 'planner.md must hold the triage pointer as its own paragraph right before the first-builder paragraph');

// The directive: size cap, the four labelled questions, and the rule against unowned conditions.
const size = statSync(resolve(root, triagePath)).size;
assert.ok(size <= 4000, `${triagePath} is ${size} bytes, above 4000`);
for (const label of ['**Result:**', '**Done when:**', '**Could block closing:**', '**First delivery:**']) {
  assert.ok(triage.includes(label), `triage directive lacks the label ${label}`);
}
assert.ok(triage.includes('Never attach a condition'), 'triage directive lacks the sentence starting «Never attach a condition»');

// The task template: the Check placeholder names whole-task verification, and a closing section follows it.
const template = read('kit/templates/task.md');
assert.ok(template.includes('## Check\n<How the whole task is verified, and whether with test data or real use.>\n'), 'task template lacks the new Check placeholder');
assert.ok(
  template.includes('## Could block closing\n<Each item: how it was resolved or which task holds it.>'),
  'task template lacks the «Could block closing» section after Check',
);
assert.ok(template.indexOf('## Could block closing') > template.indexOf('## Check'), '«Could block closing» must follow «Check»');

console.log('triage textual contract passed (not a real model session)');
