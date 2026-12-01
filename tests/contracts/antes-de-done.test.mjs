// A4: antes de DONE, el builder ejecuta check, scope y close; autorrevisa cada A# con archivo:línea; y revisa cuatro defectos frecuentes.
// La comprobación es literal sobre core/contracts/return.md y sobre el puntero de execute-plan. Una copia sin esas frases debe fallar.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const RETURN = 'core/contracts/return.md';
const SKILL = 'core/skills/execute-plan/SKILL.md';

const FRASES = [
  '## Before DONE (A4)',
  '`node scripts/kit.mjs check <plan>`',
  '`node scripts/kit.mjs scope <plan>`',
  '`node scripts/kit.mjs close <plan> --resultado DONE`',
  'header line `A4 — <what it checks>`',
  '`A#: <archivo>:<línea>`',
  'Four frequent defects to check before `DONE`:',
  'An `A#` without a header and `$` command with `exit N` in *Evidence*.',
  '`status` other than `done` while returning `DONE`.',
  'Changes outside *Scope* in `git status`',
  'A check or *Verification* run before the last edit, so its `Fingerprint` is stale.',
];

function cumple(textoReturn, textoSkill) {
  return FRASES.every((f) => textoReturn.includes(f)) && textoSkill.includes('core/contracts/return.md');
}

test('return.md y execute-plan traen las comprobaciones previas a DONE (A4)', () => {
  const retorno = readFileSync(RETURN, 'utf8');
  const skill = readFileSync(SKILL, 'utf8');
  for (const f of FRASES) assert.ok(retorno.includes(f), `falta en ${RETURN}: ${f}`);
  assert.ok(skill.includes('core/contracts/return.md'), `${SKILL} no apunta a ${RETURN}`);
});

test('una copia sin el comando close, sin la autorrevisión o sin el puntero falla (A4)', () => {
  const retorno = readFileSync(RETURN, 'utf8');
  const skill = readFileSync(SKILL, 'utf8');
  assert.equal(cumple(retorno, skill), true);
  assert.equal(cumple(retorno.replace('`node scripts/kit.mjs close <plan> --resultado DONE`', 'cierre'), skill), false);
  assert.equal(cumple(retorno.replace('`A#: <archivo>:<línea>`', 'nota'), skill), false);
  assert.equal(cumple(retorno, skill.replace('core/contracts/return.md', 'otro.md')), false);
});
