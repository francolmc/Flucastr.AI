import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

// Closing wording: handoffs are temporary and `close` deletes them; sheets are archived at closing.
const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');
const handoff = read('kit/directives/handoff.md');
const backlog = read('kit/directives/backlog.md');
const blockers = read('kit/directives/builder-blockers.md');
const documents = read('kit/directives/documents.md');
const autonomy = read('kit/directives/autonomy.md');

const replaced = [
  [handoff, 'handoff.md', [
    "- Both are temporary, never archived. Once the task is in `Done` or `Won't` and durable facts are saved, run the kit's `bin/flucastr-handoff close <TASK>`.",
  ], [
    'When the task is validated and moved to `Done`, both files are deleted.',
  ]],
  [backlog, 'backlog.md', [
    'At closing, `bin/flucastr-handoff close <ID>` moves it',
    "Once in `Done` or `Won't`, save what is durable and run the kit's `bin/flucastr-handoff close <ID>`: it deletes its handoffs and reports and archives its sheet; any other move requires concrete approval.",
  ], [
    'When its entry reaches `docs/backlog-archive.md`, `bin/flucastr-archive` moves it',
    'A task sheet moves only when its entry is archived (`bin/flucastr-archive`)',
  ]],
  [blockers, 'builder-blockers.md', [
    "- When the task moves to `Done` or `Won't`, record what is durable in the task sheet or backlog, then run the kit's `bin/flucastr-handoff close <TASK>`: handoffs and reports are temporary, deleted and never archived. Never delete evidence automatically: captures and other files stay and the person decides.",
  ], [
    "- When the task moves to `Done` or `Won't`, delete both files",
    'If they were committed, git history keeps them.',
  ]],
  [documents, 'documents.md', [
    "1. For each task now in `Done` or `Won't`, run the kit's `bin/flucastr-handoff close <TASK>` from the project folder: it deletes its handoffs and reports, keeps other files and archives closed sheets; no approval needed. With none, run `bin/flucastr-archive`.",
    'Handoffs and reports are not history: `close` deletes them; never archive them.',
  ], [
    "1. Run the kit's `bin/flucastr-archive` on the project root",
  ]],
  [autonomy, 'autonomy.md', [
    '(kit `close`/archive aside)',
  ], [
    '(`flucastr-archive` aside)',
  ]],
];

for (const [text, name, added, removed] of replaced) {
  for (const phrase of added) assert.ok(text.includes(phrase), `${name} lacks new text: ${phrase}`);
  for (const phrase of removed) assert.ok(!text.includes(phrase), `${name} still has old text: ${phrase}`);
}

const limits = {
  'kit/directives/handoff.md': 4000,
  'kit/directives/backlog.md': 4000,
  'kit/directives/builder-blockers.md': 4000,
  'kit/directives/autonomy.md': 2500,
};
for (const [rel, max] of Object.entries(limits)) {
  const size = statSync(resolve(root, rel)).size;
  assert.ok(size <= max, `${rel} is ${size} bytes, over ${max}`);
}

console.log('closing rules: new directive wording present, old wording gone, byte limits hold (not a real model session)');
