// A7 (P19, D-02, D-10, D-14): la caché por paso reutiliza solo lo que pasó con la misma huella.
// Un cambio en un archivo de un solo paso cambia solo la huella de ese paso; un paso que falló no queda guardado;
// --sin-cache (y VERIFY_SIN_CACHE=1) corre todo. Trabaja sobre un clon: tools/verify/pasos.mjs usa su propia raíz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { conClon } from './clon.mjs';

const pasos = (dir, args, env = {}) => spawnSync('node', ['tools/verify/pasos.mjs', ...args], {
  cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env },
});
const ids = (dir) => JSON.parse(readFileSync(path.join(dir, 'tools', 'verify', 'areas.json'), 'utf8')).pasos;

// Escribe la medición de una corrida: cada id «corrio» con su huella y, si `pasaron` no lo incluye, sin paso siguiente.
function corrida(dir, entradas, cerrarFin = true) {
  const t = 2000;
  const lineas = entradas.map((e, i) => JSON.stringify({ id: e.id, t: t + i, estado: 'corrio', huella: e.huella }));
  if (cerrarFin) lineas.push(JSON.stringify({ id: 'fin', t: t + entradas.length }));
  mkdirSync(path.join(dir, 'pruebas', '.temporales'), { recursive: true });
  writeFileSync(path.join(dir, 'pruebas', '.temporales', 'verify-tiempos.jsonl'), lineas.join('\n') + '\n');
  const r = pasos(dir, ['cerrar']);
  assert.equal(r.status, 0, r.stderr);
}

// Huella de cada paso que se puede cachear, tal como la calcula decidir sin caché.
function huellas(dir) {
  const out = {};
  for (const p of ids(dir)) {
    if (p.cache === false) continue;
    const r = pasos(dir, ['decidir', p.id, '--sin-cache']);
    assert.equal(r.status, 0, `decidir ${p.id}: ${r.stdout}${r.stderr}`);
    out[p.id] = r.stdout.trim().replace(/^correr /, '');
  }
  return out;
}

test('A7: tras una corrida que pasó, todos los pasos cacheables se reutilizan', () => conClon((dir) => {
  const h = huellas(dir);
  corrida(dir, Object.entries(h).map(([id, huella]) => ({ id, huella })));
  for (const id of Object.keys(h)) {
    const r = pasos(dir, ['decidir', id]);
    assert.equal(r.status, 1, `el paso ${id} debía reutilizarse: ${r.stdout}`);
    assert.equal(r.stdout.trim(), `reutilizado (huella ${h[id]})`);
  }
}));

test('A7: un cambio en un archivo de un solo paso (tests/kit-close/) solo invalida ese paso', () => conClon((dir) => {
  const antes = huellas(dir);
  corrida(dir, Object.entries(antes).map(([id, huella]) => ({ id, huella })));
  appendFileSync(path.join(dir, 'tests', 'kit-close', 'run.mjs'), '\n// cambio de prueba (P19 A7)\n');
  const despues = huellas(dir);
  const cambiados = Object.keys(antes).filter((id) => antes[id] !== despues[id]);
  assert.deepEqual(cambiados, ['18'], `cambiaron las huellas de: ${cambiados.join(', ')}`);
  assert.equal(pasos(dir, ['decidir', '18']).status, 0, 'el paso 18 debía correr');
  assert.equal(pasos(dir, ['decidir', '17']).status, 1, 'el paso 17 debía seguir reutilizado');
}));

test('A7: un cambio en el kit que el paso lee (scripts/) invalida también los pasos de instalación', () => conClon((dir) => {
  const antes = huellas(dir);
  corrida(dir, Object.entries(antes).map(([id, huella]) => ({ id, huella })));
  appendFileSync(path.join(dir, 'guardrails', 'deny-codex.mjs'), '\n// cambio de prueba (P19 A7 cache_globs)\n');
  const despues = huellas(dir);
  for (const id of ['3h', '2', '6']) assert.notEqual(despues[id], antes[id], `el paso ${id} debía cambiar de huella`);
  assert.equal(despues['1'], antes['1'], 'el paso 1 no lee guardrails/ y debía conservar su huella');
}));

test('A7: un paso que falló no queda guardado en la caché', () => conClon((dir) => {
  const h = huellas(dir);
  // «18» no tiene paso siguiente: falló. El resto sí pasó.
  const entradas = Object.entries(h).filter(([id]) => id !== '18').map(([id, huella]) => ({ id, huella }));
  entradas.push({ id: '18', huella: h['18'] });
  corrida(dir, entradas, false);
  const cache = JSON.parse(readFileSync(path.join(dir, 'pruebas', '.temporales', 'verify-cache.json'), 'utf8'));
  assert.equal(cache['18'], undefined, 'el paso fallido no debía quedar en la caché');
  assert.equal(pasos(dir, ['decidir', '18']).status, 0, 'el paso fallido debía volver a correr');
  assert.equal(pasos(dir, ['decidir', '17']).status, 1, 'un paso que pasó sigue reutilizándose');
}));

test('A7: --sin-cache y VERIFY_SIN_CACHE=1 corren todo aunque la caché tenga la huella', () => conClon((dir) => {
  const h = huellas(dir);
  corrida(dir, Object.entries(h).map(([id, huella]) => ({ id, huella })));
  const sin = pasos(dir, ['decidir', '17', '--sin-cache']);
  assert.equal(sin.status, 0, sin.stdout);
  assert.match(sin.stdout, /^correr /);
  const env = pasos(dir, ['decidir', '17'], { VERIFY_SIN_CACHE: '1' });
  assert.equal(env.status, 0, env.stdout);
  assert.match(env.stdout, /^correr /);
  assert.equal(pasos(dir, ['decidir', '17']).status, 1, 'sin la opción, la caché sí reutiliza');
}));
