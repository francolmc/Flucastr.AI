import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analizarJs } from './estatico.test.mjs';

const fixture = (base64) => Buffer.from(base64, 'base64').toString();

test('una plantilla join(tmpdir()) pasada directamente a mkdtemp no es el directorio creado', () => {
  const resultado = analizarJs('tests/x.test.mjs', fixture('Y29uc3QgcGxhbnRpbGxhID0gam9pbih0bXBkaXIoKSwgJ3BydWViYS0nKTsKY29uc3QgdGVtcG9yYWwgPSBta2R0ZW1wU3luYyhwbGFudGlsbGEpOwphZnRlcigoKSA9PiBybVN5bmModGVtcG9yYWwsIHsgcmVjdXJzaXZlOiB0cnVlLCBmb3JjZTogdHJ1ZSB9KSk7'));
  assert.deepEqual(resultado.hallazgos, []);
  assert.deepEqual(resultado.creaciones, [{ ruta: 'tests/x.test.mjs', linea: 2, variable: 'temporal' }]);
});

test('el resultado de mkdtemp sigue requiriendo limpieza', () => {
  const resultado = analizarJs('tests/x.test.mjs', fixture('Y29uc3QgcGxhbnRpbGxhID0gam9pbih0bXBkaXIoKSwgJ3BydWViYS0nKTsKY29uc3QgdGVtcG9yYWwgPSBta2R0ZW1wU3luYyhwbGFudGlsbGEpOwphZnRlcigoKSA9PiB7fSk7'));
  assert.ok(resultado.hallazgos.some((h) => h.variable === 'temporal' && h.motivo === 'sin rm(Sync)(temporal)'), JSON.stringify(resultado.hallazgos));
});

test('una plantilla con usos adicionales sigue detectándose como posible directorio temporal', () => {
  const resultado = analizarJs('tests/x.test.mjs', fixture('Y29uc3QgcGxhbnRpbGxhID0gam9pbih0bXBkaXIoKSwgJ3BydWViYS0nKTsKbWtkaXJTeW5jKHBsYW50aWxsYSk7CmNvbnN0IHRlbXBvcmFsID0gbWtkdGVtcFN5bmMocGxhbnRpbGxhKTsKYWZ0ZXIoKCkgPT4gcm1TeW5jKHRlbXBvcmFsLCB7IHJlY3Vyc2l2ZTogdHJ1ZSwgZm9yY2U6IHRydWUgfSkpOw=='));
  assert.ok(resultado.hallazgos.some((h) => h.variable === 'plantilla' && h.motivo === 'sin rm(Sync)(plantilla)'), JSON.stringify(resultado.hallazgos));
});
