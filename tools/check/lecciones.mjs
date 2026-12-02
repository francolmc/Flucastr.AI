// Revisa memory/lessons.md (D-02, D-03): cada lección lleva `corrida:` con el id de una corrida
// (<cambio>/<tramo>@<fecha ISO>) y `repetida en:` con 2 o más cambios distintos; el archivo admite 30 lecciones como máximo.
// Solo lee el archivo que recibe; no escribe nada.
// Uso: node tools/check/lecciones.mjs <archivo.md>   (0 ok, 1 hallazgos, 2 uso o lectura)

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const MAXIMO_LECCIONES = 30;

const RE_LECCION = /^- /;
const RE_CORRIDA_LINEA = /^ +corrida:/;
const RE_CORRIDA = /^ +corrida: ([^/\s@]+)\/([^@\s]+)@(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))\s*$/;
const RE_REPETIDA = /^ +repetida en: (.+?)\s*$/;

// Agrupa cada lección (línea «- ») con sus líneas sangradas; una línea sin sangría que no empieza por «- » la cierra.
function leerLecciones(lineas) {
  const lecciones = [];
  let actual = null;
  lineas.forEach((linea, i) => {
    if (RE_LECCION.test(linea)) {
      actual = { linea: i + 1, bloque: [] };
      lecciones.push(actual);
    } else if (/^ +\S/.test(linea) && actual) {
      actual.bloque.push(linea);
    } else if (linea.trim() !== "") {
      actual = null;
    }
  });
  return lecciones;
}

function hallazgosDe(leccion) {
  const errores = [];
  const corrida = leccion.bloque.find((l) => RE_CORRIDA_LINEA.test(l));
  if (!corrida) {
    errores.push("falta `corrida: <cambio>/<tramo>@<fecha ISO>`");
  } else if (!RE_CORRIDA.test(corrida)) {
    errores.push("`corrida:` no sigue `<cambio>/<tramo>@<fecha ISO>`");
  }
  const repetida = leccion.bloque.map((l) => RE_REPETIDA.exec(l)).find(Boolean);
  if (!repetida) {
    errores.push("falta `repetida en: <cambio>, <cambio>`");
  } else {
    const cambios = new Set(repetida[1].split(",").map((c) => c.trim()).filter(Boolean));
    if (cambios.size < 2) errores.push(`\`repetida en:\` necesita 2 o más cambios distintos (tiene ${cambios.size})`);
  }
  return errores;
}

export function revisarLecciones(texto) {
  const lecciones = leerLecciones(texto.split(/\r?\n/));
  const errores = [];
  lecciones.forEach((leccion, indice) => {
    if (indice >= MAXIMO_LECCIONES) {
      errores.push({ linea: leccion.linea, mensaje: `hay más de ${MAXIMO_LECCIONES} lecciones; esta es la ${indice + 1}` });
    }
    for (const mensaje of hallazgosDe(leccion)) errores.push({ linea: leccion.linea, mensaje });
  });
  return { total: lecciones.length, errores };
}

function main(argumentos) {
  const [archivo] = argumentos;
  if (!archivo) {
    process.stderr.write("uso: node tools/check/lecciones.mjs <archivo.md>\n");
    return 2;
  }
  let texto;
  try {
    texto = readFileSync(archivo, "utf8");
  } catch (error) {
    process.stderr.write(`no se pudo leer ${archivo}: ${error.code ?? error.message}\n`);
    return 2;
  }
  const { total, errores } = revisarLecciones(texto);
  if (errores.length > 0) {
    for (const { linea, mensaje } of errores) process.stderr.write(`${archivo}:${linea}: ${mensaje}\n`);
    process.stderr.write(`lecciones: ${errores.length} hallazgo(s)\n`);
    return 1;
  }
  process.stdout.write(`lecciones: ${total} de ${MAXIMO_LECCIONES} ok\n`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
