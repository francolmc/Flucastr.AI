import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { spawnSyncSeguro } from '../../tools/spawn/sync-seguro.mjs';

// Pruebas de diagnose (A7, A8, A9): etiqueta Acceptance, dependencias del sandbox según PATH
// y avisos de cada herramienta solo si su carpeta de configuración existe.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const diagnoseScript = path.join(root, 'core/skills/diagnose/scripts/diagnose.mjs');
const linux = process.platform === 'linux';

function temporal(t, prefijo) {
  const dir = mkdtempSync(path.join(os.tmpdir(), prefijo));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// Ejecutable ficticio: diagnose solo comprueba que exista y sea ejecutable.
function ejecutable(dir, nombre) {
  mkdirSync(dir, { recursive: true });
  const ruta = path.join(dir, nombre);
  writeFileSync(ruta, '#!/bin/sh\nexit 0\n');
  chmodSync(ruta, 0o755);
}

function proyecto(t, agents) {
  const dir = temporal(t, 'avisos-proyecto-');
  if (agents !== undefined) writeFileSync(path.join(dir, 'AGENTS.md'), agents);
  return dir;
}

// Ejecuta diagnose con HOME, carpetas de Codex y Pi y PATH controlados. Sin variables propias, no hereda las reales.
function diagnosticar(dir, { home, PATH: ruta, codex, pi } = {}) {
  const env = { ...process.env, HOME: home };
  delete env.CODEX_HOME;
  delete env.PI_CODING_AGENT_DIR;
  if (codex !== undefined) env.CODEX_HOME = codex;
  if (pi !== undefined) env.PI_CODING_AGENT_DIR = pi;
  if (ruta !== undefined) env.PATH = ruta;
  const r = spawnSyncSeguro(process.execPath, [diagnoseScript, dir, '--json'], { encoding: 'utf8', env });
  assert.equal(r.error, undefined, `diagnose no inició: ${r.error}`);
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.split(/\r?\n/).filter(Boolean).map((linea) => JSON.parse(linea));
}

const avisos = (lineas) => lineas.filter((o) => o.tipo === 'aviso').map((o) => o.texto);
const capacidad = (lineas, id) => lineas.find((o) => o.tipo === 'capacidad' && o.capacidad === id);

test('A7: Acceptance: se lee como Aceptación declarada', (t) => {
  const home = temporal(t, 'avisos-home-');
  const casos = [
    '- Acceptance: `node tests/run.mjs`\n',
    '- Aceptación: `node tests/run.mjs`\n',
    '**Acceptance**: `node tests/run.mjs`\n',
  ];
  for (const agents of casos) {
    const lineas = diagnosticar(proyecto(t, agents), { home });
    const cap = capacidad(lineas, 'Aceptación');
    assert.equal(cap.estado, 'declarada', `sin reconocer: ${JSON.stringify(agents)}`);
    assert.equal(cap.comando, 'node tests/run.mjs');
  }
});

test('A7: sin ninguna de las dos etiquetas, Aceptación figura como falta', (t) => {
  const home = temporal(t, 'avisos-home-');
  const lineas = diagnosticar(proyecto(t, '- Comprobación rápida: `./verify`\n'), { home });
  assert.equal(capacidad(lineas, 'Aceptación').estado, 'falta');
});

test('A8: bwrap y socat presentes en PATH repartido en varias carpetas no generan aviso', { skip: !linux && 'solo Linux' }, (t) => {
  const home = temporal(t, 'avisos-home-');
  mkdirSync(path.join(home, '.claude'));
  const a = temporal(t, 'avisos-bin-a-');
  const b = temporal(t, 'avisos-bin-b-');
  ejecutable(a, 'bwrap');
  ejecutable(b, 'socat');
  const lineas = diagnosticar(proyecto(t, '- Aceptación: `node tests/run.mjs`\n'), { home, PATH: [a, b].join(path.delimiter) });
  assert.equal(avisos(lineas).some((x) => x.includes('faltan dependencias del sandbox')), false, avisos(lineas).join('\n'));
});

test('A8: sin bwrap ni socat en PATH se avisa de ambos', { skip: !linux && 'solo Linux' }, (t) => {
  const home = temporal(t, 'avisos-home-');
  mkdirSync(path.join(home, '.claude'));
  const vacio = temporal(t, 'avisos-bin-vacio-');
  const lineas = diagnosticar(proyecto(t, ''), { home, PATH: vacio });
  assert.ok(avisos(lineas).some((x) => x.includes('faltan dependencias del sandbox (bwrap, socat)')), avisos(lineas).join('\n'));
});

test('A8: PATH vacío no falla y avisa de ambas dependencias', { skip: !linux && 'solo Linux' }, (t) => {
  const home = temporal(t, 'avisos-home-');
  mkdirSync(path.join(home, '.claude'));
  const lineas = diagnosticar(proyecto(t, ''), { home, PATH: '' });
  assert.ok(avisos(lineas).some((x) => x.includes('faltan dependencias del sandbox (bwrap, socat)')));
});

test('A9: sin carpetas de Claude, Codex ni Pi no sale ningún aviso de herramienta', (t) => {
  const home = temporal(t, 'avisos-home-vacio-');
  const vacio = temporal(t, 'avisos-bin-vacio-');
  const lineas = diagnosticar(proyecto(t, ''), { home, PATH: vacio });
  const de = avisos(lineas).filter((x) => /^(Claude:|Codex:|Pi |falta el hook|allow amplio|hay allow amplias|no se pudo revisar configuración de Claude)/.test(x));
  assert.deepEqual(de, []);
});

test('A9: solo la carpeta de Codex produce avisos de Codex', (t) => {
  const home = temporal(t, 'avisos-home-codex-');
  const vacio = temporal(t, 'avisos-bin-vacio-');
  mkdirSync(path.join(home, '.codex'));
  const lineas = diagnosticar(proyecto(t, ''), { home, PATH: vacio });
  const texto = avisos(lineas);
  assert.ok(texto.some((x) => x.startsWith('Codex:')), texto.join('\n'));
  assert.equal(texto.some((x) => x.startsWith('Pi ')), false);
  assert.equal(texto.some((x) => x.startsWith('Claude:')), false);
});

test('A9: solo la carpeta de Pi produce avisos de Pi, con su variable propia', (t) => {
  const home = temporal(t, 'avisos-home-pi-');
  const vacio = temporal(t, 'avisos-bin-vacio-');
  const pi = temporal(t, 'avisos-pi-');
  const lineas = diagnosticar(proyecto(t, ''), { home, PATH: vacio, pi });
  const texto = avisos(lineas);
  assert.ok(texto.some((x) => x.startsWith('Pi ')), texto.join('\n'));
  assert.equal(texto.some((x) => x.startsWith('Codex:')), false);
  assert.equal(texto.some((x) => x.startsWith('Claude:')), false);
});

test('A9: con carpeta de Claude salen sus avisos', (t) => {
  const home = temporal(t, 'avisos-home-claude-');
  mkdirSync(path.join(home, '.claude'));
  const vacio = temporal(t, 'avisos-bin-vacio-');
  const lineas = diagnosticar(proyecto(t, ''), { home, PATH: vacio });
  assert.ok(avisos(lineas).some((x) => x.startsWith('Claude:')), avisos(lineas).join('\n'));
});
