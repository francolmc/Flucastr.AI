import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { leerRegistro } from "../../observability/runs-report/informe.mjs";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const cli = fileURLToPath(new URL("../../observability/registrar-ruta.mjs", import.meta.url));

test("A21: registra rutas cortas compatibles y valida todos los campos antes de escribir", () => {
  const dir = mkdtempSync(join(tmpdir(), "registrar-ruta-"));
  const archivo = join(dir, "runs.jsonl");
  const ejecutar = (args) => spawnSyncSeguro(process.execPath, [cli, "--archivo", archivo, ...args], { encoding: "utf8" });
  try {
    const valido = ejecutar(["--tipo", "tarea breve", "--resultado", "exito", "--duracion-ms", "123"]);
    assert.equal(valido.status, 0, valido.stderr);
    const texto = readFileSync(archivo, "utf8");
    const parsed = leerRegistro(texto);
    assert.deepEqual(parsed.errores, []);
    assert.equal(parsed.validos.length, 1);
    assert.equal(parsed.validos[0].ruta, "corta");
    assert.equal(parsed.validos[0].tipo, "tarea breve");
    assert.equal(parsed.validos[0].resultado, "exito");
    assert.equal(parsed.validos[0].duracion_ms, 123);
    assert.equal(parsed.validos[0].builder_ms, null);
    assert.equal(parsed.validos[0].verify_ms, null);
    assert.equal(parsed.validos[0].revisor_ms, null);
    assert.equal(parsed.validos[0].motivo_relanzamiento, null);
    for (const args of [
      ["--tipo", "tarea", "--resultado", "otro", "--duracion-ms", "1"],
      ["--tipo", "tarea", "--resultado", "fallo", "--duracion-ms", "1.2"],
      ["--tipo", " ", "--resultado", "fallo", "--duracion-ms", "1"],
    ]) {
      const invalido = ejecutar(args);
      assert.equal(invalido.status, 2);
      assert.match(invalido.stderr, /registrar-ruta:/, `${args.join(" ")} status=${invalido.status} error=${invalido.error} stderr=${invalido.stderr} stdout=${invalido.stdout}`);
      assert.equal(readFileSync(archivo, "utf8"), texto, "una entrada inválida no escribe");
    }
    const sinArchivo = spawnSyncSeguro(process.execPath, [cli, "--tipo", "tarea", "--resultado", "fallo", "--duracion-ms", "1"], { encoding: "utf8" });
    assert.equal(sinArchivo.status, 2);
    assert.equal(existsSync(join(dir, "otro.jsonl")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
