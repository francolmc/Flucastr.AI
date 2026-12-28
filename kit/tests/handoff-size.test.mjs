import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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

console.log('handoff byte-size guidance and UTF-8 threshold fixtures passed');
