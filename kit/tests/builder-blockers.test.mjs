import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const read = (path) => readFileSync(resolve(root, path), 'utf8');

// Report template keeps its status line, section headings and field names, and stays small.
const template = read('kit/templates/report.md');
for (const phrase of [
  '**Status:** completed | blocked | interrupted',
  '## Done',
  '## Files',
  '## Existing',
  'Read:',
  'Reused or preserved:',
  '## Attempts',
  '## Evidence',
  'pass | fail | not run',
  '## Deviations',
]) assert.ok(template.includes(phrase), `report template lacks: ${phrase}`);
assert.ok(Buffer.byteLength(template, 'utf8') < 800, 'report template exceeds 800 bytes');

console.log('builder report template fields checked (wording is covered by rules.test.mjs)');
