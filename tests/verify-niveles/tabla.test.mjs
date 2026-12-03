// A5 (P19): la tabla de duración lista los pasos con sus segundos y su estado (39 de P19 más el 30 de P22).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { conClon } from './clon.mjs';

test('A5: la tabla lista los 40 ids con segundos y estado', () => conClon((dir) => {
  const ids = JSON.parse(readFileSync(path.join(dir, 'tools', 'verify', 'areas.json'), 'utf8')).pasos.map((p) => p.id);
  assert.equal(ids.length, 40);
  const lineas = ids.map((id, i) => JSON.stringify({ id, t: 1000 + i * 2, estado: 'corrio', huella: 'x' }));
  lineas.push(JSON.stringify({ id: 'fin', t: 1000 + ids.length * 2 }));
  mkdirSync(path.join(dir, 'pruebas', '.temporales'), { recursive: true });
  writeFileSync(path.join(dir, 'pruebas', '.temporales', 'verify-tiempos.jsonl'), lineas.join('\n') + '\n');

  const r = spawnSync('node', ['tools/verify/pasos.mjs', 'tabla'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.equal(r.status, 0, r.stderr);
  const filas = r.stdout.split('\n')
    .map((l) => l.match(/^(\S+)\s+(\d+|-)\s+(\S.*)$/))
    .filter((m) => m && m[1] !== 'id')
    .map((m) => ({ id: m[1], segundos: m[2], estado: m[3] }));
  assert.equal(filas.length, 40, `filas: ${filas.length}`);
  assert.deepEqual(filas.map((f) => f.id), ids);
  for (const f of filas) {
    assert.equal(f.segundos, '2', `paso ${f.id}`);
    assert.equal(f.estado, 'corrio', `paso ${f.id}`);
  }
}));
