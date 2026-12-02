// A1 (P19): un cambio solo de docs/ corre como mucho 5 pasos y termina en 30 s o menos, con ./verify --cambios.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { conClon } from './clon.mjs';

test('A1: cambio solo de docs corre ≤5 pasos en ≤30 s con ./verify --cambios', () => conClon((dir) => {
  appendFileSync(path.join(dir, 'docs', 'glosario.md'), '\n<!-- cambio de prueba (P19 A1) -->\n');
  const t0 = Date.now();
  const r = spawnSync('bash', ['verify', '--cambios'], { cwd: dir, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] });
  const segundos = (Date.now() - t0) / 1000;
  const salida = r.stdout + r.stderr;
  assert.equal(r.status, 0, salida.slice(-2000));
  const corrieron = Number((salida.match(/corrieron (\d+)/) || [])[1]);
  assert.ok(Number.isFinite(corrieron), `no hay «corrieron N» en la línea de resumen:\n${salida.slice(-800)}`);
  assert.ok(corrieron <= 5, `corrieron ${corrieron} pasos; el límite es 5`);
  assert.ok(segundos <= 30, `la corrida duró ${segundos.toFixed(1)} s; el límite es 30`);
}));

test('A3: una segunda corrida sin cambios reutiliza los pasos en 10 s o menos, sin ejecutar ninguno', () => conClon((dir) => {
  appendFileSync(path.join(dir, 'docs', 'glosario.md'), '\n<!-- cambio de prueba (P19 A3) -->\n');
  const corre = () => {
    const t0 = Date.now();
    const r = spawnSync('bash', ['verify', '--cambios'], { cwd: dir, encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] });
    return { r, segundos: (Date.now() - t0) / 1000, salida: r.stdout + r.stderr };
  };
  const primera = corre();
  assert.equal(primera.r.status, 0, primera.salida.slice(-2000));
  const segunda = corre();
  assert.equal(segunda.r.status, 0, segunda.salida.slice(-2000));
  assert.match(segunda.salida, /corrieron 0\b/, `la segunda corrida ejecutó pasos:\n${segunda.salida.slice(-800)}`);
  assert.match(segunda.salida, /reutilizados [1-9]/, `la segunda corrida no reutilizó pasos:\n${segunda.salida.slice(-800)}`);
  assert.ok(segunda.segundos <= 10, `la segunda corrida duró ${segunda.segundos.toFixed(1)} s; el límite es 10`);
  const tiempos = readFileSync(path.join(dir, 'pruebas', '.temporales', 'verify.log'), 'utf8');
  assert.match(tiempos, /== \d+[a-z]*\. .* == reutilizado \(huella [0-9a-f]{12}\)/);
}));
