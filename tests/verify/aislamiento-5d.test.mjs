import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const simulationPath = path.join(root, 'tools/verify/install-simulation.sh');
const isolationLine = '    git -C "$T/mi proyecto" init -q -b main || fallo \'5d: no se pudo aislar el repositorio del proyecto\'\n';

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env, cwd: root });
  if (result.error) throw result.error;
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

function fiveDBlock(source) {
  const start = source.indexOf('# Desinstalar pares sobre una instalación real reproducida en cada entorno temporal.');
  assert.notEqual(start, -1, 'debe existir el bloque real 5d');
  const end = source.indexOf('\n)', start);
  assert.notEqual(end, -1, 'debe encontrarse el cierre del bloque 5d');
  return source.slice(start, end + 2);
}

function runFiveD(block, temporary, name) {
  const harnessPath = path.join(temporary, `${name}.sh`);
  const harness = [
    'set -euo pipefail',
    'fallo() { echo "FALLO: $*" >&2; exit 1; }',
    block,
  ].join('\n');
  writeFileSync(harnessPath, harness);
  const env = { ...process.env, TMPDIR: temporary };
  return run('bash', [harnessPath], env);
}

test('5d real falla sin aislamiento y pasa aislando sus preparaciones del Git padre', () => {
  const temporary = mkdtempSync(path.join(os.tmpdir(), 'flucastr-aislamiento-5d-'));
  try {
    const parent = path.join(temporary, 'repo-padre');
    mkdirSync(parent);
    assert.equal(run('git', ['init', '-q', '-b', 'main', parent]).status, 0);
    const exclude = path.join(parent, '.git', 'info', 'exclude');
    writeFileSync(exclude, '');
    const excludeBefore = readFileSync(exclude, 'utf8');
    const original = readFileSync(simulationPath, 'utf8');
    const block = fiveDBlock(original);

    assert.equal(block.split(isolationLine).length - 1, 1,
      'el bloque real debe inicializar Git en cada preparación');
    const withoutIsolation = block.replace(isolationLine, '');
    assert.notEqual(withoutIsolation, block, 'la copia de regresión debe retirar solo el aislamiento 5d');

    const broken = runFiveD(withoutIsolation, parent, '5d-sin-aislamiento');
    assert.notEqual(broken.status, 0, `el bloque 5d sin aislamiento debía reproducir el defecto: ${broken.output}`);
    assert.match(broken.output, /5d: equivalencia|5d: preparación falló/);

    writeFileSync(exclude, excludeBefore);
    const fixed = runFiveD(block, parent, '5d-con-aislamiento');
    assert.equal(fixed.status, 0, fixed.output);
    assert.match(fixed.output, /ok 5d: equivalencia de desinstalación, errores y mutación aislada/);
    assert.equal(readFileSync(exclude, 'utf8'), excludeBefore, 'el 5d real no debe alterar el exclude del repo padre');
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});
