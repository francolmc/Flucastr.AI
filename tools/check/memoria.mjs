// Memoria por proyecto: docs/memoria.md guarda entradas «- [tipo] texto (<cambio>, AAAA-MM-DD)» y cada cambio
// cerrado deja en su notes.md la marca «Memoria: anotada» o «Memoria: ninguna».
// Lógica sin CLI (la CLI está en runtime/kit-memoria.mjs). Escribe solo docs/memoria.md y changes/<n>/notes.md,
// y solo después de validar; los rechazos no escriben nada.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { redactar } from "../../memory/progress/eventos.mjs";

export const TIPOS = ["decision", "aprendizaje"];
export const MAXIMO_ENTRADAS = 30;
export const MAXIMO_POR_CAMBIO = 3;
export const LIMITE_TEXTO = 200;
export const RUTA_MEMORIA = "docs/memoria.md";

const TITULO = "# Memoria del proyecto";
const REGLA = "Regla: máximo 30 entradas y 3 por cambio; para podar, borra líneas; nada de secretos ni credenciales.";
const FORMATO = "- [decision|aprendizaje] texto (<cambio>, AAAA-MM-DD)";
const RE_ENTRADA = /^- \[(decision|aprendizaje)\] (.+) \(([^,()]+), (\d{4}-\d{2}-\d{2})\)$/;
const RE_MARCA = /^Memoria: (anotada|ninguna)[ \t]*$/m;

function hoy() {
  return new Date().toISOString().slice(0, 10);
}

// Resuelve <cambio> (changes/<n> o changes/done/<n>, con plan.md). La raíz del proyecto sale de esa ruta, no del cwd.
export function resolverCambio(argumento, cwd = process.cwd()) {
  const dir = resolve(cwd, argumento);
  const padre = dirname(dir);
  let raiz = null;
  if (basename(padre) === "changes") raiz = dirname(padre);
  else if (basename(padre) === "done" && basename(dirname(padre)) === "changes") raiz = dirname(dirname(padre));
  if (!raiz || !existsSync(join(dir, "plan.md"))) return null;
  return { dir, raiz, nombre: basename(dir) };
}

// Lista las líneas «- » con su número; `valida` indica si cumplen el formato de entrada.
export function leerEntradas(texto) {
  return texto.split(/\r?\n/)
    .map((linea, i) => ({ linea: i + 1, texto: linea }))
    .filter((l) => l.texto.startsWith("- "))
    .map((l) => {
      const m = RE_ENTRADA.exec(l.texto);
      return { linea: l.linea, valida: Boolean(m), tipo: m?.[1], texto: m?.[2], cambio: m?.[3], fecha: m?.[4] };
    });
}

// Revisa el formato de docs/memoria.md: cada línea «- » debe ser una entrada y no pueden pasar de 30.
export function revisarMemoria(texto) {
  const entradas = leerEntradas(texto);
  const errores = [];
  entradas.forEach((e, i) => {
    if (!e.valida) errores.push({ linea: e.linea, mensaje: `entrada inválida; el formato es ${FORMATO}` });
    if (i >= MAXIMO_ENTRADAS) errores.push({ linea: e.linea, mensaje: `hay más de ${MAXIMO_ENTRADAS} entradas; esta es la ${i + 1}` });
  });
  return { total: entradas.length, errores };
}

function leerMarca(texto) {
  const m = RE_MARCA.exec(texto ?? "");
  return m ? m[1] : null;
}

function leerNotes(dir) {
  const ruta = join(dir, "notes.md");
  return existsSync(ruta) ? readFileSync(ruta, "utf8") : "";
}

// Deja la marca en notes.md: «anotada» reemplaza cualquier marca; «ninguna» no toca una marca existente.
function fijarMarca(dir, valor) {
  const actual = leerNotes(dir);
  const marca = leerMarca(actual);
  if (marca === "anotada" || (marca && valor === "ninguna")) return;
  const linea = `Memoria: ${valor}`;
  const nuevo = marca
    ? actual.replace(RE_MARCA, linea)
    : actual + (actual === "" || actual.endsWith("\n") ? "" : "\n") + linea + "\n";
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "notes.md"), nuevo);
}

function validarTexto(t) {
  if (t === "") return "texto vacío";
  if (/[\r\n]/.test(t)) return "el texto va en una sola línea";
  if (t.length > LIMITE_TEXTO) return `el texto pasa de ${LIMITE_TEXTO} caracteres`;
  if (redactar(t) !== t) return "el texto parece un secreto o credencial; no lo anotes";
  return null;
}

