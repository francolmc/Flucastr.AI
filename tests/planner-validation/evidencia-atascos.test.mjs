import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const guia = await readFile(new URL('../../core/references/planner/atascos.md', import.meta.url), 'utf8');

test('la guía conserva evidencia con fuentes y contrasta causas sin confundir hechos e hipótesis', () => {
  assert.match(guia, /summari[sz]e (?:the )?(?:available )?(?:evidence|history)[^\n]*(?:attempts|tries)[^\n]*(?:changes|checks)/i);
  assert.match(guia, /sources?[^\n]*(?:available|existing)/i);
  assert.match(guia, /(?:other|previous|prior|earlier) plans/i);
  assert.match(guia, /do not require (?:new )?(?:files|records|logs)/i);
  assert.match(guia, /(?:absence|missing)[^\n]*(?:contradict|conflict)|contradict[^\n]*(?:absence|missing)/i);
  assert.match(guia, /(?:confirmed )?facts/i);
  assert.match(guia, /hypotheses/i);
  assert.match(guia, /missing data/i);
  assert.match(guia, /(?:environment|test|code|model)/i);
  assert.match(guia, /root cause[^\n]*(?:unknown|not established)|cause[^\n]*(?:unknown|not established)/i);
  assert.match(guia, /operational classification[^\n]*(?:not|does not)[^\n]*(?:cause|proof)|classification[^\n]*(?:not|does not)[^\n]*(?:cause|proof)/i);
  assert.match(guia, /secrets/i);
});
