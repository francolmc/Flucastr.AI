import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const guia = await readFile(new URL('../../core/references/planner/atascos.md', import.meta.url), 'utf8');

test('la guía prescribe una respuesta verificable a señales de enfrascamiento sin ocultar aceptación', () => {
  assert.match(guia, /avoid repeating the same cycle without a change/i);
  assert.match(guia, /change strategy|divide/i);
  assert.match(guia, /safe and verifiable alternative/i);
  assert.match(guia, /preserv(?:e|es|ing) (?:the )?(?:objective|goal)[^\n]*(?:history|acceptance)/i);
  assert.match(guia, /(?:no safe|no verifiable|rescue)[^\n]*pause/i);
  assert.match(guia, /report[^\n]*(?:attempts|tries)[^\n]*pending acceptance/i);
  assert.match(guia, /known[^\n]*unknown/i);
  assert.match(guia, /recommended next step/i);
  assert.match(guia, /do not automatically stop or cut off a process/i);
  assert.match(guia, /changing plan or branch does not recover exhausted attempts/i);
  assert.match(guia, /existing escalation ladder/i);
  assert.match(guia, /permission/i);
  assert.match(guia, /relaunch expressly permitted by that ladder/i);
});
