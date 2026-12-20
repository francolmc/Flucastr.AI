import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const directivePath = join(root, 'kit/directives/handoff.md');
const directive = readFileSync(directivePath, 'utf8');

// The protocol specifies a fresh byte measurement immediately before delegation.
for (const phrase of [
  'Immediately before delegating, measure handoff bytes',
  'after any edit, measure again immediately before delegation',
  'If measurement fails or size is at least 3,000 decimal bytes',
  'Count bytes, not characters',
  'Reduce without losing requirements, approval or scope, or propose a split',
  'never truncate automatically',
  'not an automatic barrier',
  'Do only what the handoff asks, nothing more',
  'If unclear or wrong, stop and report; do not guess',
]) assert.ok(directive.includes(phrase), `handoff size guidance lacks: ${phrase}`);

const temp = mkdtempSync(join(tmpdir(), 'flucastr-handoff-size-'));
try {
  const below = join(temp, 'below.md');
  const atLimit = join(temp, 'at-limit.md');
  // 1499 ASCII bytes plus 750 two-byte characters = 2999 UTF-8 bytes.
  writeFileSync(below, 'x'.repeat(1499) + 'é'.repeat(750));
  writeFileSync(atLimit, 'x'.repeat(1500) + 'é'.repeat(750));
  assert.equal(statSync(below).size, 2999);
  assert.ok(statSync(below).size < 3000, '2999 bytes must be below the threshold');
  assert.equal(statSync(atLimit).size, 3000);
  assert.ok(!(statSync(atLimit).size < 3000), '3000 bytes must not be below the threshold');
  assert.equal(('x'.repeat(1499) + 'é'.repeat(750)).length, 2249, 'fixture includes multibyte characters');
} finally {
  rmSync(temp, { recursive: true, force: true });
}

assert.ok(statSync(directivePath).size <= 4000, 'handoff directive exceeds 4000 bytes');
console.log('handoff byte-size guidance, UTF-8 threshold fixtures, and directive cap passed');
