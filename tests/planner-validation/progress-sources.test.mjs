import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const guide = await readFile('core/references/planner/progress-report.md', 'utf8');

test('A18: declared steps, activity signals, and reviewed segment state have distinct sources', () => {
  assert.match(guide, /avance\.md.*progress\.jsonl|progress\.jsonl.*avance\.md/i);
  assert.match(guide, /state\.json.*(?:tramo|segment)|(?:tramo|segment).*state\.json/i);
  assert.match(guide, /kit-status/);
  assert.match(guide, /acceptance.*requires independent evidence|independent evidence.*acceptance/i);
});

test('A18: missing or conflicting evidence stays unknown and never proves acceptance by declaration', () => {
  assert.match(guide, /unknown/i);
  assert.match(guide, /conflict/i);
  assert.doesNotMatch(guide, /state\.json order|Use state\.json order/i);
  assert.doesNotMatch(guide, /casilla.*(?:verify|verificaci[oó]n|A#).*(?:aprueba|acept|demuestra)|(?:verify|verificaci[oó]n|A#).*(?:casilla|comando).*(?:aprueba|acept|demuestra)/i);
});

test('A18: retain the concise report, per-repository Git checks, and no automatic polling or builder queries', () => {
  assert.match(guide, /at most four lines|cuatro l[ií]neas/i);
  assert.match(guide, /git status --short.*each declared repository|git status --short.*cada repositorio declarado/i);
  assert.match(guide, /Do not ask the builder/i);
  assert.match(guide, /Do not poll automatically/i);
  assert.match(guide, /inmovilidad|stalled|same.*state\.json/i);
});
