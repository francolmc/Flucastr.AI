import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const verification = readFileSync('core/skills/plan-change/references/verification.md', 'utf8');
const rules = readFileSync('core/skills/plan-change/references/rules.md', 'utf8');

test('permite reutilizar pasos solo con política y evidencia aprobada vigente', () => {
  assert.match(verification, /project declares that policy/i);
  assert.match(verification, /prior step passed/i);
  assert.match(verification, /fingerprint covers all inputs and dependencies/i);
  assert.match(verification, /report which steps were reused/i);
});

test('fuerza ejecución cuando falta política, falla, invalidez o cobertura incierta', () => {
  assert.match(verification, /policy is absent/i);
  assert.match(verification, /step failed/i);
  assert.match(verification, /fingerprint is invalid or changed/i);
  assert.match(verification, /coverage is unknown or partial/i);
  assert.match(verification, /execute the step/i);
});

test('mantiene aceptación final Level 3 y distingue limpieza de caché por paso', () => {
  assert.match(verification, /Level 3/);
  assert.match(verification, /clean build/i);
  assert.match(verification, /reusing individual steps/i);
  assert.match(rules, /Level 3.*cache-free construction/i);
  assert.match(rules, /project.*stricter clean-run requirement/i);
});

test('la regla de duración no convierte Level 3 en aceptación sin caché', () => {
  const durationRule = rules.match(/^9\..*$/m)?.[0] ?? '';
  assert.ok(durationRule, 'debe existir la regla 9');
  assert.doesNotMatch(durationRule, /Level 3.*without cache/i);
  assert.match(durationRule, /Level 3.*declared reuse policy/i);
});
