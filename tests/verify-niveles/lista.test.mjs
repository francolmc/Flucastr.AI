// A4 (P19): la lista de pasos no cambia salvo lo añadido después: tools/verify/areas.json tiene los mismos ids (sin importar
// el orden) que la línea base de P19 (changes/done/P19-verify-por-niveles/pasos-antes.txt, 39 pasos) más el 30 (P22),
// y que las llamadas «paso» de ./verify y sus scripts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ } from './clon.mjs';

const leer = (rel) => readFileSync(path.join(RAIZ, rel), 'utf8');
const idsAreas = () => JSON.parse(leer('tools/verify/areas.json')).pasos.map((p) => p.id);
const idsBaseline = () => leer('changes/done/P19-verify-por-niveles/pasos-antes.txt')
  .split('\n').map((l) => l.match(/^== (\S+)\.$/)).filter(Boolean).map((m) => m[1]);
const BASE_P19 = 39;
const idsEnVerify = () => {
  const archivos = ['verify', ...readdirSync(path.join(RAIZ, 'tools', 'verify'))
    .filter((f) => f.endsWith('.sh')).map((f) => path.join('tools', 'verify', f))];
  const ids = [];
  for (const f of archivos) {
    for (const m of leer(f).matchAll(/^\s*if paso (\S+) /gm)) ids.push(m[1]);
  }
  return ids;
};

test('A4: areas.json tiene los 39 pasos de la línea base de P19 y el 30 de P22', () => {
  const base = idsBaseline();
  assert.equal(base.length, BASE_P19, `la línea base tiene ${base.length} pasos`);
  const esperados = [...base, '30'];
  assert.equal(esperados.length, 40);
  assert.deepEqual([...idsAreas()].sort(), [...esperados].sort());
});

test('A4: cada paso de la lista se llama en ./verify o en sus scripts, y ninguno sobra', () => {
  const llamados = idsEnVerify();
  assert.deepEqual([...new Set(llamados)].sort(), [...idsAreas()].sort());
  assert.equal(new Set(llamados).size, llamados.length, 'un id de paso se llama dos veces');
});
