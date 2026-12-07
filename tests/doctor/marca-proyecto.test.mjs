// Marca de versión del proyecto (A10, D-15, D-16): la nueva es .flucastr/lock.json; la antigua .claude/flucastr.lock.json
// se lee sin hallazgo, se traslada al marcar y se quita al desinstalar. Fixtures reales de ayudas.mjs.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { RAIZ, caso, correr, doctor, entornoAislado, instalar, limpiar } from "./ayudas.mjs";

after(limpiar);

const NUEVA = (p) => path.join(p, ".flucastr", "lock.json");
const ANTIGUA = (p) => path.join(p, ".claude", "flucastr.lock.json");
const DESINSTALADOR = path.join(RAIZ, "uninstall.sh");

// Deja la marca solo en la ruta antigua, con el contenido que tenga la instalación.
function soloAntigua(p) {
  const datos = readFileSync(existsSync(NUEVA(p)) ? NUEVA(p) : ANTIGUA(p), "utf8");
  writeFileSync(ANTIGUA(p), datos);
  rmSync(path.join(p, ".flucastr"), { recursive: true, force: true });
}

test("A10: la instalación escribe la marca en .flucastr/lock.json y no en .claude/", () => {
  const c = caso();
  assert.ok(existsSync(NUEVA(c.proyecto)), "la marca nueva existe");
  assert.ok(!existsSync(ANTIGUA(c.proyecto)), "no queda la marca antigua");
});

test("A10: con solo la marca antigua el doctor sale 0 y no avisa SIN VERSIÓN", () => {
  const c = caso();
  soloAntigua(c.proyecto);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error + r.salida);
  assert.match(r.lineas[0], /^OK /);
  assert.doesNotMatch(r.salida, /instalación sin versión/);
});

test("A10: con las dos marcas manda la nueva; si la nueva es ilegible sale ROTO", () => {
  const c = caso();
  soloAntigua(c.proyecto);
  mkdirSync(path.join(c.proyecto, ".flucastr"), { recursive: true });
  writeFileSync(NUEVA(c.proyecto), "{ no es json");
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error + r.salida);
  assert.match(r.lineas[0], /^ROTO /);
  assert.match(r.salida, /\.flucastr\/lock\.json no es JSON válido/);
});

test("A10: reinstalar traslada la marca antigua a la nueva y quita la antigua", () => {
  const c = caso();
  soloAntigua(c.proyecto);
  instalar(c.home, c.proyecto);
  assert.ok(existsSync(NUEVA(c.proyecto)), "la marca nueva existe tras reinstalar");
  assert.ok(!existsSync(ANTIGUA(c.proyecto)), "la antigua se quita al marcar");
});

test("A10: un .flucastr que es archivo no impide instalar (avisa y sigue)", () => {
  const c = caso();
  rmSync(path.join(c.proyecto, ".flucastr"), { recursive: true, force: true });
  writeFileSync(path.join(c.proyecto, ".flucastr"), "archivo ajeno");
  const r = correr("bash", [path.join(RAIZ, "install.sh"), "--only", "claude", "--project", c.proyecto], entornoAislado(c.home), RAIZ);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(path.join(c.proyecto, ".flucastr"), "utf8"), "archivo ajeno");
});

test("A10: desinstalar quita ambas marcas y .flucastr/ si queda vacía", () => {
  const c = caso();
  writeFileSync(ANTIGUA(c.proyecto), readFileSync(NUEVA(c.proyecto), "utf8"));
  const r = correr("bash", [DESINSTALADOR, "--project", c.proyecto], entornoAislado(c.home), RAIZ);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(NUEVA(c.proyecto)), "no queda la marca nueva");
  assert.ok(!existsSync(ANTIGUA(c.proyecto)), "no queda la marca antigua");
  assert.ok(!existsSync(path.join(c.proyecto, ".flucastr")), "la carpeta .flucastr vacía se quita");
});

test("A10: desinstalar no borra .flucastr/ con otros archivos, y --dry-run no borra nada", () => {
  const c = caso();
  writeFileSync(path.join(c.proyecto, ".flucastr", "otro.txt"), "ajeno");
  const simulado = correr("bash", [DESINSTALADOR, "--dry-run", "--project", c.proyecto], entornoAislado(c.home), RAIZ);
  assert.equal(simulado.status, 0, simulado.stderr);
  assert.ok(existsSync(NUEVA(c.proyecto)), "--dry-run no borra la marca");
  const r = correr("bash", [DESINSTALADOR, "--project", c.proyecto], entornoAislado(c.home), RAIZ);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(NUEVA(c.proyecto)), "la marca nueva se quita");
  assert.equal(readFileSync(path.join(c.proyecto, ".flucastr", "otro.txt"), "utf8"), "ajeno", "el archivo ajeno sigue");
});
