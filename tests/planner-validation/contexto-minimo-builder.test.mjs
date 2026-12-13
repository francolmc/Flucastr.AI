import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const rules = await readFile('core/skills/plan-change/references/rules.md', 'utf8');

test('A1: reúne resultado, alcance, contexto, dependencias, contratos, criterios y comprobaciones', () => {
  for (const category of [
    /intended result/i,
    /scope/i,
    /exclusions/i,
    /context/i,
    /prerequisites/i,
    /dependencies/i,
    /contracts/i,
    /acceptance criteria/i,
    /checks/i,
    /expected results/i,
  ]) assert.match(rules, category);
});

test('A1: admite referencias precisas sin duplicar contenido y conserva garantías de revisión', () => {
  assert.match(rules, /precise references?/i);
  assert.match(rules, /do not duplicate/i);
  assert.match(rules, /human review/i);
  assert.match(rules, /executability/i);
});
