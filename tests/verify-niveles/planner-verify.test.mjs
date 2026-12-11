// A17: la suite del planner forma parte del paso 23, y su mapa cubre todas sus lecturas para selección y caché.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { conClon } from './clon.mjs';

const ejecutar = (dir, comando, args) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return spawnSync(comando, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env });
};
const decidir = (dir, ...args) => ejecutar(dir, 'node', ['tools/verify/pasos.mjs', 'decidir', '23', ...args]);
const huella = (dir) => {
  const r = decidir(dir, '--sin-cache');
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  return r.stdout.trim().replace(/^correr /, '');
};
const cachearPaso23 = (dir) => {
  mkdirSync(path.join(dir, 'pruebas', '.temporales'), { recursive: true });
  writeFileSync(path.join(dir, 'pruebas', '.temporales', 'verify-tiempos.jsonl'), `${JSON.stringify({ id: '23', t: 2000, estado: 'corrio', huella: huella(dir) })}\n${JSON.stringify({ id: 'fin', t: 2001 })}\n`);
  const cerrado = ejecutar(dir, 'node', ['tools/verify/pasos.mjs', 'cerrar']);
  assert.equal(cerrado.status, 0, `${cerrado.stdout}${cerrado.stderr}`);
};

const ENTRADAS = [
  'tests/planner-validation/protocol.test.mjs',
  'core/references/planner/workflow-detail.md',
  'docs/evaluaciones/planner.md',
  'docs/como-funciona.md',
];

test('A17: cambio en cada lectura de la suite selecciona el paso 23 e invalida su huella', () => conClon((dir) => {
  for (const entrada of ENTRADAS) {
    const antes = huella(dir);
    const archivo = path.join(dir, entrada);
    appendFileSync(archivo, '\n<!-- cambio temporal A17 -->\n');
    const despues = huella(dir);
    assert.notEqual(despues, antes, `el cambio en ${entrada} debía invalidar la huella`);
    const seleccion = decidir(dir, '--cambios');
    assert.equal(seleccion.status, 0, `${entrada} debía seleccionar paso 23: ${seleccion.stdout}${seleccion.stderr}`);
  }
}));

test('A17: la caché válida se reutiliza y al cambiar una referencia verify ejecuta el paso 23', () => conClon((dir) => {
  cachearPaso23(dir);
  const inicial = decidir(dir);
  assert.equal(inicial.status, 1, `la caché válida debía reutilizarse: ${inicial.stdout}${inicial.stderr}`);
  assert.match(inicial.stdout, /^reutilizado /);

  appendFileSync(path.join(dir, 'core/references/planner/planning.md'), '\n<!-- cambio temporal A17 -->\n');
  const seleccion = decidir(dir, '--cambios');
  assert.equal(seleccion.status, 0, `el cambio debe seleccionar el paso 23: ${seleccion.stdout}${seleccion.stderr}`);
  const verify = ejecutar(dir, './verify', ['--cambios']);
  const salida = `${verify.stdout}\n${verify.stderr}`;
  assert.equal(verify.status, 0, `verify debía ejecutar y pasar el paso 23: ${salida}`);
  assert.match(salida, /corrieron [1-9]/, `verify debía correr los pasos seleccionados: ${salida}`);
  assert.match(salida, /VERIFY OK/);
  const posterior = decidir(dir);
  assert.equal(posterior.status, 1, `el paso 23 ejecutado y pasado debe quedar cacheado: ${posterior.stdout}${posterior.stderr}`);
}));

test('A17: una prueba planner fallida hace fallar realmente el paso 23 de verify', () => conClon((dir) => {
  const archivo = path.join(dir, 'tests/planner-validation/protocol.test.mjs');
  appendFileSync(archivo, '\ntest("fallo sintético A17", () => assert.equal(true, false));\n');
  const verify = ejecutar(dir, './verify', ['--cambios', '--sin-cache']);
  const salida = `${verify.stdout}\n${verify.stderr}`;
  assert.notEqual(verify.status, 0, `verify debía fallar: ${salida}`);
  assert.match(salida, /23: pruebas de contexto, hook o planner no pasaron/, `el fallo debe pertenecer al paso 23: ${salida}`);
  assert.match(salida, /fallo sintético A17/, `la suite planner debe ser la causa: ${salida}`);
}));
