#!/usr/bin/env node
// Medidor de consumo de Claude Code, Codex y Pi: tokens por día, proyecto, modelo y rol.
// Solo lectura, sin dependencias. Día = fecha UTC del primer evento de cada sesión.
// «entrada» excluye lo leído de caché. De la carpeta de Codex solo se recorre sessions/
// (rollout-*.jsonl); ningún otro archivo de esa carpeta se abre.
//
// Uso:
//   node scripts/usage.mjs [--since AAAA-MM-DD] [--tool claude|codex|pi] [--project <subcadena>]
//                        [--json] [--claude-dir <dir>] [--codex-dir <dir>] [--pi-dir <dir>]
//                        [--sessions] [--threshold <n>] [--rates <archivo>]
//                        [--cost] [--until AAAA-MM-DD] [--prices <archivo>] [--builder]
//
// --builder: eficacia de las corridas de builder o constructor en Claude Code (done, blocked, sin retorno; peticiones, minutos,
// compactaciones, arranque, US$). Solo lectura; no imprime texto de las conversaciones.
//
// --cost: costo en US$ por herramienta, modelo y rol (precios en scripts/precios.json). Claude Code calcula el US$ por petición;
// Codex y Pi se valoran desde sus tokens con los mismos precios (Codex por sesión: es un mínimo, sin escrituras de caché ni tramo largo).
// Solo un modelo sin precio va a sin_tarifa y no suma. --until es inclusivo.
//
// Carpetas por defecto: ~/.claude/projects, ~/.codex (sessions/ dentro) y ~/.pi/agent/sessions.
// Tarifas por defecto: scripts/rates.json (créditos por millón de tokens). Sin tarifa del modelo, creditos es null.
// --since por defecto: hace 7 días. Sin --json imprime tablas de texto.
// --sessions: diagnóstico por sesión de Claude Code, Codex y Pi (llamadas, esperas, contexto mediana y máximo, compactaciones,
// créditos, sondeos, write_stdin, ediciones_fuera y corridas_verify). Sondeos: llamadas de shell con sleep, tail o watch; sondeos no cuenta write_stdin.
// write_stdin: en Codex, llamadas write_stdin directas y ocurrencias de tools.write_stdin( dentro de exec (aproximación). Claude Code y Pi no lo miden (null).
// Claude Code no mide créditos ni sondeos (null).
// ediciones_fuera: escrituras del planner a rutas que no son changes/, AGENTS.md ni docs/proyecto.md. corridas_verify: llamadas a ./verify o npm run verify.
// En Claude Code solo cuenta la sesión principal (un .jsonl por sesión); sus subagentes no suman en su fila.
// --threshold (por defecto 70): si la cuota semanal o la ventana de 5 horas de Codex de la última sesión llega a ese %, aparece un aviso.

import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { esDirectorio } from "./usage/jsonl.mjs";
import { cargarTarifas, creditosSesion } from "./usage/rates.mjs";
import { crearProcesadorClaude } from "./usage/claude.mjs";
import { crearProcesadorPi } from "./usage/pi.mjs";
import { crearProcesadorCodex } from "./usage/codex.mjs";
import { crearFormateadores } from "./usage/report.mjs";
import { cargarPrecios, usdPeticion } from "./usage/precios.mjs";
import { medirBuilder, resumir } from "./usage/builder.mjs";

const HERRAMIENTAS = ["claude", "codex", "pi"];
const NOMBRES = { claude: "Claude Code", codex: "Codex", pi: "Pi" };
const COLUMNAS = ["herramienta", "fecha", "proyecto", "modelo", "rol", "sesiones", "llamadas", "entrada", "cache_leida", "cache_escrita", "salida"];
const COLUMNAS_SESIONES = ["herramienta", "fecha", "proyecto", "sesion", "modelo", "llamadas", "esperas", "contexto_mediana", "contexto_max", "compactaciones", "creditos", "sondeos", "write_stdin", "ediciones_fuera", "corridas_verify"];
const { imprimirSesiones, imprimirTexto } = crearFormateadores({ columnas: COLUMNAS, columnasSesiones: COLUMNAS_SESIONES });

function fallar(mensaje, codigo = 1) {
  console.error(`error: ${mensaje}`);
  process.exit(codigo);
}

