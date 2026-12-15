import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const planning = await readFile('core/references/planner/planning.md', 'utf8');
const rules = await readFile('core/skills/plan-change/references/rules.md', 'utf8');

test('A2: explora fuentes vigentes, registra lo conocido y las dudas', () => {
  assert.match(planning, /source.{0,80}current|current.{0,80}source/i);
  assert.match(planning, /known current state/i);
  assert.match(planning, /doubts|uncertainties/i);
});

test('A2: vincula fuente y propuesta con aceptación y actualiza solo con evidencia y permiso', () => {
  assert.match(planning, /source.{0,120}proposed change|proposed change.{0,120}source/i);
  assert.match(planning, /acceptance/i);
  assert.match(planning, /evidence.{0,100}permission|permission.{0,100}evidence/i);
  assert.match(planning, /leave.{0,40}pending|pending.{0,40}update/i);
});

test('A2: el traspaso accesible al builder no impone documentos ni duplica fuentes', () => {
  assert.match(rules, /current source|source of truth/i);
  assert.match(rules, /proposed change/i);
  assert.match(rules, /builder/i);
  assert.match(rules, /without requiring.{0,80}(PRD|specification|spec)/i);
  assert.match(rules, /do not duplicate/i);
});
