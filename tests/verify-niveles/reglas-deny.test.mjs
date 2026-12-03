// A1 (P19, D-01): las listas REGLAS_DENY y REGLAS_DENY_NUEVAS de tools/verify/project-permissions.sh existen aunque
// el paso 6 salga «reutilizado» (caché). Antes estaban dentro de `if paso 6`, y el paso 7 (migration.sh) no las veía.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const archivo = path.join(raiz, 'tools', 'verify', 'project-permissions.sh');

test('A1: con el paso 6 reutilizado, las reglas deny quedan definidas con 28 y 21 elementos', () => {
  // paso devuelve 1 (reutilizado) y fallo sale con error, como en ./verify con caché.
  const guion = 'paso() { return 1; }; fallo() { echo "FALLO: $*" >&2; exit 1; }; source "$1"; echo "${#REGLAS_DENY[@]} ${#REGLAS_DENY_NUEVAS[@]}"';
  const r = spawnSync('bash', ['-c', guion, 'verificacion', archivo], {
    cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '28 21');
});