function ayuda() {
  console.log(`Uso: node scripts/usage.mjs [opciones]
  --since AAAA-MM-DD            primer día a contar (por defecto, hace 7 días)
  --tool claude|codex|pi solo esa herramienta
  --project <subcadena>        filtra por proyecto (sin distinguir mayúsculas)
  --json                        salida JSON: {filas, cuota, avisos}
  --claude-dir <dir>            carpeta de proyectos de Claude Code (por defecto ~/.claude/projects)
  --codex-dir <dir>             carpeta de Codex (por defecto ~/.codex; se leen sus sessions/)
  --pi-dir <dir>                carpeta de sesiones de Pi (por defecto ~/.pi/agent/sessions)
  --sessions                    diagnóstico por sesión de Claude Code, Codex y Pi: esperas, write_stdin (solo Codex), contexto y compactaciones (los subagentes de Claude Code no suman en su sesión)
  --threshold <n>                  aviso si la cuota semanal o la ventana de 5 horas de Codex llega a n % (por defecto 70)
  --rates <archivo>           tarifas en créditos por millón de tokens (por defecto scripts/rates.json)`);
}

function leerOpciones(argv) {
  const o = {
    desde: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
    herramienta: null,
    proyecto: null,
    json: false,
    claudeDir: join(homedir(), ".claude", "projects"),
    codexDir: join(homedir(), ".codex"),
    piDir: join(homedir(), ".pi", "agent", "sessions"),
    sesiones: false,
    umbral: 70,
    tarifas: join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "rates.json"),
    costo: false,
    hasta: null,
    precios: join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "precios.json"),
    builder: false,
  };
  const valor = (i) => {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith("--")) fallar(`falta el valor de ${argv[i]}`, 2);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") o.json = true;
    else if (a === "-h" || a === "--help") { ayuda(); process.exit(0); }
    else if (a === "--since") { o.desde = valor(i); i++; }
    else if (a === "--tool") { o.herramienta = valor(i); i++; }
    else if (a === "--project") { o.proyecto = valor(i).toLowerCase(); i++; }
    else if (a === "--claude-dir") { o.claudeDir = valor(i); i++; }
    else if (a === "--codex-dir") { o.codexDir = valor(i); i++; }
    else if (a === "--pi-dir") { o.piDir = valor(i); i++; }
    else if (a === "--sessions") o.sesiones = true;
    else if (a === "--threshold") { o.umbral = Number(valor(i)); i++; }
    else if (a === "--rates") { o.tarifas = valor(i); i++; }
    else if (a === "--cost") o.costo = true;
    else if (a === "--until") { o.hasta = valor(i); i++; }
    else if (a === "--prices") { o.precios = valor(i); i++; }
    else if (a === "--builder") o.builder = true;
    else fallar(`opción desconocida: ${a}`, 2);
  }
  if (!Number.isFinite(o.umbral) || o.umbral < 0 || o.umbral > 100) {
    fallar("--threshold debe ser un número entre 0 y 100", 2);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.desde) || Number.isNaN(Date.parse(`${o.desde}T00:00:00Z`))) {
    fallar(`--since debe ser AAAA-MM-DD (recibí ${o.desde})`, 2);
  }
  if (o.herramienta !== null && !HERRAMIENTAS.includes(o.herramienta)) {
    fallar("--tool debe ser claude, codex o pi", 2);
  }
  if (o.hasta !== null && !fechaValida(o.hasta)) {
    fallar(`--until debe ser AAAA-MM-DD (recibí ${o.hasta})`, 2);
  }
  o.inicioMs = Date.parse(`${o.desde}T00:00:00Z`);
  return o;
}

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function fechaUTC(ts) {
  if (typeof ts !== "string") return null;
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

// "-home-ana-Codes-proyecto" (Claude) y "--home-ana-Codes-proyecto--" (Pi) -> "proyecto"
function proyectoDeDir(nombre) {
  const sin = nombre.replace(/^-+|-+$/g, "").replace(/^home-[^-]+-Codes-/, "");
  return sin || nombre;
}

function coincide(ctx, proyecto) {
  return ctx.o.proyecto === null || proyecto.toLowerCase().includes(ctx.o.proyecto);
}

const redondear = (x) => Math.round(x * 1e10) / 1e10;
const porCampos = (campos) => (a, b) => {
  for (const k of campos) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
  return 0;
};

function fechaValida(v) {
  const d = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

// --cost: una petición con usd numérico suma a su herramienta, modelo y rol; sin usd (modelo sin precio) va a sin_tarifa.
function registrarCosto(ctx, d) {
  if (typeof d.usd === "number") {
    const clave = [d.herramienta, d.modelo, d.rol].join("\u0001");
    const g = ctx.costos.get(clave) ?? { herramienta: d.herramienta, modelo: d.modelo, rol: d.rol, llamadas: 0, usd: 0 };
    g.llamadas += d.llamadas;
    g.usd += d.usd;
    ctx.costos.set(clave, g);
  } else {
    const clave = [d.herramienta, d.modelo].join("\u0001");
    const g = ctx.sinTarifa.get(clave) ?? { herramienta: d.herramienta, modelo: d.modelo, llamadas: 0 };
    g.llamadas += d.llamadas;
    ctx.sinTarifa.set(clave, g);
  }
}

function imprimirCosto(costos, total, sinTarifa, avisos, desde, hasta) {
  console.log(`Costo en US$ desde ${desde}${hasta ? ` hasta ${hasta}` : ""} (precios de scripts/precios.json, por petición)`);
  for (const g of costos) console.log(`  ${g.herramienta}  ${g.modelo}  ${g.rol}  llamadas ${g.llamadas}  US$ ${g.usd.toFixed(7)}`);
  if (sinTarifa.length > 0) {
    console.log("Sin tarifa (no suman al total):");
    for (const g of sinTarifa) console.log(`  ${g.herramienta}  ${g.modelo}  llamadas ${g.llamadas}`);
  }
  console.log(`total US$ ${total.toFixed(7)}`);
  for (const a of avisos) console.log(`aviso: ${a}`);
}

function agregar(ctx, d) {
  if (d.fecha < ctx.o.desde) return;
  if (ctx.o.hasta !== null && d.fecha > ctx.o.hasta) return;
  // Claude Code trae su usd por petición; Codex y Pi no, y se valoran aquí desde sus tokens.
  if (ctx.o.costo) registrarCosto(ctx, { ...d, usd: d.usd !== undefined ? d.usd : usdPeticion(ctx.precios, d.modelo, d) });
  const clave = [d.herramienta, d.fecha, d.proyecto, d.modelo, d.rol].join("\u0001");
  let g = ctx.filas.get(clave);
  if (!g) {
    g = {
      herramienta: d.herramienta, fecha: d.fecha, proyecto: d.proyecto, modelo: d.modelo, rol: d.rol,
      sesiones: new Set(), llamadas: 0, entrada: 0, cache_leida: 0, cache_escrita: 0, salida: 0,
    };
    ctx.filas.set(clave, g);
  }
  g.sesiones.add(d.sesion);
  g.llamadas += d.llamadas;
  g.entrada += d.entrada;
  g.cache_leida += d.cache_leida;
  g.cache_escrita += d.cache_escrita;
  g.salida += d.salida;
}

function sumarTokens(mensajes) {
  return mensajes.reduce((a, x) => ({
    entrada: a.entrada + x.entrada,
    cache_leida: a.cache_leida + x.cache_leida,
    cache_escrita: a.cache_escrita + x.cache_escrita,
    salida: a.salida + x.salida,
  }), { entrada: 0, cache_leida: 0, cache_escrita: 0, salida: 0 });
}

// Sondeos: llamadas de shell que duermen o miran un log (sleep, tail, watch). Cada llamada cuenta una vez.
const NOMBRES_SONDEO = new Set(["sleep", "tail", "watch"]);
const PATRON_SONDEO = /\b(sleep|tail|watch)\b/;

// Texto del comando de una llamada: campo cmd o command (texto o lista). args puede ser JSON en texto (Codex) u objeto (Pi).
function comandoDe(args) {
  let a = args;
  if (typeof a === "string") {
    try { a = JSON.parse(a); } catch { return null; }
  }
  if (!a || typeof a !== "object") return null;
  const c = a.cmd ?? a.command;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.filter((x) => typeof x === "string").join(" ");
  return null;
}

function esSondeo(nombre, args) {
  if (NOMBRES_SONDEO.has(nombre)) return true;
  const cmd = comandoDe(args);
  return cmd !== null && PATRON_SONDEO.test(cmd);
}

// Invasión del planner (--sessions): una escritura fuera de changes/, AGENTS.md y docs/proyecto.md es una edición fuera de lo permitido.
// Ruta permitida: cualquiera bajo una carpeta changes/, o el AGENTS.md o docs/proyecto.md del proyecto.
function esPermitida(ruta) {
  const r = String(ruta).replace(/\\/g, "/");
  return /(^|\/)changes\//.test(r) || /(^|\/)AGENTS\.md$/.test(r) || /(^|\/)docs\/proyecto\.md$/.test(r);
}

// Rutas que escribe un parche de apply_patch (Add, Update, Delete y Move to).
function rutasDeParche(texto) {
  const s = String(texto);
  const rutas = [...s.matchAll(/^\*\*\* (?:Update|Add|Delete) File: (.+)$/gm)].map((m) => m[1].trim());
  return rutas.concat([...s.matchAll(/^\*\*\* Move to: (.+)$/gm)].map((m) => m[1].trim()));
}

// Rutas que escribe un comando de shell: cat > y tee, y open(…, "w") o Path(…).write_text de un script de Python.
function rutasDeShell(cmd) {
  const s = String(cmd ?? "");
  const rutas = [
    ...[...s.matchAll(/\bcat\s*>>?\s*["']?([^\s"'<>|;&]+)/g)].map((m) => m[1]),
    ...[...s.matchAll(/\btee\s+(?:-a\s+)?["']?([^\s"'<>|;&]+)/g)].map((m) => m[1]),
    ...[...s.matchAll(/open\(\s*["']([^"']+)["']\s*,\s*["'][wax]/g)].map((m) => m[1]),
    ...[...s.matchAll(/Path\(\s*["']([^"']+)["']\s*\)\.write_(?:text|bytes)/g)].map((m) => m[1]),
  ];
  return rutas.filter((r) => r !== "/dev/null");
}

// Llamada a ./verify o npm run verify, como comando completo o encadenado con ; && || o |.
const PATRON_VERIFY = /(^|[\s;&|(])(\.\/verify|npm run verify)(?=$|[\s;&|)])/;
function esVerify(cmd) {
  return typeof cmd === "string" && PATRON_VERIFY.test(cmd);
}

// Argumentos de una llamada como objeto: Pi los trae como objeto; Codex, como texto JSON. Sin objeto válido, null.
function argumentosDe(args) {
  if (typeof args !== "string") return args && typeof args === "object" ? args : null;
  try {
    const o = JSON.parse(args);
    return o && typeof o === "object" ? o : null;
  } catch {
    return null;
  }
}

// Texto del parche de apply_patch: campo input (Codex) o arguments, que puede venir como JSON con input.
function textoDePatch(p) {
  const raw = p.input ?? p.arguments;
  if (typeof raw !== "string") return "";
  try {
    const o = JSON.parse(raw);
    if (o && typeof o.input === "string") return o.input;
  } catch { /* texto plano */ }
  return raw;
}

// Nombre de herramienta de Pi que espera.
// Diagnóstico de una sesión de Codex a partir del contexto (input de la última llamada de cada evento).
// Una compactación es una caída del 40 % o más respecto a la llamada anterior.
function estadisticasContexto(contextos) {
  if (contextos.length === 0) return { contexto_mediana: null, contexto_max: null, compactaciones: 0 };
  const orden = [...contextos].sort((a, b) => a - b);
  const n = orden.length;
  const mediana = n % 2 === 1 ? orden[(n - 1) / 2] : Math.round((orden[n / 2 - 1] + orden[n / 2]) / 2);
  let compactaciones = 0;
  for (let i = 1; i < contextos.length; i++) {
    if (contextos[i] <= contextos[i - 1] * 0.6) compactaciones++;
  }
  return { contexto_mediana: mediana, contexto_max: orden[n - 1], compactaciones };
}

const procesarClaude = crearProcesadorClaude({
  agregar,
  coincide,
  fechaUTC,
  esPermitida,
  esVerify,
  estadisticasContexto,
  num,
  proyectoDeDir,
});

const procesarPi = crearProcesadorPi({
  agregar,
  argumentosDe,
  coincide,
  comandoDe,
  creditosSesion,
  esPermitida,
  esSondeo,
  esVerify,
  estadisticasContexto,
  fechaUTC,
  num,
  proyectoDeDir,
  sumarTokens,
});

const procesarCodex = crearProcesadorCodex({
  agregar,
  coincide,
  comandoDe,
  creditosSesion,
  esPermitida,
  esSondeo,
  esVerify,
  estadisticasContexto,
  fechaUTC,
  num,
  rutasDeParche,
  rutasDeShell,
  textoDePatch,
});

function imprimirBuilder(b, avisos, desde, hasta) {
  const t = (x) => (x === null ? "null" : String(x));
  console.log(`Eficacia del builder (Claude Code) desde ${desde}${hasta ? ` hasta ${hasta}` : ""}`);
  console.log(`  corridas ${b.corridas}: done ${b.done}, blocked ${b.blocked}, sin retorno ${b.sin_retorno}`);
  console.log(`  peticiones mediana ${t(b.peticiones_mediana)}, p90 ${t(b.peticiones_p90)}; minutos mediana ${t(b.minutos_mediana)}, p90 ${t(b.minutos_p90)}`);
  console.log(`  compactaciones media ${t(b.compactaciones_media)}; arranque mediana ${t(b.arranque_mediana)} tokens; peticiones sobre 100k ${t(b.pct_peticiones_sobre_100k)} %`);
  console.log(`  US$ mediana ${t(b.usd_mediana)}, total ${t(b.usd_total)}`);
  for (const a of avisos) console.log(`aviso: ${a}`);
}

// --builder: línea base de eficacia del builder sobre las corridas de Claude Code (solo lectura).
async function correrBuilder(o) {
  const avisos = [];
  const precios = cargarPrecios(o.precios, avisos);
  const aceptar = (fecha, dir) => fecha >= o.desde && (o.hasta === null || fecha <= o.hasta)
    && (o.proyecto === null || proyectoDeDir(dir).toLowerCase().includes(o.proyecto));
  let resumen;
  if (esDirectorio(o.claudeDir)) resumen = await medirBuilder(o.claudeDir, { precios, aceptar, fechaUTC, avisos });
  else {
    avisos.push(`no existe la carpeta de Claude Code: ${o.claudeDir}`);
    resumen = resumir([]);
  }
  if (o.json) console.log(JSON.stringify({ builder: resumen, avisos }, null, 2));
  else imprimirBuilder(resumen, avisos, o.desde, o.hasta);
}

async function main() {
  const o = leerOpciones(process.argv.slice(2));
  if (o.builder) return correrBuilder(o);
  const ctx = { o, filas: new Map(), avisos: [], vistos: new Set(), cuota: [], sesiones: [], costos: new Map(), sinTarifa: new Map() };
  ctx.tarifas = cargarTarifas(o.tarifas, ctx.avisos);
  ctx.precios = o.costo ? cargarPrecios(o.precios, ctx.avisos) : {};
  const raices = { claude: o.claudeDir, codex: join(o.codexDir, "sessions"), pi: o.piDir };
  const herramientas = o.herramienta ? [o.herramienta] : HERRAMIENTAS;
  const presentes = [];
  for (const h of herramientas) {
    if (esDirectorio(raices[h])) presentes.push(h);
    else ctx.avisos.push(`no existe la carpeta de ${NOMBRES[h]}: ${raices[h]}`);
  }
  if (presentes.length === 0) {
    fallar(`ninguna carpeta de sesiones existe: ${herramientas.map((h) => raices[h]).join(", ")}`);
  }
  for (const h of presentes) {
    if (h === "claude") await procesarClaude(ctx, raices.claude);
    else if (h === "codex") await procesarCodex(ctx, raices.codex);
    else await procesarPi(ctx, raices.pi);
  }
  if (o.costo) {
    const costos = [...ctx.costos.values()].map((g) => ({ ...g, usd: redondear(g.usd) })).sort(porCampos(["herramienta", "modelo", "rol"]));
    const sinTarifa = [...ctx.sinTarifa.values()].sort(porCampos(["herramienta", "modelo"]));
    const total = redondear(costos.reduce((a, g) => a + g.usd, 0));
    if (o.json) console.log(JSON.stringify({ costos, total_usd: total, sin_tarifa: sinTarifa, avisos: ctx.avisos }, null, 2));
    else imprimirCosto(costos, total, sinTarifa, ctx.avisos, o.desde, o.hasta);
    return;
  }
  const orden = ["fecha", "herramienta", "proyecto", "modelo", "rol"];
  const filas = [...ctx.filas.values()]
    .map((g) => ({ ...g, sesiones: g.sesiones.size }))
    .sort((a, b) => {
      for (const k of orden) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
      return 0;
    });
  if (o.sesiones) {
    const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    ctx.sesiones.sort((a, b) => cmp(a.fecha, b.fecha) || cmp(a.herramienta, b.herramienta) || cmp(a.sesion, b.sesion));
    if (o.json) console.log(JSON.stringify({ filas, cuota: ctx.cuota, avisos: ctx.avisos, sesiones: ctx.sesiones }, null, 2));
    else imprimirSesiones(ctx.sesiones, ctx.avisos, o.desde);
  } else if (o.json) console.log(JSON.stringify({ filas, cuota: ctx.cuota, avisos: ctx.avisos }, null, 2));
  else imprimirTexto(filas, ctx.cuota, ctx.avisos, o.desde);
}

main().catch((e) => fallar(e.message));
