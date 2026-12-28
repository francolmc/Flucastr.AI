import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

// Size caps on kit instruction files, in decimal bytes. The folders are read, so every new file is capped too.
// The planner's startup files share one total cap; the other agent and directive files keep a per-file cap.
const root = resolve(new URL('../..', import.meta.url).pathname);
const mdFiles = (dir) => readdirSync(resolve(root, dir)).filter((name) => name.endsWith('.md')).map((name) => `${dir}/${name}`);
const startupFiles = [
  'kit/agents/planner.md',
  'kit/directives/planner.md',
  'kit/directives/autonomy.md',
  'kit/directives/backlog.md',
  'kit/directives/budget.md',
];
const startupCap = 19700;
const caps = [
  ...mdFiles('kit/agents').filter((rel) => !startupFiles.includes(rel)).map((rel) => [rel, 6144]),
  ...mdFiles('kit/directives').filter((rel) => !startupFiles.includes(rel)).map((rel) => [rel, 6144]),
];
assert.ok(caps.length > 0, 'no kit instruction files found');
for (const [rel, cap] of caps) {
  const size = statSync(resolve(root, rel)).size;
  assert.ok(size <= cap, `${rel} is ${size} bytes, above ${cap}`);
}
const startupTotal = startupFiles.reduce((sum, rel) => sum + readFileSync(resolve(root, rel)).length, 0);
assert.ok(startupTotal <= startupCap, `startup files total ${startupTotal} bytes, above ${startupCap}`);
console.log(`budget: ${caps.length} kit instruction files within their size caps; startup files ${startupTotal}/${startupCap} bytes`);
