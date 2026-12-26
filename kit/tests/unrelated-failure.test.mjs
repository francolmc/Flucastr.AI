import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const size = (path) => statSync(resolve(root, path)).size;

// Autonomy: new title, reworded bullet, size cap.
const autonomyPath = 'kit/directives/autonomy.md';
const autonomy = read(autonomyPath);
assert.equal(autonomy.split('\n')[0], '# Autonomy', 'autonomy.md title must be « # Autonomy »');
const failedCheck = '- A failed check of this task (`debugging.md`): if the check itself is wrong, fix it so it demands the same, keep the original failure, rerun. If the product is wrong, fix it through the builder. Never weaken a check or call a failed one passed.';
assert.ok(autonomy.split('\n').includes(failedCheck), 'autonomy.md lacks the reworded « A failed check of this task » bullet');
assert.ok(size(autonomyPath) <= 2500, `${autonomyPath} is ${size(autonomyPath)} bytes, above 2500`);

// Debugging: the new section sits right before «## Before changing code».
const debuggingPath = 'kit/directives/debugging.md';
const debugging = read(debuggingPath);
const section = `## Is it this task's?

A failure or oddity belongs to the task only if its change caused it, or what was asked cannot work without fixing it. Judge by that evidence, not by where it shows up.

Anything else stays out: note it under \`## Aside\` in the task sheet, spend no handoff or fix on it, and propose it as a task in the final report. Tell the person at once about a security or data risk.

If it sits inside the task's check, show once that it fails without the change and ask whether to close accepting it or handle it apart; never call it passed.`;
assert.equal(debugging.split(section).length - 1, 1, "debugging.md must hold the « Is it this task's? » section exactly once");
assert.ok(debugging.includes(`${section}\n\n## Before changing code\n`), "the « Is it this task's? » section must sit right before « ## Before changing code »");
assert.ok(size(debuggingPath) <= 4000, `${debuggingPath} is ${size(debuggingPath)} bytes, above 4000`);

// Delegating: the new bullet comes right after the « Make sure that command can run here » bullet.
const delegatingPath = 'kit/directives/delegating.md';
const delegatingLines = read(delegatingPath).split('\n');
const delegatingAnchor = delegatingLines.findIndex((line) => line.startsWith('- Make sure that command can run here.'));
assert.ok(delegatingAnchor >= 0, 'delegating.md lacks the bullet starting « - Make sure that command can run here. »');
assert.equal(
  delegatingLines[delegatingAnchor + 1],
  "- Before a task's first handoff, run its check and note in the sheet what already fails (`debugging.md`).",
  'delegating.md lacks the first-handoff bullet right after « Make sure that command can run here »',
);
assert.ok(size(delegatingPath) <= 4000, `${delegatingPath} is ${size(delegatingPath)} bytes, above 4000`);

// Builder: the new rule comes right after the « Touch only the paths » rule.
const builderPath = 'kit/agents/builder.md';
const builderLines = read(builderPath).split('\n');
const builderAnchor = builderLines.findIndex((line) => line.startsWith('- Touch only the paths'));
assert.ok(builderAnchor >= 0, 'builder.md lacks the rule starting « - Touch only the paths »');
assert.equal(
  builderLines[builderAnchor + 1],
  '- A failure you did not cause, outside the handoff: do not fix it; record it under Deviations. A scenario it breaks still fails.',
  'builder.md lacks the unrelated-failure rule right after « Touch only the paths »',
);
assert.ok(size(builderPath) <= 2400, `${builderPath} is ${size(builderPath)} bytes, above 2400`);

console.log('unrelated-failure textual contract passed');
