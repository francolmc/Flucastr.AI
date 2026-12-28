import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const autonomyPath = 'kit/directives/autonomy.md';
const autonomy = read(autonomyPath);

// One approval per task, and the four cases that still stop the planner.
for (const phrase of [
  'it wins over general instructions to ask or wait',
  'The person approves the task once',
  'If the product is wrong, fix it through the builder.',
  'Then report it blocked and finish what is independent.',
  'Within an approved task the planner may edit without a builder',
  'an executable check named before editing and run after',
  'One final report, in plain words',
  'Do not ask whether to continue.',
  'if the check itself is wrong',
  'Never weaken a check or call a failed one passed.',
  'At most two retries for the same cause, and three failed fixes for the same problem',
  'Record each as `Ruling: <decision> — <why> — <cost if wrong>`.',
  'something is destructive or irreversible;',
  'it touches secrets, security or money;',
  'it has an effect outside the project (commit, push, PR, merge and deploy stay with the person);',
  'what the person asked for would have to change, the plan is so broken that every way forward is a guess, or three fixes of one problem failed.',
  'Ask one question with a recommendation',
  'Visual and behaviour approval happens here.',
]) assert.ok(autonomy.includes(phrase), `autonomy directive lacks: ${phrase}`);

// Both planner entry points must send approved tasks to the autonomy directive.
for (const path of ['kit/agents/planner.md', 'kit/directives/planner.md']) {
  assert.match(read(path), /directives\/autonomy\.md/, `${path} must point to autonomy.md`);
}

// B95: the planner reads autonomy.md at startup, and handoffs pass located tools to the builder.
assert.ok(read('kit/agents/planner.md').includes('`{{KIT}}/directives/planner.md` and `{{KIT}}/directives/autonomy.md`: how you behave, edit and ask.'), 'planner.md must list autonomy.md as rule 1');
assert.ok(autonomy.includes('Read at startup; apply it once a task is approved, and before asking the person anything.'), 'autonomy.md lacks the startup reading line');
assert.ok(autonomy.includes('- In a handoff, give the builder the exact command or path of every tool you already located.'), 'autonomy.md lacks the located-tool bullet');

// B104: whole-task approval, precise blockers, and ✅ only when nothing approved is open.
for (const phrase of [
  'never ask per stage.',
  'Say what a blocker stops, what remains doable and what unblocks it.',
  'A condition on activating does not stop building or testing with fictitious data.',
]) assert.ok(autonomy.includes(phrase), `autonomy directive lacks: ${phrase}`);
for (const phrase of [
  '`✅ <finished; what comes next and what the person must do>`',
  '`✅` only when no approved work is open; if nothing stops it, continue.',
  'Leave a task before `Done` only if the person parks it (`Parked:` line), noting in its sheet what is left.',
]) assert.ok(read('kit/directives/planner.md').includes(phrase), `planner directive lacks: ${phrase}`);

// B124.2: fewer steps and one session per task, so less context is resent.
assert.ok(read('kit/agents/planner.md').includes('Batch independent reads and commands in one step. When a task closes, suggest a new session.'), 'planner.md lacks the context cost line');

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
  'kit/directives/planner.md': 6000,
  'kit/directives/handoff.md': 4000,
  'kit/directives/builder-blockers.md': 4000,
  [autonomyPath]: 2500,
  'kit/directives/debugging.md': 4000,
};
for (const [path, cap] of Object.entries(caps)) {
  const size = statSync(resolve(root, path)).size;
  assert.ok(size <= cap, `${path} is ${size} bytes, above ${cap}`);
}

// The debugging method: no fix before the cause, and a stop after three failed fixes.
const debugging = read('kit/directives/debugging.md');
for (const phrase of [
  'No fix before the cause is investigated.',
  'Revert a failed fix before the next one',
  'Stop changing code.',
  'Approved by the person: <date>',
]) assert.ok(debugging.includes(phrase), `debugging directive lacks: ${phrase}`);

console.log('autonomy-within-task textual contract passed (not a real model session)');
