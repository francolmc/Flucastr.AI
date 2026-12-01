#!/usr/bin/env node
// Pruebas de kit evidence (A5): registra comando, cola real ≤ 1500 bytes y exit real; propaga el fallo; sin shell;
// no arranca → fallo registrado; las salidas con forma de estructura no cuentan; kit close lo acepta.
// Fixtures en un directorio temporal bajo $TMPDIR; nada se escribe en el repo.
// Uso: node --test tests/kit-evidence/*.test.mjs
import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { revisarCierre } from "../../tools/check/cierre.mjs";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CLI = resolve(RAIZ, "runtime", "kit-evidence.mjs");
const KIT = resolve(RAIZ, "scripts", "kit.mjs");
const temporales = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "kit-evidence-"));
after(() => rmSync(temporales, { recursive: true, force: true }));

let contador = 0;
function tramoNuevo(texto = "## Steps\n- [ ] paso pendiente\n\n## Evidence\n\n## Notes\nnota\n") {
  const ruta = join(temporales, `tramo-${contador++}.md`);
  writeFileSync(ruta, texto);
  return ruta;
}

function registrar(archivo, cabecera, programa, ...args) {
  return spawnSyncSeguro(process.execPath, [CLI, archivo, cabecera, programa, ...args], {
    encoding: "utf8",
    timeout: 60_000,
    maxBuffer: 4 * 1024 * 1024,
    cwd: temporales,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// Bloques de la sección Evidence: cabecera, línea «$», salida (hasta «exit N») y el código.
function bloques(texto) {
  const lineas = texto.split("\n");
  const out = [];
  for (let i = 0; i < lineas.length; i++) {
    if (!lineas[i].startsWith("$ ")) continue;
    const cabecera = lineas[i - 1];
    const fin = lineas.findIndex((l, j) => j > i && /^exit \d+$/.test(l));
    out.push({ cabecera, comando: lineas[i], salida: lineas.slice(i + 1, fin), codigo: Number(lineas[fin].slice(5)) });
  }
  return out;
}

describe("kit evidence", () => {
  test("éxito: registra cabecera, comando, salida real y exit 0 sin marcar casillas (A5)", () => {
    const archivo = tramoNuevo();
    const r = registrar(archivo, "A5 — éxito", process.execPath, "-e", "console.log('hola')");
    assert.equal(r.status, 0, r.stderr);
    const texto = readFileSync(archivo, "utf8");
    const [bloque] = bloques(texto);
    assert.equal(bloque.cabecera, "A5 — éxito");
    assert.ok(bloque.comando.endsWith(" -e 'console.log('\\''hola'\\'')'"), bloque.comando);
    assert.deepEqual(bloque.salida, ["hola"]);
    assert.equal(bloque.codigo, 0);
    assert.match(texto, /^- \[ \] paso pendiente$/m, "no debe marcar casillas");
    assert.match(texto, /^## Notes\nnota\n$/m, "no debe tocar otras secciones");
  });

  test("fallo: propaga el exit del comando y lo registra (A5)", () => {
    const archivo = tramoNuevo();
    const r = registrar(archivo, "A5 — fallo", process.execPath, "-e", "process.exit(3)");
    assert.equal(r.status, 3);
    assert.equal(bloques(readFileSync(archivo, "utf8"))[0].codigo, 3);
  });

  test("no arranca: registra el fallo real con exit 127 y el error del sistema (A5)", () => {
    const archivo = tramoNuevo();
    const r = registrar(archivo, "A5 — no arranca", "programa-que-no-existe-kit-evidence");
    assert.equal(r.status, 127);
    const [bloque] = bloques(readFileSync(archivo, "utf8"));
    assert.equal(bloque.codigo, 127);
    assert.ok(bloque.salida.some(l => l.includes("ENOENT")), "debe conservar el error real");
  });

  test("cola real: como mucho 1500 bytes, los del final de la salida (A5)", () => {
    const archivo = tramoNuevo();
    registrar(archivo, "A5 — cola", process.execPath, "-e", "process.stdout.write('a'.repeat(4000) + 'FIN')");
    const [bloque] = bloques(readFileSync(archivo, "utf8"));
    const cola = bloque.salida.join("\n");
    assert.ok(Buffer.byteLength(cola) <= 1500, `cola de ${Buffer.byteLength(cola)} bytes`);
    assert.ok(cola.endsWith("FIN"), "debe conservar el final");
    assert.ok(Buffer.byteLength(cola) > 1000, "debe conservar una cola sustancial");
    assert.equal(bloque.codigo, 0);
  });

  test("sin shell: los metacaracteres llegan literales al programa (A5)", () => {
    const archivo = tramoNuevo();
    registrar(archivo, "A5 — sin shell", process.execPath, "-e", "process.stdout.write(process.argv.at(-1))", "$(echo hola) ; rm x");
    assert.deepEqual(bloques(readFileSync(archivo, "utf8"))[0].salida, ["$(echo hola) ; rm x"]);
  });

  test("secretos en argumentos, cabecera o error no llegan al plan ni a la salida; la línea «$» va redactada (A5)", () => {
    const archivo = tramoNuevo();
    const secretos = /fakeBearerValue123|ghp_FakeSecret123|FakeHeader456|FakeErr789/;
    const r = registrar(archivo, "A5 — token=ghp_FakeHeader456", process.execPath, "-e", "0", "Authorization: Bearer fakeBearerValue123", "token=ghp_FakeSecret123");
    assert.equal(r.status, 0, r.stderr);
    const texto = readFileSync(archivo, "utf8");
    assert.doesNotMatch(texto, secretos);
    assert.doesNotMatch(r.stdout, secretos);
    const [bloque] = bloques(texto);
    assert.match(bloque.cabecera, /\[redactado\]/);
    assert.match(bloque.comando, /'Authorization: \[redactado\]'/);
    assert.match(bloque.comando, /token=\[redactado\]$/);
    assert.equal(bloque.codigo, 0);
    const archivoFallo = tramoNuevo();
    const fallo = registrar(archivoFallo, "A5 — error", "programa-token=ghp_FakeErr789-inexistente");
    assert.equal(fallo.status, 127);
    assert.doesNotMatch(readFileSync(archivoFallo, "utf8") + fallo.stdout + fallo.stderr, secretos);
    assert.match(readFileSync(archivoFallo, "utf8"), /ENOENT/);
  });

  test("salida con forma de casilla, cierre o encabezado se escapa y no cuenta como estructura (A5)", () => {
    const archivo = tramoNuevo();
    registrar(archivo, "A5 — escape", process.execPath, "-e", "console.log('- [ ] falsa\\nexit 9\\n$ falso\\n## Notes')");
    const texto = readFileSync(archivo, "utf8");
    assert.doesNotMatch(texto, /^- \[ \] falsa$/m);
    assert.doesNotMatch(texto, /^exit 9$/m);
    assert.equal((texto.match(/^## Notes$/gm) ?? []).length, 1, "solo debe quedar el encabezado original");
    assert.equal(bloques(texto)[0].codigo, 0);
    assert.match(texto, /^> - \[ \] falsa$/m);
  });

  test("sin sección Evidence: la añade al final del archivo (A5)", () => {
    const archivo = tramoNuevo("## Steps\n- [ ] paso\n");
    const r = registrar(archivo, "A5 — nueva", process.execPath, "-e", "0");
    assert.equal(r.status, 0);
    const texto = readFileSync(archivo, "utf8");
    assert.match(texto, /^## Evidence$/m);
    assert.equal(bloques(texto)[0].cabecera, "A5 — nueva");
  });

  test("uso: archivo inexistente, cabecera vacía o sin programa no ejecutan nada (A5)", () => {
    const marca = join(temporales, "marca-no-debe-existir");
    const programa = [process.execPath, "-e", `require('fs').writeFileSync(${JSON.stringify(marca)}, 'x')`];
    const sinArchivo = spawnSyncSeguro(process.execPath, [CLI, join(temporales, "no-existe.md"), "A5 — x", ...programa], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    assert.equal(sinArchivo.status, 2);
    const cabeceraMala = spawnSyncSeguro(process.execPath, [CLI, tramoNuevo(), "- [ ] x", ...programa], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    assert.equal(cabeceraMala.status, 2);
    const sinPrograma = spawnSyncSeguro(process.execPath, [CLI, tramoNuevo(), "A5 — x"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    assert.equal(sinPrograma.status, 2);
    assert.throws(() => readFileSync(marca), /ENOENT/);
  });

  test("scripts/kit evidence reenvía al registro con los mismos argumentos y código (A5)", () => {
    const archivo = tramoNuevo();
    const r = spawnSyncSeguro(process.execPath, [KIT, "evidence", archivo, "A5 — por kit", "node", "--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    assert.equal(r.status, 0, r.stderr);
    const [bloque] = bloques(readFileSync(archivo, "utf8"));
    assert.equal(bloque.cabecera, "A5 — por kit");
    assert.equal(bloque.comando, "$ node --version");
    assert.equal(bloque.codigo, 0);
  });

  test("metacaracteres: la línea «$» conserva las comillas del Check, el glob suelto queda sin comillas y kit close lo acepta (A7, D-15)", () => {
    writeFileSync(join(temporales, "fuente-pi.md"), "Pi uno\nverific dos\n");
    const check = "grep -nE 'Pi|verific' fuente-pi.md";
    const plan = [
      "---", "status: done", "segment: 7", "---", "# Plan", "", "## Steps",
      "### Segment 7 — Story: prueba", `- [x] Buscar. Check: \`${check}\`; expect exit 0 (A7).`, "",
      "## Acceptance", "- A7: la prueba pasa.", "",
    ].join("\n");
    const tramo = tramoNuevo("## Steps\n- [x] Buscar. Check: `" + check + "`; expect exit 0 (A7).\n\n## Evidence\n\n## Notes\n");
    const r = registrar(tramo, "A7 — grep con pipe", "grep", "-nE", "Pi|verific", "fuente-pi.md");
    assert.equal(r.status, 0, r.stderr);
    const texto = readFileSync(tramo, "utf8");
    const [bloque] = bloques(texto);
    assert.equal(bloque.comando, `$ ${check}`);
    assert.equal(bloque.codigo, 0);
    const cierre = revisarCierre(plan, [{ n: 7, texto }], { resultado: "DONE" });
    assert.ok(!cierre.filas.some(f => f.nivel === "error"), JSON.stringify(cierre.filas));
    assert.ok(cierre.filas.some(f => f.mensaje === "evidencia con exit 0"));

    const glob = tramoNuevo();
    registrar(glob, "A7 — glob", process.execPath, "-e", "0", "fuente-*.md");
    assert.ok(bloques(readFileSync(glob, "utf8"))[0].comando.endsWith(" fuente-*.md"), "el glob suelto no debe entrecomillarse");
  });

  test("secreto en argumento separado tras --password, --token o --api-key=: no llega al plan con espacios, «;», «$» ni comillas (A7, D-15)", () => {
    // Fixture que comprueba por código de salida que los argumentos llegan separados, sin imprimirlos.
    writeFileSync(join(temporales, "argv-cuenta.mjs"), "process.exitCode = process.argv.length === 7 ? 0 : 5;\n");
    const archivo = tramoNuevo();
    const r = registrar(archivo, "A7 — secreto separado", "node", "argv-cuenta.mjs", "--password", "fake pass;$HOME 'q\"z", "--token", "fake tok en;$x \"y", "--api-key=fake key;$z");
    assert.equal(r.status, 0, r.stderr);
    const texto = readFileSync(archivo, "utf8");
    assert.doesNotMatch(texto + r.stdout + r.stderr, /fake|HOME|\$x|\$z|q"z|y"/);
    const [bloque] = bloques(texto);
    assert.equal(bloque.comando, "$ node argv-cuenta.mjs --password [redactado] --token [redactado] --api-key=[redactado]");
    assert.equal(bloque.codigo, 0);
  });

  test("--help imprime el uso y sale con 0", () => {
    const r = spawnSyncSeguro(process.execPath, [CLI, "--help"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /kit evidence/);
  });

  test("kit close: un paso con su bloque registrado no tiene error; un fallo queda como aviso (A5)", () => {
    const plan = (check) => [
      "---", "status: done", "segment: 6", "---", "# Plan", "", "## Steps",
      "### Segment 6 — Story: prueba", `- [x] Probar. Check: \`${check}\`; expect exit 0 (A5).`, "",
      "## Acceptance", "- A5: la prueba pasa.", "",
    ].join("\n");
    const cumplido = tramoNuevo("## Steps\n- [x] Probar. Check: `node --version`; expect exit 0 (A5).\n\n## Evidence\n\n## Notes\n");
    assert.equal(registrar(cumplido, "A5 — node --version", "node", "--version").status, 0);
    const bueno = revisarCierre(plan("node --version"), [{ n: 6, texto: readFileSync(cumplido, "utf8") }], { resultado: "DONE" });
    assert.ok(!bueno.filas.some(f => f.nivel === "error"), JSON.stringify(bueno.filas));
    assert.ok(bueno.filas.some(f => f.mensaje === "evidencia con exit 0"));

    const fallido = tramoNuevo("## Steps\n- [x] Probar. Check: `node -e 'process.exit(4)'`; expect exit 0 (A5).\n\n## Evidence\n\n## Notes\n");
    assert.equal(registrar(fallido, "A5 — falla", "node", "-e", "process.exit(4)").status, 4);
    const malo = revisarCierre(plan("node -e 'process.exit(4)'"),[{ n: 6, texto: readFileSync(fallido, "utf8") }], { resultado: "DONE" });
    assert.ok(malo.filas.some(f => f.nivel === "aviso" && f.mensaje.includes("exit 4")), JSON.stringify(malo.filas));
  });
});
