#!/usr/bin/env node
// Registra evidencia real de un comando en la sección Evidence de un plan o tramo (A5). Sin shell (D-03):
// el programa y sus argumentos son literales. Añade: cabecera, «$ <comando>», cola real de la salida
// (últimos 1500 bytes, redactada) y «exit N». No marca casillas ni toca otras secciones.
// Las líneas de la salida que el cierre leería como casilla, encabezado, «exit» o comando llevan «> » delante.
// Uso: scripts/kit evidence <archivo.md> "<cabecera>" <programa> [argumentos…]
//   <archivo.md>  plan o tramo; si no tiene «## Evidence», la sección se añade al final
//   <cabecera>    línea previa al comando (p. ej. «A5 — registrar salida»); no puede empezar por «#», «$» ni «- [»
//   --help, -h    imprime este uso y sale con 0
// Códigos de salida: el del comando; 127 o 126 si no arranca (no encontrado o sin permiso); 128 + señal si
// lo mata una señal o supera 600 s; 2 uso o archivo inexistente (no ejecuta nada); 1 si no pudo escribir el bloque.

import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { constants as osConstants } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../tools/spawn/sync-seguro.mjs";
import { redactar } from "../tools/progress/eventos.mjs";

const USO = "Uso: scripts/kit evidence <archivo.md> \"<cabecera>\" <programa> [argumentos…]\n";
const LIMITE_COLA = 1500;
const LIMITE_SALIDA = 16 * 1024 * 1024;
const TIEMPO_MS = 600_000;
const NO_ARRANCO = { ENOENT: 127, EACCES: 126, EPERM: 126 };
// Líneas de salida que el cierre leería como estructura: encabezado, casilla, criterio, tabla, cierre o comando.
const ESCAPAR = /^(?:#|- \[|- A\d|\||exit \d|(?:[^$`]{1,60}:\s+)?\$ )/;
const RE_EVIDENCIA = /^## (Evidence|Evidencia)\s*$/;
const RE_SECCION = /^## /;

// Todo texto que el registro escribe o imprime pasa por la misma redacción (A5): cabecera, comando, error y uso.
function uso(msg) {
  process.stderr.write(`kit-evidence: ${redactar(msg)}\n${USO}`);
  return 2;
}

// Presentación del comando: entre comillas simples los argumentos vacíos, con espacios o con metacaracteres de
// shell (p. ej. `'Pi|verific'`), para que la línea «$» sea reejecutable y coincida con el Check del plan.
// Los globs sueltos (`*`, `?`, `[]`) quedan sin comillas, como en el Check.
const METACARACTERES = /[\s|&;<>()$`\\"']/;
function citar(arg) {
  if (/[\r\n]/.test(arg)) return JSON.stringify(arg);
  if (arg === "" || METACARACTERES.test(arg)) return `'${arg.replace(/'/g, "'\\''")}'`;
  return arg;
}

// Opciones cuyo valor es secreto: el flag solo (el valor va en el siguiente argumento) o con «=» (A5, D-15).
const OPCION_SECRETA = /^(--(?:password|passwd|token|secret|api-?key))(=|$)/i;

// Redacta antes de citar (D-15): el valor de una opción secreta se sustituye entero, también con espacios,
// «;», «$» o comillas; el resto de argumentos pasa por redactar. Después se cita. Si la redacción de la línea
// completa cambia algo más (un patrón que cruza argumentos, p. ej. «Authorization:» «Bearer» «x»), la línea
// sale ya redactada y sin comillas, para no reintroducir el valor.
export function presentarComando(tokens) {
  const salida = [];
  let secreto = false;
  for (const t of tokens) {
    if (secreto) {
      salida.push("[redactado]");
      secreto = false;
      continue;
    }
    const m = OPCION_SECRETA.exec(t);
    if (m?.[2] === "=") salida.push(`${m[1]}=[redactado]`);
    else if (m) {
      salida.push(t);
      secreto = true;
    } else salida.push(redactar(t));
  }
  const linea = salida.join(" ");
  const redactada = redactar(linea);
  return redactada === linea ? salida.map(citar).join(" ") : redactada;
}

