// A2 (P19): un cambio en guardrails/ selecciona los pasos de permisos (6, 6b, 25) y no 3f ni 3h.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { conClon } from './clon.mjs';

test('A2: cambio en guardrails/ selecciona 6, 6b y 25, y no 3f ni 3h', () => conClon((dir) => {
  appendFileSync(path.join(dir, 'guardrails', 'deny-codex.mjs'), '\n// cambio de prueba (P19 A2)\n');
  const corre = (id) => spawnSync('node', ['tools/verify/pasos.mjs', 'decidir', id, '--cambios'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).status === 0;
  for (const id of ['6', '6b', '25']) assert.ok(corre(id), `el paso ${id} debía correr`);
  for (const id of ['3f', '3h']) assert.equal(corre(id), false, `el paso ${id} no debía correr`);
}));
