#!/usr/bin/env node
// Informe de corridas de kit run: mediana y p90 por fase, tasa y motivos de relanzamiento, y devoluciones manuales «Devuelto:».
// Uso: node scripts/runs-report.mjs [--raiz <dir>] [--cambio <carpeta>]   (por defecto, el repo actual; --cambio filtra por la carpeta de su runs.jsonl y da el detalle por tramo)
// Salida: 0 sin errores o sin registros; 1 si alguna línea de runs.jsonl está corrupta (estadísticas de las válidas en stdout, detalle en stderr); 2 si falta changes/, la opción no es válida o el cambio no tiene runs.jsonl.

import { readFileSync, statSync } from "node:fs";
import { basename, dirname, relative, resolve, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { formatear, formatearCambios, leerDevueltos, leerRegistro, recorrer, CATEGORIAS } from "./runs-report/informe.mjs";

const raizPorDefecto = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let raiz = raizPorDefecto;
let cambio = null;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--raiz" && argv[i + 1]) raiz = resolve(argv[++i]);
  else if (argv[i] === "--cambio" && argv[i + 1] && !argv[i + 1].startsWith("--")) cambio = argv[++i];
  else {
    console.error(`opción desconocida o sin valor: ${argv[i]}`);
    process.exit(2);
  }
}

const esDirectorio = (ruta) => {
  try {
    return statSync(ruta).isDirectory();
  } catch {
    return false;
  }
};

const changes = join(raiz, "changes");
if (!esDirectorio(changes)) {
  console.error(`no existe ${changes}`);
  process.exit(2);
}

const rel = (ruta) => relative(raiz, ruta).split(sep).join("/");
// «cambio» es la carpeta que contiene el runs.jsonl (o el plan.md); en changes/done/ es el mismo nombre.
const carpetaDe = (ruta) => basename(dirname(ruta));
const enCambio = (ruta) => cambio === null || carpetaDe(ruta) === cambio;

const rutasRegistro = recorrer(changes, (n) => n === "runs.jsonl").filter(enCambio);
if (cambio !== null && rutasRegistro.length === 0) {
  console.error(`no hay runs.jsonl para el cambio «${cambio}» bajo ${changes}`);
  process.exit(2);
}
const registros = [];
const errores = [];
for (const ruta of rutasRegistro) {
  const lectura = leerRegistro(readFileSync(ruta, "utf8"));
  registros.push(...lectura.validos.map((r) => ({ ...r, cambio: carpetaDe(ruta) })));
  for (const e of lectura.errores) errores.push(`${rel(ruta)}:${e.linea}: ${e.causa}`);
}

const devueltos = Object.fromEntries(CATEGORIAS.map((c) => [c, 0]));
for (const ruta of recorrer(changes, (n) => n === "plan.md").filter(enCambio)) {
  const { conteos, avisos } = leerDevueltos(readFileSync(ruta, "utf8"));
  for (const c of CATEGORIAS) devueltos[c] += conteos[c];
  for (const a of avisos) console.error(`aviso: ${rel(ruta)}:${a.linea}: ${a.causa}`);
}

const texto = formatear({ archivos: rutasRegistro.length, registros, devueltos });
process.stdout.write(`${texto}\n${formatearCambios(registros, { cambio })}\n`);

for (const e of errores) console.error(`corrupta: ${e}`);
if (errores.length) {
  console.error(`${errores.length} línea(s) corrupta(s) no contadas; ver arriba`);
  process.exit(1);
}
