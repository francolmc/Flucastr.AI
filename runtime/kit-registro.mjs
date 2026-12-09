#!/usr/bin/env node
// CLI del registro de bloqueos y fallos de comandos (`scripts/kit registro`). Hoy solo el verbo `resumen`.
// La lógica está en tools/registro/resumen.mjs. Uso:
//   scripts/kit registro resumen [--desde AAAA-MM-DD] [--raiz <dir>]
//   --desde: solo eventos desde esa fecha (UTC). --raiz: raíz del proyecto (por defecto, el directorio actual).
// Salida: 0 con resumen, sin registro o con líneas corruptas; 1 si el registro no se puede leer; 2 uso.
import { resolve } from "node:path";
import { fechaValida, resumir } from "../tools/registro/resumen.mjs";

const USO = "uso: scripts/kit registro resumen [--desde AAAA-MM-DD] [--raiz <dir>]\n";

function leerOpciones(resto) {
  const opciones = { desde: null, raiz: process.cwd() };
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (a !== "--desde" && a !== "--raiz") return { error: `opción desconocida: ${a}` };
    const valor = resto[i + 1];
    if (valor === undefined || valor.startsWith("--")) return { error: `falta el valor de ${a}` };
    if (a === "--desde") {
      if (!fechaValida(valor)) return { error: `fecha inválida para --desde: ${valor} (se espera AAAA-MM-DD)` };
      opciones.desde = valor;
    } else {
      opciones.raiz = resolve(valor);
    }
    i++;
  }
  return opciones;
}

function principal(argv) {
  const [verbo, ...resto] = argv;
  if (verbo !== "resumen") {
    process.stderr.write(`kit registro: falta o no existe el verbo\n${USO}`);
    return 2;
  }
  const opciones = leerOpciones(resto);
  if (opciones.error) {
    process.stderr.write(`kit registro: ${opciones.error}\n${USO}`);
    return 2;
  }
  const { texto, codigo } = resumir(opciones.raiz, { desde: opciones.desde });
  process.stdout.write(texto);
  return codigo;
}

process.exitCode = principal(process.argv.slice(2));
