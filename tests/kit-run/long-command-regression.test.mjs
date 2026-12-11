import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluarPegado, configuracion } from '../../tools/run/pegado.mjs';

const config = { ...configuracion({ KIT_RUN_PEGADO_SIN_AVANCE_MS: '10000', KIT_RUN_PEGADO_SONDEOS: '2', KIT_RUN_PEGADO_INTERVALO_MS: '1000' }), arranqueMs: 1, minRepMs: 10000 };
const t = (ms) => new Date(ms).toISOString();
const start = (ms, tipo, extra = {}) => ({ t: t(ms), tipo, ...extra });

 test('un comando largo terminado reinicia el plazo, pero no transforma los sondeos en avance', () => {
  const events = [
    start(0, 'comando_iniciado', { id: 'verify', cmd: './verify' }),
    start(5000, 'comando_terminado', { id: 'verify', exit: 0 }),
    start(6000, 'comando_iniciado', { id: 'poll-1', cmd: 'sleep 1' }),
    start(7000, 'comando_terminado', { id: 'poll-1', exit: 0 }),
    start(8000, 'comando_iniciado', { id: 'poll-2', cmd: 'tail build.log' }),
  ];
  const evaluate = (now) => evaluarPegado(events, { ahora: now, inicioMs: 0, config });
  assert.equal(evaluate(14999).estado, 'ok');
  const expired = evaluate(15000);
  assert.equal(expired.estado, 'pegado');
  assert.equal(expired.patron, 'sondeos');
});

test('un comando largo que excede el tope no exime ni reinicia el plazo', () => {
  const events = [
    start(0, 'comando_iniciado', { id: 'verify', cmd: './verify' }),
    start(30001, 'comando_terminado', { id: 'verify', exit: 0 }),
  ];
  const result = evaluarPegado(events, { ahora: 31000, inicioMs: 0, config, topeLargoMs: 30000 });
  assert.equal(result.estado, 'pegado');
  assert.equal(result.patron, 'sin_avance');
});
