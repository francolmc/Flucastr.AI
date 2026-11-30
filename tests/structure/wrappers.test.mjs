import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { WRAPPERS } from "./wrappers.mjs";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));

function sinComentarios(texto) {
  let salida = "";
  let estado = "codigo";
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    const siguiente = texto[i + 1];
    if (estado === "linea") {
      if (c === "\n") { salida += c; estado = "codigo"; }
      else salida += " ";
    } else if (estado === "bloque") {
      if (c === "*" && siguiente === "/") { salida += "  "; i++; estado = "codigo"; }
      else salida += c === "\n" ? "\n" : " ";
    } else if (estado === "cadena" || estado === "simple" || estado === "plantilla") {
      salida += c;
      if (c === "\\") { salida += siguiente ?? ""; i++; }
      else if ((estado === "cadena" && c === '"') || (estado === "simple" && c === "'") || (estado === "plantilla" && c === "`")) estado = "codigo";
    } else if (c === "/" && siguiente === "/") {
      salida += "  "; i++; estado = "linea";
    } else if (c === "/" && siguiente === "*") {
      salida += "  "; i++; estado = "bloque";
    } else {
      salida += c;
      if (c === '"') estado = "cadena";
      else if (c === "'") estado = "simple";
      else if (c === "`") estado = "plantilla";
    }
  }
  return salida;
}

// Huella independiente del inventario revisado de 38 pares, sin depender del módulo cargado.
const HUELLA_INVENTARIO = "9f5ee3b2c0d3170cfcd72ed5e742dc653d217850009b1a319985f0dd1e52f8e2";

function comprobarInventario(inventario) {
  const canonico = JSON.stringify(inventario.map(par => JSON.stringify(par)).sort());
  const huella = createHash("sha256").update(canonico).digest("hex");
  assert.equal(huella, HUELLA_INVENTARIO, "inventario incompleto o modificado: revisar los pares de compatibilidad");
}

function comprobarPar(raiz, [envoltorio, destino]) {
  const wrapperPath = path.join(raiz, envoltorio);
  const destinoPath = path.join(raiz, destino);
  assert.ok(statSync(destinoPath, { throwIfNoEntry: false })?.isFile(), `destino ausente: ${destino}`);
  const texto = sinComentarios(readFileSync(wrapperPath, "utf8"));
  const destinoRelativo = path.relative(path.dirname(wrapperPath), destinoPath).split(path.sep).join("/");
  const escapado = destinoRelativo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const delega = new RegExp(`^\\s*(?:import\\s+[^;\\n]*?\\s+from\\s+|import\\s+|export\\s+(?:\\*|\\{[^}]*\\})\\s+from\\s+)['\"]${escapado}['\"]`, "m");
  assert.match(texto, delega, `${envoltorio} no delega estáticamente a ${destino}`);
}

function fixture(par, contenidoWrapper) {
  const raiz = mkdtempSync(path.join(os.tmpdir(), "kit-wrappers-"));
  const [envoltorio, destino] = par;
  mkdirSync(path.dirname(path.join(raiz, envoltorio)), { recursive: true });
  mkdirSync(path.dirname(path.join(raiz, destino)), { recursive: true });
  writeFileSync(path.join(raiz, envoltorio), contenidoWrapper);
  writeFileSync(path.join(raiz, destino), "export {};\n");
  return raiz;
}

test("cada par registrado existe y el wrapper importa o reexporta estáticamente su destino", () => {
  assert.ok(WRAPPERS.length > 0);
  comprobarInventario(WRAPPERS);
  for (const par of WRAPPERS) comprobarPar(RAIZ, par);
});

test("eliminar un par real del archivo de inventario falla en una copia aislada", async () => {
  const raiz = mkdtempSync(path.join(os.tmpdir(), "kit-inventario-"));
  try {
    const original = readFileSync(new URL("./wrappers.mjs", import.meta.url), "utf8");
    const linea = '  ["scripts/after-compact.mjs", "memory/after-compact.mjs"],\n';
    assert.ok(original.includes(linea), "el par elegido debe existir en el inventario real");
    const copia = path.join(raiz, "wrappers.mjs");
    writeFileSync(copia, original.replace(linea, ""));
    const { WRAPPERS: mutado } = await import(pathToFileURL(copia).href);
    assert.equal(mutado.length, WRAPPERS.length - 1);
    assert.throws(() => comprobarInventario(mutado), /inventario incompleto/);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test("destino borrado e importación al destino incorrecto fallan", () => {
  const par = ["scripts/legacy.mjs", "tools/real.mjs"];
  const raiz = fixture(par, 'export * from "../tools/otro.mjs";\n');
  try {
    assert.throws(() => comprobarPar(raiz, par), /no delega estáticamente/);
    rmSync(path.join(raiz, par[1]));
    assert.throws(() => comprobarPar(raiz, par), /destino ausente/);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test("los imports mencionados solo en comentarios no cuentan como delegación", () => {
  const par = ["scripts/legacy.mjs", "tools/real.mjs"];
  const raiz = fixture(par, '// import "../tools/real.mjs";\n/*\nexport * from "../tools/real.mjs";\n*/\n');
  try {
    assert.throws(() => comprobarPar(raiz, par), /no delega estáticamente/);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});