// Anota una entrada del cambio. Valida todo antes de escribir; un rechazo devuelve codigo 1 sin tocar archivos.
// Codigos: 0 hecho, 1 rechazo, 2 uso (cambio no válido).
export function anotar({ cambio, cwd = process.cwd(), tipo, texto, fecha = hoy() }) {
  const c = resolverCambio(cambio, cwd);
  if (!c) return { codigo: 2, mensaje: `memoria: «${cambio}» no es un cambio con plan.md (changes/<n> o changes/done/<n>)` };
  if (!TIPOS.includes(tipo)) return { codigo: 1, mensaje: `memoria: tipo desconocido «${tipo}»; usa ${TIPOS.join(" o ")}` };
  const t = String(texto ?? "").trim();
  const rechazo = validarTexto(t);
  if (rechazo) return { codigo: 1, mensaje: `memoria: ${rechazo}` };

  const ruta = join(c.raiz, RUTA_MEMORIA);
  const existe = existsSync(ruta);
  const actual = existe ? readFileSync(ruta, "utf8") : "";
  if (existe) {
    const { errores } = revisarMemoria(actual);
    if (errores.length > 0) {
      return { codigo: 1, mensaje: `memoria: ${RUTA_MEMORIA}:${errores[0].linea}: ${errores[0].mensaje}; corrígelo antes de anotar` };
    }
  }
  const entradas = leerEntradas(actual);
  if (entradas.some((e) => e.tipo === tipo && e.texto === t && e.cambio === c.nombre)) {
    fijarMarca(c.dir, "anotada");
    return { codigo: 0, mensaje: "memoria: ya estaba anotada; no se duplica" };
  }
  if (entradas.filter((e) => e.cambio === c.nombre).length >= MAXIMO_POR_CAMBIO) {
    return { codigo: 1, mensaje: `memoria: ${c.nombre} ya tiene ${MAXIMO_POR_CAMBIO} entradas` };
  }
  if (entradas.length >= MAXIMO_ENTRADAS) {
    return { codigo: 1, mensaje: `memoria: ${RUTA_MEMORIA} ya tiene ${MAXIMO_ENTRADAS} entradas; pódala antes de anotar` };
  }

  const linea = `- [${tipo}] ${t} (${c.nombre}, ${fecha})`;
  const nuevo = existe
    ? actual + (actual === "" || actual.endsWith("\n") ? "" : "\n") + linea + "\n"
    : `${TITULO}\n\n${REGLA}\n\n${linea}\n`;
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, nuevo);
  fijarMarca(c.dir, "anotada");
  return { codigo: 0, mensaje: `memoria: anotada (${tipo}) en ${RUTA_MEMORIA}` };
}

// Declara que el cambio no deja nada en la memoria. Conserva una marca «anotada» ya puesta.
export function declarar({ cambio, cwd = process.cwd() }) {
  const c = resolverCambio(cambio, cwd);
  if (!c) return { codigo: 2, mensaje: `memoria: «${cambio}» no es un cambio con plan.md (changes/<n> o changes/done/<n>)` };
  const anotada = leerMarca(leerNotes(c.dir)) === "anotada";
  fijarMarca(c.dir, "ninguna");
  return anotada
    ? { codigo: 0, mensaje: `memoria: ${c.nombre} ya tiene entradas anotadas; se conserva` }
    : { codigo: 0, mensaje: `memoria: ninguna declarada para ${c.nombre}` };
}

// Verdadero si el cambio (su carpeta) ya declara su memoria: marca «anotada» o «ninguna» en notes.md.
export function tieneRegistro(dir) {
  return leerMarca(leerNotes(dir)) !== null;
}

// Exige la marca en notes.md y valida el formato de docs/memoria.md si existe.
export function revisar({ cambio, cwd = process.cwd() }) {
  const c = resolverCambio(cambio, cwd);
  if (!c) return { codigo: 2, mensaje: `memoria: «${cambio}» no es un cambio con plan.md (changes/<n> o changes/done/<n>)` };
  if (!leerMarca(leerNotes(c.dir))) {
    return { codigo: 1, mensaje: `memoria: falta registro en ${join(c.dir, "notes.md")}; anota con «anotar» o declara «nada»` };
  }
  const ruta = join(c.raiz, RUTA_MEMORIA);
  if (existsSync(ruta)) {
    const { errores } = revisarMemoria(readFileSync(ruta, "utf8"));
    if (errores.length > 0) {
      return { codigo: 1, mensaje: errores.map((e) => `${RUTA_MEMORIA}:${e.linea}: ${e.mensaje}`).join("\n") };
    }
  }
  return { codigo: 0, mensaje: `memoria: registro de ${c.nombre} ok` };
}
