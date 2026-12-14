import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const guia = await readFile(new URL('../../core/references/planner/atascos.md', import.meta.url), 'utf8');

test('la guía identifica señales de enfrascamiento sin inventar causas, costos ni cortes automáticos', () => {
  assert.match(guia, /two failures with the same evidenced cause/i);
  assert.match(guia, /three (?:related )?failures[^\n]*same objective/i);
  assert.match(guia, /(?:across|between) plans and branches/i);
  assert.match(guia, /activity[^\n]*progress toward the stated acceptance/i);
  assert.match(guia, /record elapsed time and resource use only when those data are available/i);
  assert.match(guia, /(?:not verifiable|cannot be verified)/i);
  assert.match(guia, /do not infer a common cause/i);
  assert.match(guia, /never authorizes automatically stopping or cutting off a process/i);
  assert.match(guia, /avoid counting the same event twice/i);
});