// Cola real: últimos 1500 bytes de stdout seguido de stderr, redactados y sin el primer carácter partido.
export function cola(bytes) {
  let b = Buffer.from(redactar(bytes.toString("utf8")), "utf8");
  if (b.length > LIMITE_COLA) b = b.subarray(b.length - LIMITE_COLA);
  const texto = b.toString("utf8").replace(/^�+/, "").replace(/\n+$/, "");
  if (texto === "") return [];
  return texto.split("\n").map(l => (ESCAPAR.test(l) ? `> ${l}` : l));
}

// Código registrado: el del proceso, o el de la falla real si no arrancó o lo mató una señal.
export function codigoDe(r) {
  const error = r.error?.code;
  if (error && error !== "ETIMEDOUT") return NO_ARRANCO[error] ?? 1;
  if (r.signal) return 128 + (osConstants.signals[r.signal] ?? 0);
  return r.status ?? 1;
}

// Inserta el bloque al final de la sección Evidence (o la crea al final si falta). Devuelve el texto nuevo.
export function registrar(texto, bloque) {
  let lineas = texto.replace(/\s+$/, "").split("\n");
  let idx = lineas.findIndex(l => RE_EVIDENCIA.test(l));
  if (idx === -1) {
    lineas = [...lineas, "", "## Evidence"];
    idx = lineas.length - 1;
  }
  let fin = lineas.findIndex((l, i) => i > idx && RE_SECCION.test(l));
  if (fin === -1) fin = lineas.length;
  let p = fin;
  while (p > idx + 1 && lineas[p - 1].trim() === "") p--;
  const resto = fin < lineas.length ? ["", ...lineas.slice(fin)] : [];
  return [...lineas.slice(0, p), "", ...bloque, ...resto].join("\n") + "\n";
}

export function principal(argv) {
  if (argv.length === 0) return uso("faltan argumentos");
  if (argv[0] === "--help" || argv[0] === "-h") {
    process.stdout.write(USO);
    return 0;
  }
  const [archivo, cabecera, programa, ...args] = argv;
  if (cabecera === undefined) return uso("falta la cabecera");
  if (programa === undefined) return uso("falta el programa");
  if (cabecera.trim() === "" || /[\r\n]/.test(cabecera) || /^(#|\$|- \[)/.test(cabecera)) return uso(`cabecera no válida: ${cabecera}`);
  const ruta = resolve(process.cwd(), archivo);
  if (!existsSync(ruta) || !statSync(ruta).isFile()) return uso(`no existe el archivo: ${archivo}`);

  const r = spawnSyncSeguro(programa, args, {
    cwd: process.cwd(),
    timeout: TIEMPO_MS,
    maxBuffer: LIMITE_SALIDA,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const lineas = cola(Buffer.concat([Buffer.from(r.stdout ?? ""), Buffer.from(r.stderr ?? "")]));
  if (r.error) lineas.push(redactar(`kit evidence: ${r.error.message}`));
  const codigo = codigoDe(r);
  // La cabecera y la línea «$» se redactan como la salida: un secreto en un argumento no llega al plan (A5).
  // Un comando sin secretos queda literal, para que kit close lo reconozca.
  const cab = redactar(cabecera);
  const comando = `$ ${presentarComando([programa, ...args])}`;
  const bloque = [cab, comando, ...lineas, `exit ${codigo}`];

  try {
    writeFileSync(ruta, registrar(readFileSync(ruta, "utf8"), bloque));
  } catch (error) {
    process.stderr.write(`kit-evidence: no pude escribir ${redactar(archivo)}: ${redactar(error.message)}\n`);
    return 1;
  }
  process.stdout.write(`kit-evidence: ${cab} → exit ${codigo} (${redactar(archivo)})\n`);
  if (codigo !== 0 && lineas.length > 0) process.stderr.write(`${lineas.join("\n")}\n`);
  return codigo;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2));
}
