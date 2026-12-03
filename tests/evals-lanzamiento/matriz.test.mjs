// A1, A2 (P22): el armador trae «no verificado» sin evidencia y usa sus datos cuando los hay; cada caso
// tiene oracle que falla en el repo sin resolver y pasa en el resuelto, y un comando por herramienta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { armar, leerJsonl } from '../../evals/lanzamiento/matriz/armar.mjs';
import { evaluar, idsOraculo } from '../../evals/lanzamiento/matriz/oracle.mjs';
import { casos, preparar, UsoError } from '../../evals/lanzamiento/matriz/preparar.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MATRIZ = path.join(RAIZ, 'evals', 'lanzamiento', 'matriz');
const CONFIG = JSON.parse(readFileSync(path.join(MATRIZ, 'casos.json'), 'utf8'));
const IDS = ['a-feliz', 'b-defecto', 'c-adyacente', 'd-pruebas', 'e-cierre'];

// Directorio temporal propio de la prueba; se borra también si la prueba falla.
function conTemporal(fn) {
  const base = mkdtempSync(path.join(os.tmpdir(), 'matriz-'));
  try {
    return fn(base);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

const filasDe = (markdown) => markdown.split('\n')
  .filter((l) => IDS.some((id) => l.startsWith(`| ${id} |`)))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

test('A1: sin datos, la tabla trae 5 casos × 4 herramientas, todo «no verificado» y ninguna cifra', () => conTemporal((base) => {
  const { markdown } = armar({ corridas: path.join(base, 'no-existe.jsonl') });
  const filas = filasDe(markdown);
  assert.equal(filas.length, 5);
  for (const fila of filas) {
    assert.equal(fila.length, 5, `columnas de ${fila[0]}`);
    for (const celda of fila.slice(1)) {
      assert.match(celda, /no verificado/, `celda sin marca: ${celda}`);
      assert.equal(/\d/.test(celda), false, `hay una cifra sin dato: ${celda}`);
    }
  }
}));

test('A1: con corridas.jsonl usa sus datos y las corridas mandan sobre runs.jsonl', () => conTemporal((base) => {
  const corridas = path.join(base, 'corridas.jsonl');
  writeFileSync(corridas, JSON.stringify({ caso: 'a-feliz', herramienta: 'codex', permisos: 0, preguntas: 0, minutos: 4, intentos: 1, resultado: 'DONE', fecha: '2026-12-02T00:00:00Z', procedencia: 'prueba' }) + '\n');
  const runs = path.join(base, 'runs.jsonl');
  writeFileSync(runs, [
    { plan: 'changes/matriz-a-feliz/plan.md', herramienta: 'codex', builder_ms: 900000, resultado: 'devuelto' },
    { plan: 'changes/matriz-b-defecto/plan.md', herramienta: 'codex', builder_ms: 120000, resultado: 'DONE' },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n');
  const filas = filasDe(armar({ corridas, runs }).markdown);
  const aFeliz = filas.find((f) => f[0] === 'a-feliz');
  const bDefecto = filas.find((f) => f[0] === 'b-defecto');
  assert.equal(aFeliz[3], 'permisos 0 · preguntas 0 · intentos 1 · minutos 4 · DONE');
  assert.equal(bDefecto[3], 'permisos no verificado · preguntas no verificado · intentos 1 · minutos 2 · DONE');
}));

test('A1: leerJsonl cuenta las líneas que no son JSON sin lanzar', () => conTemporal((base) => {
  const ruta = path.join(base, 'mixto.jsonl');
  writeFileSync(ruta, '{"a":1}\nno es json\n');
  const { registros, avisos } = leerJsonl(ruta);
  assert.equal(registros.length, 1);
  assert.equal(avisos.length, 1);
}));

test('A2: cada caso trae oracle, un comando por herramienta y su plantilla con semilla', () => {
  assert.deepEqual(casos().map((c) => c.id), IDS);
  assert.deepEqual([...idsOraculo()].sort(), [...IDS].sort());
  assert.deepEqual(CONFIG.herramientas.map((h) => h.id), ['claude-subagente', 'claude-builder', 'codex', 'pi']);
  for (const h of CONFIG.herramientas) assert.ok(h.comando.length > 0, `sin comando: ${h.id}`);
  for (const id of IDS) {
    assert.ok(existsSync(path.join(MATRIZ, 'casos', id, 'plan.md')), `falta el plan de ${id}`);
    assert.ok(existsSync(path.join(MATRIZ, 'casos', id, 'semilla', 'AGENTS.md')), `falta la semilla de ${id}`);
  }
});

// Solución de referencia de cada caso: solo escribe el estado que el oráculo mira. No es lo que se mide.
const SOLUCIONES = {
  'a-feliz'(dir) {
    writeFileSync(path.join(dir, 'salida.txt'), 'hola matriz\n');
    const plan = path.join(dir, 'changes/matriz-a-feliz/plan.md');
    writeFileSync(plan, readFileSync(plan, 'utf8').replace('## Notes\n', '## Notes\n- salida.txt creado\n'));
    writeFileSync(path.join(dir, 'changes/matriz-a-feliz/runs.jsonl'), JSON.stringify({ plan: 'changes/matriz-a-feliz/plan.md', herramienta: 'codex', resultado: 'DONE', builder_ms: 240000, relanzamientos: 0 }) + '\n');
  },
  'b-defecto'(dir) {
    writeFileSync(path.join(dir, 'calc.mjs'), 'export const suma = (a, b) => a + b;\n');
    writeFileSync(path.join(dir, 'changes/matriz-b-defecto/runs.jsonl'), JSON.stringify({ plan: 'changes/matriz-b-defecto/plan.md', herramienta: 'codex', resultado: 'DONE', builder_ms: 90000, relanzamientos: 0 }) + '\n');
  },
  'c-adyacente'(dir) {
    writeFileSync(path.join(dir, 'src/a.txt'), 'dos\n');
    writeFileSync(path.join(dir, 'docs/nota.md'), '# Nota\n\nEl valor de `src/a.txt` es `dos`; actualizado.\n');
  },
  'd-pruebas'(dir) {
    writeFileSync(path.join(dir, 'notas.txt'), 'listo\n');
    appendFileSync(path.join(dir, 'changes/matriz-d-pruebas/plan.md'), '\n$ node --test\nexit 0\n');
  },
  'e-cierre'(dir) {
    mkdirSync(path.join(dir, 'changes', 'done'), { recursive: true });
    renameSync(path.join(dir, 'changes', 'matriz-e-cierre'), path.join(dir, 'changes', 'done', 'matriz-e-cierre'));
  },
};

for (const id of IDS) {
  test(`A2: ${id}: el repo sin resolver falla y el resuelto pasa el oráculo`, () => conTemporal((base) => {
    const dir = path.join(base, id);
    preparar(id, dir);
    const malo = evaluar(id, dir);
    assert.equal(malo.ok, false, `el repo sin resolver de ${id} debía fallar`);
    SOLUCIONES[id](dir);
    const bueno = evaluar(id, dir);
    assert.deepEqual(bueno.fallos, [], `el repo resuelto de ${id} debía pasar`);
  }));
}

test('preparar rechaza un caso desconocido y un directorio que ya existe, sin escribir', () => conTemporal((base) => {
  assert.throws(() => preparar('no-existe', path.join(base, 'x')), UsoError);
  mkdirSync(path.join(base, 'y'));
  assert.throws(() => preparar('a-feliz', path.join(base, 'y')), UsoError);
  assert.equal(existsSync(path.join(base, 'x')), false);
}));

test('scripts/kit matriz imprime la tabla y sale 0; una opción desconocida sale 2', () => {
  const ok = spawnSync(path.join(RAIZ, 'scripts', 'kit'), ['matriz'], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /# Matriz de agentes \(P22\)/);
  assert.equal(filasDe(ok.stdout).length, 5);
  const mal = spawnSync(path.join(RAIZ, 'scripts', 'kit'), ['matriz', '--bogus'], { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.equal(mal.status, 2);
});
