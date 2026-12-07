import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSyncSeguro } from '../../tools/spawn/sync-seguro.mjs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/review-plan.mjs');
const run = (file) => spawnSyncSeguro(process.execPath, [script, file], { encoding: 'utf8' });
const temporary = async (callback) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'rp-marca-'));
  try { await callback(dir); } finally { await rm(dir, { recursive: true, force: true }); }
};

// Campos que exige «tramo-listo: 1» en cada tramo (A8). El orden es el de la plantilla.
const CAMPOS = {
  'Context': 'Context: `src/a.js:3` función de guardado.',
  'Edge cases': 'Edge cases: un cambio vacío no se guarda.',
  'Contracts to keep': 'Contracts to keep: la firma de guardar no cambia.',
  'Concrete example of the expected result': 'Concrete example of the expected result: guardar «x» devuelve «x».',
  'Do not touch': 'Do not touch: `docs/`.',
};
const EJECUTABLE = '- A1: el cambio queda guardado; check with `node --check src/a.js`; expect exit 0.';

const tramo = (n, { omitir = [], vaciar = [], criterio = EJECUTABLE, campos = {} } = {}) => [
  `### Segment ${n} — Story: guardar el cambio`,
  ...Object.entries({ ...CAMPOS, ...campos })
    .filter(([nombre]) => !omitir.includes(nombre))
    .map(([nombre, texto]) => (vaciar.includes(nombre) ? `${nombre}:` : texto)),
  'Files: `src/a.js`',
  'WHEN guardo el cambio THEN queda disponible (A1)',
  'Acceptance:',
  criterio,
  'TODO:',
  '- [ ] 1.1 Edita `src/a.js` (A1). Check: `node --check src/a.js`; expect exit 0.',
  'Segment verification: `node --check src/a.js` — level 1; exit 0; covers A1.',
].join('\n');

const plan = ({ cabecera = '', extra = '', tramos = [tramo(1)] } = {}) => `---
status: draft
format: 2
${cabecera}branch: feature/guardar
base: main
repos: [.]
---
# Guardar el cambio

## Goal
Guardar el cambio para que siga disponible.

## Scope
\`src/a.js\`
${extra}
## Verification
\`node --check src/a.js\` — define listo.

## Steps
${tramos.join('\n')}
`;

const MARCA = 'tramo-listo: 1\n';
const lineaDe = (source, prefijo) => source.split('\n').findIndex((linea) => linea.startsWith(prefijo)) + 1;

test('plan con la marca y tramos completos pasa sin avisos', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: MARCA }));
  const result = run(file);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout, '');
}));

test('tramo sin «Edge cases:» avisa con archivo y línea del tramo, exit 1', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  const source = plan({ cabecera: MARCA, tramos: [tramo(1, { omitir: ['Edge cases'] })] });
  await writeFile(file, source);
  const result = run(file);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const linea = lineaDe(source, '### Segment 1');
  assert.match(result.stdout, new RegExp(`plan\\.md:${linea}: tramo-listo: falta «Edge cases:» .*tramo 1`));
}));

test('campo presente pero vacío cuenta como falta', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { vaciar: ['Do not touch'] })] }));
  const result = run(file);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /tramo-listo: falta «Do not touch:» .*tramo 1/);
}));

test('dos tramos con solo el segundo incompleto avisan solo sobre el segundo', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  const source = plan({
    cabecera: `${MARCA}continuity: continuous\n`,
    tramos: [tramo(1), tramo(2, { omitir: ['Contracts to keep'] })],
  });
  await writeFile(file, source);
  const result = run(file);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const avisos = result.stdout.split('\n').filter((linea) => linea.includes('tramo-listo'));
  assert.equal(avisos.length, 1, result.stdout);
  assert.match(avisos[0], new RegExp(`plan\\.md:${lineaDe(source, '### Segment 2')}: tramo-listo: falta «Contracts to keep:» .*tramo 2`));
}));

test('Context sin ruta archivo:línea ni «archivo nuevo» avisa; con «archivo nuevo» pasa', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { campos: { Context: 'Context: el módulo de guardado.' } })] }));
  const sinRuta = run(file);
  assert.equal(sinRuta.status, 1, sinRuta.stdout + sinRuta.stderr);
  assert.match(sinRuta.stdout, /tramo-listo: Context: necesita una ruta archivo:línea o «archivo nuevo»/);

  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { campos: { Context: 'Context: archivo nuevo `src/guardar.js`.' } })] }));
  const conNuevo = run(file);
  assert.equal(conNuevo.status, 0, conNuevo.stdout + conNuevo.stderr);
}));

test('A# sin comando ejecutable avisa; «revisión manual» y expect contiene pasan', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { criterio: '- A1: el cambio queda guardado.' })] }));
  const sinComando = run(file);
  assert.equal(sinComando.status, 1, sinComando.stdout + sinComando.stderr);
  assert.match(sinComando.stdout, /tramo-listo: A1 no es ejecutable/);

  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { criterio: '- A1: el cambio queda guardado; revisión manual.' })] }));
  const manual = run(file);
  assert.equal(manual.status, 0, manual.stdout + manual.stderr);

  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { criterio: '- A1: el cambio queda guardado; check with `node --check src/a.js`; expect contiene «guardado».' })] }));
  const contiene = run(file);
  assert.equal(contiene.status, 0, contiene.stdout + contiene.stderr);
}));

test('A# con expect que no es exit, falla ni contiene avisa', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: MARCA, tramos: [tramo(1, { criterio: '- A1: el cambio queda guardado; check with `node --check src/a.js`; expect that it saves.' })] }));
  const result = run(file);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /tramo-listo: A1 no es ejecutable/);
}));

test('«Open questions:» con contenido avisa; «ninguna» no', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: MARCA, extra: 'Open questions: ¿se guarda también el borrador?\n' }));
  const conContenido = run(file);
  assert.equal(conContenido.status, 1, conContenido.stdout + conContenido.stderr);
  assert.match(conContenido.stdout, /tramo-listo: Open questions: tiene contenido/);

  await writeFile(file, plan({ cabecera: MARCA, extra: 'Open questions: ninguna\n' }));
  const vacia = run(file);
  assert.equal(vacia.status, 0, vacia.stdout + vacia.stderr);
}));

test('sin la marca no hay avisos de tramo-listo, aunque falten los campos', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({
    extra: 'Open questions: ¿y el borrador?\n',
    tramos: [tramo(1, { omitir: ['Edge cases', 'Context'], criterio: '- A1: el cambio queda guardado.' })],
  }));
  const result = run(file);
  assert.doesNotMatch(result.stdout, /tramo-listo/);
}));

test('sin la marca, un plan completo sigue pasando', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ tramos: [tramo(1, { omitir: ['Edge cases'] })] }));
  const result = run(file);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout, '');
}));

test('con «encadenar: si» no avisa por faltar continuity en dos tramos', async () => temporary(async (dir) => {
  const file = path.join(dir, 'plan.md');
  await writeFile(file, plan({ cabecera: `${MARCA}encadenar: si\n`, tramos: [tramo(1), tramo(2)] }));
  const result = run(file);
  assert.doesNotMatch(result.stdout, /sin «continuity: continuous»/);
  assert.equal(result.status, 0, result.stdout + result.stderr);
}));
