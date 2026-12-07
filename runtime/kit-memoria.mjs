#!/usr/bin/env node
// CLI de la memoria por proyecto (`scripts/kit memoria`): anota una entrada, declara que no hay nada o revisa el registro.
// La lógica está en tools/check/memoria.mjs. Uso:
//   scripts/kit memoria anotar <cambio> --tipo decision|aprendizaje --texto "…"   (alias --type, --text)
//   scripts/kit memoria nada <cambio>
//   scripts/kit memoria revisar <cambio>
//   <cambio> es changes/<n> o changes/done/<n>; la raíz del proyecto sale de esa ruta.
// Salida: 0 bien, 1 rechazo o falta registro, 2 uso. Mensajes en español.
import { anotar, declarar, revisar } from "../tools/check/memoria.mjs";

const USO = `Uso: scripts/kit memoria <anotar|nada|revisar> <cambio> [opciones]
  anotar <cambio> --tipo decision|aprendizaje --texto "…"   (alias --type, --text)
  nada <cambio>                                              declara que el cambio no deja memoria
  revisar <cambio>                                           exige el registro y valida docs/memoria.md
  <cambio> es changes/<n> o changes/done/<n>
`;

const VERBOS = ["anotar", "nada", "revisar"];
const VALORES = { "--tipo": "tipo", "--type": "tipo", "--texto": "texto", "--text": "texto" };

function leerArgumentos(resto) {
  const opciones = { cambio: undefined, tipo: undefined, texto: undefined };
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (Object.hasOwn(VALORES, a)) {
      const valor = resto[i + 1];
      if (valor === undefined || valor.startsWith("--")) return { error: `falta el valor de ${a}` };
      opciones[VALORES[a]] = valor;
      i++;
    } else if (a.startsWith("--")) {
      return { error: `opción desconocida: ${a}` };
    } else if (opciones.cambio === undefined) {
      opciones.cambio = a;
    } else {
      return { error: `sobra un argumento: ${a}` };
    }
  }
  return opciones;
}

function escribir(flujo, texto) {
  flujo.write(`${texto}\n`);
}

function principal(argv) {
  if (argv.length === 0) {
    escribir(process.stderr, `memoria: falta el verbo\n${USO}`.trimEnd());
    return 2;
  }
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USO);
    return 0;
  }
  const [verbo, ...resto] = argv;
  if (!VERBOS.includes(verbo)) {
    escribir(process.stderr, `memoria: verbo desconocido «${verbo}»\n${USO}`.trimEnd());
    return 2;
  }
  const opciones = leerArgumentos(resto);
  if (opciones.error) {
    escribir(process.stderr, `memoria: ${opciones.error}\n${USO}`.trimEnd());
    return 2;
  }
  if (opciones.cambio === undefined) {
    escribir(process.stderr, `memoria: falta <cambio>\n${USO}`.trimEnd());
    return 2;
  }
  if (verbo === "anotar" && (opciones.tipo === undefined || opciones.texto === undefined)) {
    escribir(process.stderr, `memoria: anotar necesita --tipo y --texto\n${USO}`.trimEnd());
    return 2;
  }
  if (verbo !== "anotar" && (opciones.tipo !== undefined || opciones.texto !== undefined)) {
    escribir(process.stderr, `memoria: ${verbo} no admite --tipo ni --texto\n${USO}`.trimEnd());
    return 2;
  }
  const resultado = verbo === "anotar"
    ? anotar({ cambio: opciones.cambio, tipo: opciones.tipo, texto: opciones.texto })
    : verbo === "nada"
      ? declarar({ cambio: opciones.cambio })
      : revisar({ cambio: opciones.cambio });
  escribir(resultado.codigo === 0 ? process.stdout : process.stderr, resultado.mensaje);
  return resultado.codigo;
}

process.exitCode = principal(process.argv.slice(2));
