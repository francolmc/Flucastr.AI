#!/usr/bin/env node
// Cierre mecánico de un plan antes de la revisión: casillas, evidencia, A# y status. No usa modelo.
// Uso: node scripts/kit-close.mjs <plan> [--resultado DONE|PAUSED] [--segment N] [--modo-puerta-ticket|--modo-puerta-tramo] [--json] [--help]
//   --resultado   resultado que devolvió el builder (DONE o PAUSED); sin él, la coherencia del status es no verificable
//   --segment     tramo cuyos pasos TODO se marcan al cerrar con DONE
//   --modo-puerta-tramo  puerta de kit run para el tramo N (con DONE y --segment): mira los tramos 1..N solo
//   --json        salida JSON (mismo contenido que la tabla)
//   --help        imprime este uso y sale con 0
// Tabla en stdout: nivel | elemento | detalle. Códigos de salida:
//   0  sin errores ni «no verificable» (los avisos no cuentan)
//   1  hay errores (casillas pendientes, paso sin evidencia, A# sin corrida, status incoherente)
//   3  no verificable: sin casillas, sin Evidence parseable o sin --resultado
//   2  uso o plan inexistente (no ejecuta nada)

import { existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { frontmatter, revisarCierre } from "../tools/check/cierre.mjs";
import { crearInforme, tabla } from "../tools/check/informe.mjs";
import { leerRuns, reconstruir } from "../tools/run/estado.mjs";

const USO = "Uso: node scripts/kit-close.mjs <plan> [--resultado DONE|PAUSED] [--segment N] [--modo-puerta-ticket|--modo-puerta-tramo] [--json] [--help]\n";
const RESULTADOS = ["DONE", "PAUSED"];

function uso(msg) {
  process.stderr.write(`kit-close: ${msg}\n${USO}`);
  process.exit(2);
}

function leerArgs(argv) {
  const opts = { plan: null, resultado: undefined, segment: undefined, modoPuertaTicket: false, modoPuertaTramo: false, json: false, ayuda: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") opts.ayuda = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--modo-puerta-ticket") opts.modoPuertaTicket = true;
    else if (a === "--modo-puerta-tramo") opts.modoPuertaTramo = true;
    else if (a === "--segment") {
      const valor = argv[i + 1];
      if (valor === undefined || !/^\d+$/.test(valor) || Number(valor) < 1) uso("--segment necesita un entero positivo");
      opts.segment = Number(valor);
      i++;
    } else if (a === "--resultado") {
      const valor = argv[i + 1];
      if (valor === undefined || valor.startsWith("--")) uso("--resultado necesita un valor (DONE o PAUSED)");
      if (!RESULTADOS.includes(valor)) uso(`--resultado no válido: ${valor} (DONE o PAUSED)`);
      opts.resultado = valor;
      i++;
    } else if (a.startsWith("--")) uso(`opción desconocida: ${a}`);
    else {
      if (opts.plan !== null) uso(`un solo plan; sobra «${a}»`);
      opts.plan = a;
    }
  }
  return opts;
}

// Tramos tramo-N.md junto al plan; la revisión toma solo los N ≤ segment:.
function tramosDe(dir) {
  return readdirSync(dir)
    .map(f => f.match(/^tramo-(\d+)\.md$/))
    .filter(Boolean)
    .map(m => ({ n: Number(m[1]), texto: readFileSync(resolve(dir, m[0]), "utf8") }));
}

// Estado del cambio (D-05): state.json si existe y es válido; si no, el reconstruido desde runs.jsonl.
// Sin state.json ni runs, devuelve undefined y el cierre cuenta casillas (planes sin runs).
function estadoDe(dir) {
  try {
    return JSON.parse(readFileSync(join(dir, "state.json"), "utf8"));
  } catch {
    const runs = leerRuns(dir);
    return runs.length ? reconstruir(runs) : undefined;
  }
}

// Evidencia del ticket (tickets/evidencia-<n>.md, n = segment: del plan o 1); vacía si no existe. Solo modo puerta ticket.
function evidenciaTicketDe(dir, texto) {
  const segmento = /^\d+$/.test(frontmatter(texto).segment ?? "") ? frontmatter(texto).segment : "1";
  const ruta = join(dir, "tickets", `evidencia-${segmento}.md`);
  return existsSync(ruta) && statSync(ruta).isFile() ? readFileSync(ruta, "utf8") : "";
}

export function analizar({ planAbs, resultado, modoPuertaTicket = false, modoPuertaTramo = false, tramoActivo }) {
  const texto = readFileSync(planAbs, "utf8");
  const dir = dirname(planAbs);
  const evidenciaTicket = modoPuertaTicket ? evidenciaTicketDe(dir, texto) : "";
  return revisarCierre(texto, tramosDe(dir), { resultado, estado: estadoDe(dir), modoPuertaTicket, modoPuertaTramo, tramoActivo, evidenciaTicket });
}

