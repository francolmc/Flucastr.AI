import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const autonomyPath = 'kit/directives/autonomy.md';
const autonomy = read(autonomyPath);

// One approval per task, and the four cases that still stop the planner.
for (const phrase of [
  'this directive wins over general instructions to ask or wait',
  'The person approves the task once',
  'Do not ask whether to continue.',
  'If the check itself is wrong',
  'Never weaken a check or call a failed one passed.',
  'At most two retries for the same cause.',
  'Record each as `Ruling: <decision> — <why> — <cost if wrong>`.',
  'something is destructive or irreversible;',
  'it touches secrets, security or money;',
  'it has an effect outside the project (commit, push, PR, merge and deploy stay with the person);',
  'what the person asked for would have to change, or the plan is so broken that every way forward is a guess.',
  'Ask one question with a recommendation',
  'Visual and behaviour approval happens here.',
]) assert.ok(autonomy.includes(phrase), `autonomy directive lacks: ${phrase}`);

// Both planner entry points must send approved tasks to the autonomy directive.
for (const path of ['kit/agents/planner.md', 'kit/directives/planner.md']) {
  assert.match(read(path), /directives\/autonomy\.md/, `${path} must point to autonomy.md`);
}

// B95: the planner reads autonomy.md at startup, and handoffs pass located tools to the builder.
assert.ok(read('kit/agents/planner.md').includes('`{{KIT}}/directives/planner.md` and `{{KIT}}/directives/autonomy.md`: how you behave, edit and ask.'), 'planner.md must list autonomy.md as rule 1');
assert.ok(autonomy.includes('Read at startup; apply it once a task is approved, and before asking the person anything during it.'), 'autonomy.md lacks the startup reading line');
assert.ok(autonomy.includes('- In a handoff, give the builder the exact command or path of every tool you already located.'), 'autonomy.md lacks the located-tool bullet');

// Retired phrases must not survive anywhere in the directives.
const directiveDir = resolve(root, 'kit/directives');
for (const file of readdirSync(directiveDir)) {
  const text = readFileSync(resolve(directiveDir, file), 'utf8');
  assert.doesNotMatch(text, /No automatic retries/, `${file} keeps «No automatic retries»`);
  assert.doesNotMatch(text, /Never automatically rerun/, `${file} keeps «Never automatically rerun»`);
}

// Size caps (decimal bytes).
const caps = {
  'kit/agents/planner.md': 6000,
  'kit/directives/planner.md': 4000,
  'kit/directives/handoff.md': 4000,
  'kit/directives/builder-blockers.md': 4000,
  [autonomyPath]: 2500,
};
for (const [path, cap] of Object.entries(caps)) {
  const size = statSync(resolve(root, path)).size;
  assert.ok(size <= cap, `${path} is ${size} bytes, above ${cap}`);
}

console.log('autonomy-within-task textual contract passed (not a real model session)');
