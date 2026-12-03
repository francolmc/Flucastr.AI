#!/usr/bin/env node
// Imprime la matriz de agentes (P22): cinco casos × cuatro herramientas, en Markdown. Solo lectura; no usa modelo.
// Uso: scripts/kit matriz [--runs <ruta>] [--corridas <ruta>] [--help]
//   --runs <ruta>      runs.jsonl de donde salen intentos, minutos y resultado (sin él, «no verificado»)
//   --corridas <ruta>  corridas.jsonl anotado a mano (por defecto evals/lanzamiento/matriz/corridas.jsonl)
//   --help, -h         imprime este uso y sale con 0
// Salida: 0 siempre que imprima la tabla; 2 si una opción no es válida.
import { resolve } from "node:path";
import { armar } from "../evals/lanzamiento/matriz/armar.mjs";

const USO = "Uso: scripts/kit matriz [--runs <ruta>] [--corridas <ruta>] [--help]\n";

function leerOpciones(argv) {
  const opts = { runs: null, corridas: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") return { ayuda: true };
    if (a === "--runs" || a === "--corridas") {
      if (!argv[i + 1] || argv[i + 1].startsWith("--")) return { error: `falta la ruta de ${a}` };
      opts[a.slice(2)] = resolve(argv[++i]);
    } else {
      return { error: `opción desconocida: ${a}` };
    }
  }
  return opts;
}

const opts = leerOpciones(process.argv.slice(2));
if (opts.ayuda) {
  process.stdout.write(USO);
} else if (opts.error) {
  process.stderr.write(`kit matriz: ${opts.error}\n${USO}`);
  process.exitCode = 2;
} else {
  const { markdown } = armar(opts.corridas === undefined ? { runs: opts.runs } : { runs: opts.runs, corridas: opts.corridas });
  process.stdout.write(markdown);
}