// Marca exclusivamente TODO en Steps; nunca toca Acceptance, Decisions u otras secciones.
function marcarSegmento(texto, segmento, archivoDeTramo = false) {
  const lineas = texto.split(/(?<=\n)/);
  const encabezado = new RegExp(`^### Segment ${segmento}(?:\\s|—|-)`);
  let inicio = lineas.findIndex(l => encabezado.test(l));
  const tieneSegmentos = /^### Segment \d+/m.test(texto);
  let fin;
  if (inicio < 0 && !archivoDeTramo && tieneSegmentos) return { texto, cambios: 0 };
  if (inicio < 0 && !archivoDeTramo) {
    // Plan no segmentado: el único tramo es la sección Steps.
    inicio = lineas.findIndex(l => /^## Steps\s*$/.test(l));
    if (inicio < 0) return { texto, cambios: 0 };
    fin = lineas.findIndex((l, i) => i > inicio && /^## \S/.test(l));
  } else if (inicio >= 0) {
    fin = lineas.findIndex((l, i) => i > inicio && (/^### Segment \d+/.test(l) || /^## \S/.test(l)));
  } else {
    // tramo-N.md: sus pasos están en Steps o, si el archivo solo contiene pasos, en todo el archivo.
    inicio = lineas.findIndex(l => /^## Steps\s*$/.test(l));
    fin = inicio < 0 ? lineas.length : lineas.findIndex((l, i) => i > inicio && /^## \S/.test(l));
  }
  if (fin < 0) fin = lineas.length;
  let cambios = 0;
  let enTodo = false;
  for (let i = inicio + 1; i < fin; i++) {
    const l = lineas[i];
    if (/^TODO:\s*.*$/.test(l)) { enTodo = true; continue; }
    if (/^#{1,6}\s/.test(l) || /^[A-Z][A-Za-z ]*:[^\n]*\n?$/.test(l)) { enTodo = false; continue; }
    if (enTodo && /^- \[ \]/.test(l)) {
      lineas[i] = l.replace(/^- \[ \]/, "- [x]");
      cambios++;
    }
  }
  return { texto: lineas.join(""), cambios };
}

function planSegmentado(texto) {
  return /^### Segment \d+/m.test(texto);
}

function aplicarMarcado(planAbs, segmento) {
  let cambios = 0;
  const textoPlan = readFileSync(planAbs, "utf8");
  const planMarcado = marcarSegmento(textoPlan, segmento);
  if (planMarcado.cambios) {
    writeFileSync(planAbs, planMarcado.texto);
    cambios += planMarcado.cambios;
  }
  const tramoPath = join(dirname(planAbs), `tramo-${segmento}.md`);
  if (existsSync(tramoPath) && statSync(tramoPath).isFile()) {
    const textoTramo = readFileSync(tramoPath, "utf8");
    const tramoMarcado = marcarSegmento(textoTramo, segmento, true);
    if (tramoMarcado.cambios) {
      writeFileSync(tramoPath, tramoMarcado.texto);
      cambios += tramoMarcado.cambios;
    }
  }
  return cambios;
}

export function principal(argv) {
  const opts = leerArgs(argv);
  if (opts.ayuda) {
    process.stdout.write(USO);
    return 0;
  }
  if (opts.plan === null) uso("falta el plan");
  const planAbs = resolve(process.cwd(), opts.plan);
  if (!existsSync(planAbs) || !statSync(planAbs).isFile()) uso(`no existe el plan: ${opts.plan}`);

  if (opts.modoPuertaTicket && (opts.resultado !== "DONE" || opts.segment === undefined)) {
    uso("--modo-puerta-ticket requiere --resultado DONE y --segment N");
  }
  if (opts.modoPuertaTicket) {
    // D-15: un plan sin `segment:` (con tickets/) es el tramo 1.
    const segmentoFm = frontmatter(readFileSync(planAbs, "utf8")).segment;
    const segmentoPlan = /^\d+$/.test(segmentoFm ?? "") ? Number(segmentoFm) : 1;
    if (opts.segment !== segmentoPlan) uso(`--segment ${opts.segment} debe coincidir con segment: ${segmentoPlan} del plan`);
  }
  if (opts.modoPuertaTramo && (opts.resultado !== "DONE" || opts.segment === undefined)) {
    uso("--modo-puerta-tramo requiere --resultado DONE y --segment N");
  }
  if (opts.modoPuertaTramo && opts.modoPuertaTicket) uso("--modo-puerta-tramo y --modo-puerta-ticket no se combinan");
  const modo = { modoPuertaTicket: opts.modoPuertaTicket, modoPuertaTramo: opts.modoPuertaTramo, tramoActivo: opts.segment };
  let informe = analizar({ planAbs, resultado: opts.resultado, ...modo });
  if (!opts.modoPuertaTicket && opts.resultado === "DONE" && (opts.segment !== undefined || !planSegmentado(readFileSync(planAbs, "utf8")))) {
    const segmento = opts.segment ?? 1;
    if (aplicarMarcado(planAbs, segmento) > 0) informe = analizar({ planAbs, resultado: opts.resultado, ...modo });
  }
  if (opts.resultado === "DONE" && opts.segment === undefined && planSegmentado(readFileSync(planAbs, "utf8"))) {
    informe = crearInforme([...informe.filas, {
      nivel: "aviso",
      elemento: "segmento",
      mensaje: "plan segmentado; use --segment N para marcar solo ese tramo",
    }]);
  }
  if (opts.json) process.stdout.write(JSON.stringify(informe, null, 2) + "\n");
  else process.stdout.write(tabla(informe) + "\n");
  return informe.codigo;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2));
}
