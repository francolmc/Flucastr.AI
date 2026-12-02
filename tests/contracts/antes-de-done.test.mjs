// A4: tras DONE, el harness ejecuta check, scope y close; registra cada A# en runs.jsonl; el builder ya no autorrevisa ni escribe Evidence.
// La comprobación es literal sobre core/contracts/return.md. Una copia sin esas frases debe fallar.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const RETURN = 'core/contracts/return.md';

const FRASES = [
  '## After DONE (harness, A4)',
  '`node scripts/kit.mjs check <plan>`',
  '`node scripts/kit.mjs scope <plan>`',
  '`node scripts/kit.mjs close <plan> --resultado DONE`',
  '`runs.jsonl`',
  '`tail` (at most 40 lines)',
  'Failure: exit 1 or 2, or any row `error` or `falla`.',
  '`devuelto`',
];

function cumple(textoReturn) {
  return FRASES.every((f) => textoReturn.includes(f));
}

test('return.md describe la puerta que el harness ejecuta tras DONE (A4)', () => {
  const retorno = readFileSync(RETURN, 'utf8');
  for (const f of FRASES) assert.ok(retorno.includes(f), `falta en ${RETURN}: ${f}`);
});

test('una copia sin el comando close, sin el registro por A# o sin el fallo devuelto falla (A4)', () => {
  const retorno = readFileSync(RETURN, 'utf8');
  assert.equal(cumple(retorno), true);
  assert.equal(cumple(retorno.replace('`node scripts/kit.mjs close <plan> --resultado DONE`', 'cierre')), false);
  assert.equal(cumple(retorno.replace('`runs.jsonl`', 'registro')), false);
  assert.equal(cumple(retorno.replace('`devuelto`', 'vuelve')), false);
});
