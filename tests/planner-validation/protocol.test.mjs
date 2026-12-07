import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const protocolPath = new URL('../../docs/evaluaciones/planner.md', import.meta.url);

test('planner evaluation protocol defines reproducible cross-platform cases and measures', async () => {
  const protocol = await readFile(protocolPath, 'utf8');
  for (const platform of ['Pi', 'Claude Code', 'Codex']) {
    assert.ok(protocol.includes(platform), `missing platform: ${platform}`);
  }
  for (const section of [
    'Decisiones y gates',
    'Edición y Git',
    'Skills',
    'Reanudación',
    'Errores',
    'Entradas',
    'Pasos',
    'Oráculos',
    'Negativo',
    'Versión',
    'Modelo',
    'Esfuerzo',
    'Denominadores',
    'Pruebas estáticas',
    'Corridas reales',
    'Tarifas',
    'Piso prestado',
    'Privacidad',
    'Presupuesto',
  ]) {
    assert.ok(protocol.toLowerCase().includes(section.toLowerCase()), `missing protocol content: ${section}`);
  }
});

test('how-it-works indexes the planner evaluation protocol', async () => {
  const guide = await readFile(new URL('../../docs/como-funciona.md', import.meta.url), 'utf8');
  assert.match(guide, /docs\/evaluaciones\/planner\.md/);
});
