#!/usr/bin/env node
// kit run: lanza al builder sin interfaz, corre la verificación, da hasta 2 corridas del builder por ticket (R08, D-01)
// y, al final, un revisor en proceso nuevo de solo lectura que devuelve un veredicto validado.
// El script decide el orden; ningún modelo orquesta. Solo escribe en el plan: status y una nota en Notas.
//
// Uso:
//   node scripts/kit-run.mjs <plan.md> [--herramienta codex|claude|pi] [--root <dir>]   (alias: --tool)
// Salida: la primera línea es DONE, PAUSED o INVALIDO (R06b, D-07), con el mismo formato que el retorno del builder.
// Código de salida: 0 done, 1 partial o invalido, 2 uso o plan no approved.
//
// Ejecutables reemplazables (para pruebas y para cambiar el binario): KIT_RUN_BUILDER, KIT_RUN_REVIEWER,
// KIT_RUN_VERIFY (rutas de ejecutable). El script llama a esa ruta con los argumentos de la herramienta y el prompt por stdin.
// Mapeo por herramienta (tools/run/commands.mjs): codex `codex exec`; claude `claude -p` (builder en acceptEdits,
// revisor en plan) con `--permission-prompts none`; pi `pi -p --no-session` (revisor solo con herramientas de lectura).
// Mapeo codex: builder con `--sandbox workspace-write`; revisor (agente planner) con `--sandbox read-only` y
// `--output-schema`. Modelo y esfuerzo salen de models.json (resolver.mjs): el builder de su agente y el
// revisor de kit_run.reviewer (sin esa clave, el de planner). Tope de tiempo: builder 25 min por corrida y `tope_min`
// (default 25) como total por ticket (D-05); revisor 15 min, verify 30 min; KIT_RUN_TOPE_MS lo fija en ms para todas (pruebas).

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { anotarNotas, comandoVerificacion, fijarEstado, frontmatter, politicaDelPlan } from "../tools/run/plan.mjs";
import { escribirEstado, leerRuns, reconstruir, resumenHecho } from "../tools/run/estado.mjs";
import { correr, correrVigilado, inactividadMs, topeMs } from "../tools/run/process.mjs";
import { MINUTO, configuracion, evaluarPegado } from "../tools/run/pegado.mjs";
import { fingerprintTree } from "../tools/run/tree-fingerprint.mjs";
import { ESQUEMA_VEREDICTO, validarVeredicto } from "../tools/run/verdict.mjs";
import { claveFalloVerificacion, cola, evidenciaDelTicket, promptBuilder, promptRevisor } from "../tools/run/prompts.mjs";
import { ejecutarPuerta, herramientasFaltantes, textoParaBuilder, textoParaRevisor } from "../tools/run/puerta.mjs";
import { crearResolutoresPerfil } from "../tools/run/profiles.mjs";
import { medir, registrar } from "../tools/run/registro.mjs";
import { anteponerInforme, archivosCambiados, diffParaRevisor, escribirRelevo, fotoDelArbol, informeDePrevios, notaDelRetorno } from "../tools/run/relevo.mjs";
import { causaInterrupcion, causaSandbox, clasificar, esperaEntrada } from "../tools/run/clasificar.mjs";
import { MAX_RELANZAMIENTOS, PASO_CUATRO, decidir, diagnostico, historial, pasoTresTexto, ultimasLineas } from "../tools/run/escalera.mjs";
import { decisionesUsadas, handoff } from "../tools/run/handoff.mjs";
import { comandoRegistro, crearComando } from "../tools/run/commands.mjs";
import { conNivelSuperior, nivelSuperiorDe } from "../tools/run/nivel.mjs";
import { aLineaClasica, registrarTermino } from "../tools/run/termination.mjs";
import { anexar, evento, leerEventos } from "../tools/progress/eventos.mjs";
import { escribirResumen, generarResumen } from "../tools/progress/resumen.mjs";
import { casillasDelPlan } from "../observability/progress-watch.mjs";
import { barrer } from "../tools/temporales/barrido.mjs";
import { comandoDelTramo, problemaDeEncadenar, problemaDeSkillEjecutar, segmentosDelPlan, verificarSello } from "../tools/run/preflight.mjs";

const RAIZ_KIT = join(dirname(fileURLToPath(import.meta.url)), "..");
const VIGILANTE = join(RAIZ_KIT, "scripts", "progress-watch.mjs");
// KIT_PROGRESO=0 desactiva la señal, el resumen y el evento de corte; las decisiones no cambian.
const PROGRESO = process.env.KIT_PROGRESO !== "0";
// Detector de builder pegado (KIT_RUN_PEGADO: 0 apagado, observar por defecto, cortar). Ver docs/kit-run.md.
const PEGADO = configuracionPegado(process.env);

// KIT_RUN_PEGADO_ARRANQUE_MS y KIT_RUN_PEGADO_MIN_REP_MS solo para pruebas (como KIT_RUN_TOPE_MS):
// sin ellas, las pruebas de corte tardarían los 5 min del arranque. Los valores por defecto no cambian.
function configuracionPegado(env) {
  const base = configuracion(env);
  const fijo = (valor, defecto) => {
    const n = Number(valor);
    return valor !== undefined && valor !== "" && Number.isFinite(n) && n > 0 ? Math.round(n) : defecto;
  };
  return { ...base, arranqueMs: fijo(env.KIT_RUN_PEGADO_ARRANQUE_MS, base.arranqueMs), minRepMs: fijo(env.KIT_RUN_PEGADO_MIN_REP_MS, base.minRepMs) };
}
const { resolverAgente, resolverCompactacion, resolverRevisorKit, etiquetaRevisor, etiquetaBuilder, comprobarPoliticaClaude } = crearResolutoresPerfil(RAIZ_KIT);
const comando = crearComando({ resolverAgente, resolverRevisorKit, resolverCompactacion });
const HERRAMIENTAS = ["codex", "claude", "pi"];

// Último PAUSED de kit run en el plan: el error que se conserva en el segundo intento de un paso 3.
const ultimoErrorDelPlan = (texto) => texto.split("\n").filter((l) => l.includes("PAUSED (")).at(-1) ?? "";

// Encadenar: el tramo que termina pasa a ser el activo del plan (`segment:`); el resto de la línea no cambia.
function fijarSegmento(planPath, n) {
  const texto = readFileSync(planPath, "utf8");
  writeFileSync(planPath, texto.replace(/^segment: .*$/m, `segment: ${n}`));
}


// Registro de intentos (runs.jsonl). Si no se puede leer, esta corrida cuenta desde cero y avisa.
function lineasRegistro(ruta) {
  try {
    return readFileSync(ruta, "utf8").split("\n");
  } catch (e) {
    if (e.code !== "ENOENT") console.error(`kit-run: el registro ${ruta} no se puede leer (${e.message}); se cuenta desde cero`);
    return [];
  }
}

// Handoff del relanzamiento (D-02): casillas del plan, decisiones usadas, git status, el último error (≤ 40 líneas), el
// diff del intento anterior (git diff HEAD, cortado a 300 líneas por handoff) y, sin error propio, el último bloqueo de progress.jsonl.
function textoHandoff({ planPath, raiz, error }) {
  const texto = readFileSync(planPath, "utf8");
  const archivos = correr({ exe: "git", args: ["status", "--porcelain"] }, null, raiz).stdout ?? "";
  const diff = correr({ exe: "git", args: ["diff", "HEAD"] }, null, raiz).stdout ?? "";
  const bloqueo = leerEventos(join(dirname(planPath), "progress.jsonl")).eventos.filter((e) => e.tipo === "bloqueo").at(-1)?.texto ?? "";
  return handoff({ casillas: casillasDelPlan(planPath).casillas, decisiones: decisionesUsadas(texto), archivos, error: error || bloqueo, diff });
}

function razonDelRetorno(salida) {
  try {
    const valor = JSON.parse(salida.split("\n").find((linea) => linea.trim() !== "")?.trim() ?? "");
    if (!valor || typeof valor !== "object" || Array.isArray(valor) || Object.keys(valor).sort().join(",") !== "note,reason,status,ticket") return null;
    return typeof valor.reason === "string" ? valor.reason : null;
  } catch {
    return null;
  }
}

function uso(mensaje) {
  console.error(`error: ${mensaje}`);
  console.error("uso: node scripts/kit-run.mjs <plan.md> [--herramienta codex|claude|pi] [--root <dir>]");
  process.exit(2);
}

function leerArgs(argv) {
  const a = { plan: null, herramienta: "codex", raiz: process.cwd(), paso: null, sinReintentos: false };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === "--herramienta" || x === "--tool") a.herramienta = argv[++i];
    else if (x === "--root") a.raiz = resolve(argv[++i] ?? "");
    else if (x === "--sin-reintentos" || x === "--no-retries") a.sinReintentos = true;
    else if (x === "--paso") { if (argv[++i] !== "3") uso("--paso solo admite 3 (subir el nivel del builder un tramo)"); a.paso = 3; }
    else if (x.startsWith("--")) uso(`opción desconocida ${x}`);
    else if (a.plan === null) a.plan = x;
    else uso(`sobra el argumento ${x}`);
  }
  if (!a.plan) uso("falta el plan");
  if (!HERRAMIENTAS.includes(a.herramienta)) uso(`herramienta «${a.herramienta}» no existe`);
  if (a.sinReintentos && a.paso === 3) uso("--sin-reintentos no se combina con --paso 3");
  return a;
}

// Señal de progreso: el vigilante corre en proceso aparte mientras el builder trabaja. Todo es best effort:
// si falla, avisa por stderr y kit run decide igual.
function argsVigilante(planPath, herramienta, raiz, desde) {
  return [VIGILANTE, "--plan", planPath, "--herramienta", herramienta, "--raiz", raiz, "--desde", String(desde)];
}

function lanzarVigilante(planPath, herramienta, raiz, desde) {
  if (!PROGRESO) return null;
  const hijo = spawn(process.execPath, argsVigilante(planPath, herramienta, raiz, desde), { stdio: ["ignore", "ignore", "inherit"] });
  // El evento 'error' llega fuera del bucle síncrono de kit run; se escucha para que no tumbe el proceso.
  hijo.on("error", () => {});
  if (hijo.pid === undefined) console.error("progreso: no se pudo lanzar el vigilante; kit run sigue sin señal");
  return hijo;
}

// Un corte por tope lo marca el mensaje de correr («superó el tope de N ms»); no cambia el retorno.
const porTope = (r) => /superó el tope/.test(String(r?.error ?? ""));

// Inactividad del builder (R06b, D-04, D-05): cuenta como actividad un cambio en los bytes de salida, en el tamaño de
// progress.jsonl o en la huella del árbol. Sin cambios durante el umbral, corta: esperando_entrada si la última línea
// parece pregunta, inactividad en otro caso. Se crea por intento, así el reloj arranca con cada builder.
function vigilanteInactividad({ planPath, raiz, umbralMs }) {
  const progreso = join(dirname(planPath), "progress.jsonl");
  const tamanoProgreso = () => { try { return statSync(progreso).size; } catch { return 0; } };
  // La huella del árbol cuesta git status y diff: se mide como mucho cada 30 s, para no retrasar el sondeo de pegado.
  const HUELLA_CADA_MS = 30000;
  let huella = null;
  let huellaEn = -Infinity;
  const huellaDeArbol = () => {
    const ahora = Date.now();
    if (ahora - huellaEn >= HUELLA_CADA_MS) { huella = fingerprintTree(raiz); huellaEn = ahora; }
    return huella;
  };
  let firma = null;
  let desde = Date.now();
  return ({ bytes, cola }) => {
    const nueva = `${bytes}|${tamanoProgreso()}|${huellaDeArbol()}`;
    if (nueva !== firma) { firma = nueva; desde = Date.now(); return { cortar: false }; }
    if (Date.now() - desde < umbralMs) return { cortar: false };
    return { cortar: true, motivo: esperaEntrada(cola) ? "esperando_entrada" : "inactividad" };
  };
}

// Última captura síncrona, antes del resumen. Así no compite con el vigilante asíncrono, ya detenido.
function cerrarProgreso({ planPath, herramienta, raiz, desde, resultado, motivo, corte, nombre }) {
  if (!PROGRESO) return;
  try {
    const r = spawnSync(process.execPath, [...argsVigilante(planPath, herramienta, raiz, desde), "--una-vez"], { stdio: ["ignore", "ignore", "inherit"] });
    if (r.error || r.status !== 0) console.error(`progreso: la captura final falló (${r.error?.message ?? `exit ${r.status}`})`);
    const eventos = leerEventos(join(dirname(planPath), "progress.jsonl")).eventos;
    escribirResumen(join(dirname(planPath), "progress-resumen.md"), eventos, { resultado, motivo, corte, casillas: casillasDelPlan(planPath).casillas, nombre });
  } catch (e) {
    console.error(`progreso: no se pudo cerrar la señal (${e.message})`);
  }
}

// Resumen de progreso para un relanzamiento: se guarda en progress-resumen.md y su texto (truncado) va al builder.
// Best effort: si falla, el relanzamiento sigue sin resumen.
function resumenParaRelanzar(planPath) {
  if (!PROGRESO) return "";
  try {
    const eventos = leerEventos(join(dirname(planPath), "progress.jsonl")).eventos;
    const plan = { resultado: null, motivo: null, corte: false, casillas: casillasDelPlan(planPath).casillas };
    const texto = generarResumen(eventos, plan);
    escribirResumen(join(dirname(planPath), "progress-resumen.md"), eventos, plan);
    return `\n\nProgress summary:\n${texto.slice(0, 3000)}`;
  } catch {
    return "";
  }
}

// Bitácora del builder (R06b, D-09): la salida completa va a changes/<nombre>/builder-<ticket>-<intento>.log.
// Devuelve true si la escribió; si no, avisa por stderr y el registro no guarda la ruta. Nunca lanza.
const COLA_REGISTRO = 1500;
// Mide el tiempo de espera de kit run, que conserva la semántica histórica de builder_ms.
async function medirAsync(fn) {
  const inicio = process.hrtime.bigint();
  const valor = await fn();
  const ms = Number((process.hrtime.bigint() - inicio) / 1000000n);
  return { valor, ms };
}

function escribirBitacora(ruta, c) {
  try {
    writeFileSync(ruta, `${c.stdout ?? ""}${c.stderr ? `\n--- stderr ---\n${c.stderr}` : ""}`);
    return true;
  } catch (e) {
    console.error(`kit-run: no se pudo escribir la bitácora ${ruta} (${e.message})`);
    return false;
  }
}

async function main() {
  const a = leerArgs(process.argv.slice(2));
  barrer(tmpdir());
  const raiz = a.raiz;
  if (a.herramienta === "claude") {
    try { comprobarPoliticaClaude(raiz); } catch (e) { uso(e.message); }
  }
  const planPath = resolve(raiz, a.plan);
  if (!existsSync(planPath)) uso(`no existe el plan ${a.plan}`);
  const planRel = a.plan;
  let texto0 = readFileSync(planPath, "utf8");
  const fm = frontmatter(texto0);
  if (fm.status !== "approved") {
    console.error(`error: el plan está en status «${fm.status ?? "?"}»; solo se ejecuta con «approved»`);
    process.exit(2);
  }
  let tramo = fm.segment;
  const continuidad = fm.continuity === "continuous";
  // R05 (D-01): con `tickets/` junto al plan, el builder recibe solo tickets/ticket-<n>.md (n = segment, o 1). Sin la carpeta, no cambia nada.
  const archivoTicket = `ticket-${tramo ?? 1}.md`;
  const carpetaTickets = join(dirname(planPath), "tickets");
  const ticketRel = existsSync(carpetaTickets) ? join(dirname(planRel), "tickets", archivoTicket) : undefined;
  if (ticketRel !== undefined && !existsSync(join(carpetaTickets, archivoTicket))) {
    console.error(`error: falta ${ticketRel} (la carpeta tickets/ existe junto a ${planRel})`);
    process.exit(2);
  }
  // Encadenar (`encadenar: si`): sus requisitos salen antes de tocar el plan; el tramo final es el de mayor número.
  const encadenar = fm.encadenar === "si";
  const problemaEncadenar = problemaDeEncadenar({ texto: texto0, dir: dirname(planPath), fm });
  if (problemaEncadenar) {
    console.error(`error: ${problemaEncadenar}`);
    process.exit(2);
  }
  const ultimoTramo = encadenar ? Math.max(...segmentosDelPlan(texto0)) : null;
  const verificacion = comandoVerificacion(texto0);
  let pieza = tramo ? `segment=${tramo}; ` : "";
  const veredictoOut = (linea) => console.log(linea);

  // Preflight: si el mapeo no se puede resolver (p. ej. models.json sin el agente o un nivel inválido), sale antes de tocar el plan.
  let revisor, builderModelo, comandoBuilder;
  try {
    // El comando del builder (sin el prompt, con secretos en «***») va al registro de cada intento (D-10).
    comandoBuilder = comandoRegistro(comando("BUILDER", a.herramienta, raiz, ""));
    comando("REVIEWER", a.herramienta, raiz, "");
    revisor = etiquetaRevisor(a.herramienta);
    builderModelo = etiquetaBuilder(a.herramienta);
  } catch (e) {
    uso(e.message);
  }
  // Puerta mecánica: sin las tres herramientas no hay forma de comprobar el resultado; sale antes de tocar el plan.
  const faltan = herramientasFaltantes();
  if (faltan.length) uso(`faltan herramientas de la puerta mecánica en runtime/: ${faltan.join(", ")}`);
  // El procedimiento del builder viaja dentro del prompt: sin su archivo no hay builder útil, así que sale antes de tocar el plan.
  const problemaSkill = problemaDeSkillEjecutar(RAIZ_KIT);
  if (problemaSkill) uso(`falta el procedimiento del builder: ${problemaSkill}`);
  // Sello (approved_hash): si el plan cambió después de aprobarse, no se lanza. Sin sello (planes anteriores), no cambia nada.
  const sello = verificarSello(planPath);
  if (sello.estado === "distinto") {
    console.error(`error: el plan cambió después de sellarse (sellado ${sello.sellado}, ahora ${sello.actual}); muestre el cambio a la persona, obtenga un nuevo sí y corra: node "${RAIZ_KIT}/scripts/kit-preflight.mjs" sellar ${planRel}`);
    process.exit(2);
  }

  // El registro va junto al plan (changes/<nombre>/runs.jsonl). registrar nunca lanza.
  const rutaRegistro = join(dirname(planPath), "runs.jsonl");
  // Escalera (R08, D-01): el historial del tramo (desde el último DONE) decide el punto de partida; dos corridas del builder en total.
  const h = historial(lineasRegistro(rutaRegistro), planRel, tramo ? Number(tramo) : null);
  const politica = politicaDelPlan(texto0);
  // D-05: tope_min es el tiempo total de builder por ticket; el ya gastado sale de runs.jsonl y se suma en cada corrida.
  const topeTicketMs = politica.tope_min * 60000;
  let gastadoMs = h.ms;
  // --paso 3 (D-03): aprobación de la persona para el nivel superior, una sola vez, tras la escalera agotada.
  // No vale con Pi (sin modelo superior) ni tras un paso 3 que ya falló por tarea.
  let pasoTres = a.paso === 3;
  if (pasoTres) {
    if (!(h.usados >= MAX_RELANZAMIENTOS && h.fallasTarea >= 1 && !h.pasoTresTarea)) {
      console.error(`error: --paso 3 solo vale con la escalera de ${planRel} agotada (${h.usados} relanzamientos y ${h.fallasTarea} fallas de tarea en runs.jsonl) y sin paso 3 previo`);
      process.exit(2);
    }
    if (a.herramienta === "pi") {
      console.error("error: --paso 3 no vale con Pi: no hay modelo superior (D-03)");
      process.exit(2);
    }
    let superior = null;
    try { superior = nivelSuperiorDe(RAIZ_KIT); } catch (e) { uso(`no pude leer la configuración del builder (${e.message})`); }
    if (superior === null) {
      console.error("error: el nivel del builder no tiene superior en la escalera; no se sube");
      process.exit(2);
    }
  } else if (h.usados >= MAX_RELANZAMIENTOS && h.fallasTarea >= 1) {
    // Escalera agotada con una falla de tarea: no hay otra corrida sin la aprobación de la persona (paso 3).
    console.error(`error: la escalera de ${planRel} está agotada (${h.usados} relanzamientos en runs.jsonl); no se relanza. ${pasoTresTexto(politica.escalada, a.herramienta)}, o aparta runs.jsonl si el plan se rehízo.`);
    process.exit(2);
  }

  const dir = mkdtempSync(join(tmpdir(), "kit-run-"));
  const schemaPath = join(dir, "veredicto.schema.json");
  writeFileSync(schemaPath, JSON.stringify(ESQUEMA_VEREDICTO));

  let relanzamientos = h.usados;
  let fallasTarea = h.fallasTarea;
  let pasoActual = pasoTres ? 3 : h.paso;
  // El paso 3 cuenta como un relanzamiento más (D-03); su builder corre en el nivel superior (ver más abajo).
  if (pasoTres) relanzamientos++;
  let fallosVerificacion = new Set();
  // Relevo (tramo > 1): el informe de los tramos anteriores va delante del prompt; sin tramos previos no cambia nada.
  const conInforme = (p) => anteponerInforme(p, informeDePrevios(dirname(planPath), tramo, texto0));
  let prompt = conInforme(promptBuilder(planRel, tramo, null, ticketRel));
  if (pasoTres) {
    // Paso 3: conserva el último error del plan y añade el handoff (con el diff del intento anterior).
    const ultimo = ultimoErrorDelPlan(texto0);
    prompt = conInforme(promptBuilder(planRel, tramo, `${ultimo}\n\n${textoHandoff({ planPath, raiz, error: ultimo })}`, ticketRel));
  }
  let final = null;
  // Intento en curso: se completa a medida que corre el builder, la verificación y el revisor.
  let intento = null;
  // Tras cada registro, state.json y handoff.md se reconstruyen desde runs.jsonl (R03).
  const volcarIntento = () => { if (intento !== null) { registrar(rutaRegistro, intento); escribirEstado(planPath, texto0); escribirRelevo(planPath, texto0); intento = null; } };
  // Huella del árbol antes del builder: con la de después da los archivos del intento (no se guarda en runs.jsonl).
  let fotoAntes = null;
  // Intento nuevo: clase null, paso en curso (0 al empezar; un relanzamiento por infraestructura no lo avanza) y resuelto_por null hasta una línea DONE.
  const nuevoIntento = () => ({ ruta: "completa", plan: planRel, tramo: tramo ? Number(tramo) : null, fecha: new Date().toISOString(), herramienta: a.herramienta, comando: comandoBuilder, builder_modelo: builderModelo, builder_log: null, builder_cola: null, builder_ms: null, minutos: null, modelo: null, esfuerzo: null, reason: null, nota: null, archivos: null, intento: relanzamientos + 1, verify_ms: null, revisor_ms: null, resultado: null, motivo_relanzamiento: null, relanzamientos, huella_inicio: fingerprintTree(raiz), huella_fin: null, puerta: null, puerta_ms: null, puerta_a: null, clase: null, senal: null, causa: null, comando_pendiente: null, paso: pasoActual, resuelto_por: null });
  // Falla de tarea (verificación, puerta o revisor): la primera relanza con handoff (paso 1); sin cupo se agota con
  // las opciones del paso 3 (o del paso 4 tras un paso 3). Devuelve true si relanza.
  const fallaTarea = ({ cuerpo, motivoRelanzamiento, motivo, msg, senal }) => {
    fallasTarea++;
    const d = a.sinReintentos ? { accion: "devolver" } : decidir({ clase: "tarea", usados: relanzamientos, limite: MAX_RELANZAMIENTOS, fallasTarea });
    if (d.accion === "relanzar") {
      intento.resultado = "devuelto";
      intento.motivo_relanzamiento = motivoRelanzamiento;
      relanzamientos++;
      pasoActual = d.paso;
      prompt = conInforme(promptBuilder(planRel, tramo, `${cuerpo}${resumenParaRelanzar(planPath)}\n\n${textoHandoff({ planPath, raiz, error: cuerpo })}`, ticketRel));
      return true;
    }
    final = { pausa: true, motivo, msg: a.sinReintentos ? `${msg}; modo sin reintentos: se pausa sin relanzar ni subir de modelo` : `escalera agotada: ${msg}. ${pasoTres ? PASO_CUATRO : pasoTresTexto(politica.escalada, a.herramienta)}`, clase: "tarea", senal };
    return false;
  };
  // Señal de progreso: el log va junto al plan; bloqueo «corte por tope» lo escribe kit run (origen kitrun).
  const rutaProgreso = join(dirname(planPath), "progress.jsonl");
  const bloqueoCorte = (causa = "tope") => { if (PROGRESO) anexar(rutaProgreso, evento("bloqueo", { seg: tramo ?? null, o: "kitrun", texto: `corte por ${causa}` })); };
  let corte = false;
  let inicioPrimera = null;

  try {
    for (;;) {
      volcarIntento();
      // D-05: con el tope_min del ticket gastado no hay otra corrida del builder: PAUSED sin intento nuevo.
      if (gastadoMs >= topeTicketMs) {
        final = { pausa: true, motivo: "tope", msg: `tope de tiempo del ticket agotado (${politica.tope_min} min de builder en tope_min); no hay otra corrida`, clase: "infra", senal: "tope_ticket" };
        break;
      }
      // La duración nueva empieza antes de preparar intento; builder_ms sigue midiendo la llamada histórica.
      const inicioBuilder = process.hrtime.bigint();
      // Relanzamientos previos a este intento: el intento que relanza deja 0 y el siguiente 1.
      intento = nuevoIntento();
      // El builder (execute-plan, paso 3) pone «in progress» al empezar; cada corrida, relanzamientos incluidos, arranca con «approved».
      fijarEstado(planPath, "approved");
      console.error(`kit-run: builder (corrida ${relanzamientos + 1})`);
      const inicioRun = Date.now();
      if (inicioPrimera === null) inicioPrimera = inicioRun;
      const vigilante = lanzarVigilante(planPath, a.herramienta, raiz, inicioRun);
      // Pegado: sin escrituras ni eventos de avance durante el umbral, el builder se corta (cortar) o se registra (observar).
      let pegadoCorte = null;
      const vigilarPegado = () => {
        const r = evaluarPegado(leerEventos(rutaProgreso).eventos, { ahora: Date.now(), inicioMs: inicioRun, config: PEGADO, declarados: PEGADO.largos });
        if (r.estado !== "pegado") return { cortar: false };
        if (PEGADO.modo === "cortar") {
          pegadoCorte = r;
          if (PROGRESO) anexar(rutaProgreso, evento("bloqueo", { seg: tramo ?? null, o: "kitrun", texto: `pegado: ${r.patron}` }));
          return { cortar: true, motivo: r.patron };
        }
        if (intento !== null && intento.pegado === undefined) {
          intento.pegado = { modo: PEGADO.modo, patron: r.patron, detalle: r.detalle, minuto: Math.round((Date.now() - inicioRun) / MINUTO) };
          if (PROGRESO) anexar(rutaProgreso, evento("bloqueo", { seg: tramo ?? null, o: "kitrun", texto: `pegado (observado): ${r.patron}` }));
        }
        return { cortar: false };
      };
      // Inactividad (D-04) se evalúa con cada intento; el pegado sigue su modo. El sondeo es más corto que el umbral.
      const umbralInactividad = inactividadMs();
      const vigilarInactividad = vigilanteInactividad({ planPath, raiz, umbralMs: umbralInactividad });
      const intervaloVigilancia = Math.min(PEGADO.intervaloMs, Math.max(50, Math.floor(umbralInactividad / 3)));
      const vigilarBuilder = (info) => {
        const inactivo = vigilarInactividad(info);
        if (inactivo.cortar || PEGADO.modo === "apagado") return inactivo;
        return vigilarPegado(info);
      };
      // El tope de la corrida es el del builder (25 min o KIT_RUN_TOPE_MS) sin pasar del tiempo que le queda al ticket (D-05).
      const correrBuilder = () => correrVigilado(comando("BUILDER", a.herramienta, raiz), prompt, raiz, {
        elapsedStartNs: inicioBuilder.toString(),
        tope: Math.min(topeMs("BUILDER"), topeTicketMs - gastadoMs),
        intervaloMs: intervaloVigilancia,
        vigilar: vigilarBuilder,
      });
      // Paso 3: el builder corre en el nivel superior. La copia de FLUCASTR_MODELOS vive solo durante esa corrida; el revisor no la ve.
      fotoAntes = fotoDelArbol(raiz);
      const cm = await medirAsync(() => (pasoTres
        ? conNivelSuperior(RAIZ_KIT, async () => {
          intento.builder_modelo = etiquetaBuilder(a.herramienta);
          return correrBuilder();
        })
        : correrBuilder()));
      const c = cm.valor;
      const builderMs = cm.ms;
      vigilante?.kill("SIGTERM");
      // Corte del builder por tope, inactividad o espera de entrada (R06b): queda como causa del intento.
      const causaCorte = causaInterrupcion(c.error);
      if (causaCorte) { corte = true; bloqueoCorte(causaCorte); }
      intento.builder_ms = builderMs;
      intento.minutos = Number.isFinite(c.elapsedMs) ? c.elapsedMs / 60000 : null;
      [intento.modelo, intento.esfuerzo = null] = intento.builder_modelo.split(":");
      intento.reason = razonDelRetorno(c.stdout ?? "");
      intento.nota = notaDelRetorno(c.stdout ?? "");
      const fotoDespues = fotoDelArbol(raiz);
      intento.archivos = fotoAntes && fotoDespues ? archivosCambiados(fotoAntes, fotoDespues) : null;
      gastadoMs += builderMs;
      intento.huella_fin = fingerprintTree(raiz);
      // Bitácora (D-09): la salida completa va al log del intento; el registro guarda solo la cola y la ruta.
      const nombreBitacora = `builder-${tramo ?? 1}-${relanzamientos + 1}.log`;
      if (escribirBitacora(join(dirname(planPath), nombreBitacora), c)) intento.builder_log = join(dirname(planRel), nombreBitacora);
      intento.builder_cola = `${c.stdout ?? ""}${c.stderr ?? ""}`.slice(-COLA_REGISTRO);
      if (pegadoCorte !== null && /^cortado: /.test(String(c.error ?? ""))) {
        final = { pausa: true, motivo: "access", msg: `builder pegado (${pegadoCorte.patron}): ${pegadoCorte.detalle}`, pegado: pegadoCorte, clase: "tarea" };
        break;
      }
      const primera = aLineaClasica(c.stdout.trim()).split("\n")[0] ?? "";
      if (c.error || c.status !== 0) {
        // Proceso muerto: infra se repite con el mismo modelo mientras queden cupos; entorno devuelve a la persona.
        const cl = clasificar({ origen: "builder", status: c.status, error: c.error, salida: ultimasLineas(c.stderr), retorno: primera });
        intento.clase = cl.clase;
        intento.senal = cl.senal;
        // R06c: un fallo del sandbox no se relanza; queda como pendiente de la persona.
        const causaSb = causaSandbox(`${c.error ?? ""}\n${c.stderr ?? ""}`);
        if (causaSb) { intento.causa = causaSb; intento.comando_pendiente = `"${RAIZ_KIT}/scripts/kit" run --root "${raiz}" ${planRel}`; }
        if (!a.sinReintentos && !causaSb && decidir({ clase: cl.clase, usados: relanzamientos, limite: MAX_RELANZAMIENTOS }).accion === "relanzar") {
          intento.resultado = "devuelto";
          intento.motivo_relanzamiento = "infra";
          relanzamientos++;
          continue;
        }
        final = { pausa: true, motivo: "access", msg: `el builder falló (${c.error ?? `exit ${c.status}`}): ${cola(c.stderr)}`, clase: cl.clase, senal: cl.senal, interrumpido: causaCorte };
        break;
      }
      if (primera.startsWith("PAUSED")) {
        const m = primera.match(/motivo=([a-zé]+)/);
        const cl = clasificar({ origen: "builder", status: 0, retorno: primera });
        intento.clase = cl.clase;
        intento.senal = cl.senal;
        // PAUSED motivo=verify del builder es una falla de tarea: entra en la escalera (paso 1, o agotada).
        if (cl.clase === "tarea") {
          if (fallaTarea({ cuerpo: `Builder paused (motivo=verify): ${primera}`, motivoRelanzamiento: "verify", motivo: "verify", msg: primera, senal: cl.senal })) continue;
          break;
        }
        final = { pausa: true, motivo: m ? m[1] : "alcance", msg: primera, clase: cl.clase, senal: cl.senal };
        break;
      }
      if (!primera.startsWith("DONE")) {
        // R07 (D-03): exit 0 sin línea de retorno válida nunca es DONE; es falla de tarea (retorno_invalido, no infra).
        // Relanza con el motivo exacto dentro del cupo; con el cupo gastado queda INVALIDO.
        const msgInvalido = `sin línea de retorno válida (bitácora ${intento.builder_log ?? "no escrita"})`;
        intento.clase = "tarea";
        intento.senal = "retorno_invalido";
        if (!a.sinReintentos && relanzamientos < MAX_RELANZAMIENTOS) {
          intento.resultado = "devuelto";
          intento.motivo_relanzamiento = "retorno_invalido";
          relanzamientos++;
          fallasTarea++;
          pasoActual = 1;
          const motivoTexto = `El builder devolvió «${primera.slice(0, 200) || "(vacío)"}», no la línea DONE, PAUSED o el JSON de una línea. Responde con la línea de retorno como primera línea.`;
          prompt = conInforme(promptBuilder(planRel, tramo, `${motivoTexto}${resumenParaRelanzar(planPath)}\n\n${textoHandoff({ planPath, raiz, error: motivoTexto })}`, ticketRel));
          continue;
        }
        final = { pausa: true, invalido: true, motivo: "access", msg: msgInvalido, clase: "tarea", senal: "retorno_invalido", log: intento.builder_log };
        break;
      }

      console.error("kit-run: verificación");
      // Tramo no final (encadenar): corre su Segment verification; el tramo final corre la Verification completa.
      const tramoNoFinal = encadenar && Number(tramo) !== ultimoTramo;
      // Verificación: el comando del plan (sección ## Verification) en la raíz; KIT_RUN_VERIFY lo reemplaza por un ejecutable.
      const vm = medir(() => {
        if (tramoNoFinal) return correr({ exe: comandoDelTramo({ texto: texto0, dir: dirname(planPath), n: Number(tramo) }) }, null, raiz, true, topeMs("VERIFY"));
        return process.env.KIT_RUN_VERIFY
          ? correr({ exe: process.env.KIT_RUN_VERIFY, args: [] }, null, raiz, false, topeMs("VERIFY"))
          : correr({ exe: verificacion }, null, raiz, true, topeMs("VERIFY"));
      });
      const v = vm.valor;
      if (porTope(v)) { corte = true; bloqueoCorte(); }
      intento.verify_ms = vm.ms;
      if (v.status !== 0 || v.error) {
        // Verificación con entorno no verificable (disco, Docker, tope, etc.): pausa sin relanzar; una tarea sigue el relanzamiento de siempre.
        const cl = clasificar({ origen: "verify", status: v.status, error: v.error, salida: ultimasLineas(v.stdout + v.stderr) });
        intento.clase = cl.clase;
        intento.senal = cl.senal;
        // R06c: el sandbox rechazó la verificación: pausa sin relanzar, con el comando para correr fuera.
        const causaSbVerify = causaSandbox(`${v.error ?? ""}\n${v.stdout ?? ""}\n${v.stderr ?? ""}`);
        if (causaSbVerify) {
          intento.causa = causaSbVerify;
          intento.comando_pendiente = verificacion;
          final = { pausa: true, motivo: "verify", msg: `la verificación falló por el sandbox (${cl.senal}); correrla fuera: ${verificacion}`, clase: "entorno", senal: cl.senal };
          break;
        }
        if (cl.clase !== "tarea") {
          final = { pausa: true, motivo: "verify", msg: `la verificación no es verificable (${cl.senal}): ${cola(v.stdout + v.stderr)}`, clase: cl.clase, senal: cl.senal };
          break;
        }
        const causa = claveFalloVerificacion(v);
        if (continuidad && fallosVerificacion.has(causa)) {
          final = { pausa: true, motivo: "verify", msg: `la verificación repitió la misma causa: ${cola(v.stdout + v.stderr)}`, clase: "tarea", senal: "verify" };
          break;
        }
        fallosVerificacion.add(causa);
        if (fallaTarea({ cuerpo: `Verification failed (exit ${v.status}). Output:\n${cola(v.stdout + v.stderr)}`, motivoRelanzamiento: "verify", motivo: "verify", msg: `verify no pasó tras ${relanzamientos + 1} corridas del builder: ${cola(v.stdout + v.stderr)}`, senal: "verify" })) continue;
        break;
      }

      // La puerta corre sin escribir `done` en el plan: con ticket, kit-close valida DONE con status approved (modo puerta ticket);
      // sin ticket, el builder ya dejó status done y kit-close lo comprueba así. Nunca queda done por la puerta.
      console.error("kit-run: puerta mecánica");
      const pm = medir(() => ejecutarPuerta({ planPath, raiz, tramo, modoTicket: ticketRel !== undefined }));
      const puerta = pm.valor;
      intento.puerta = puerta.estado;
      intento.puerta_ms = pm.ms;
      // Evidencia por A# (comando, cola, exit y huella) de la puerta, verde o roja (A1, A4).
      intento.puerta_a = puerta.filasA;
      if (puerta.bloquea) {
        intento.clase = "tarea";
        intento.senal = "puerta";
        if (fallaTarea({ cuerpo: textoParaBuilder(puerta), motivoRelanzamiento: "puerta", motivo: puerta.motivo, msg: `la puerta mecánica no pasó tras ${relanzamientos + 1} corridas del builder: ${puerta.lista.join("; ")}`, senal: "puerta" })) continue;
        break;
      }

      if (tramoNoFinal) {
        // Tramo no final (encadenar): queda DONE en el registro (la puerta del siguiente lo exige en state.json) y el siguiente
        // arranca en un builder nuevo, con cupos y tope propios. El revisor corre solo al final.
        intento.resultado = "DONE";
        intento.resuelto_por = intento.paso;
        registrarTermino(rutaRegistro, intento, "DONE", {});
        intento = null;
        escribirEstado(planPath, texto0);
        escribirRelevo(planPath, texto0);
        const siguiente = Number(tramo) + 1;
        fijarSegmento(planPath, siguiente);
        tramo = String(siguiente);
        pieza = `segment=${tramo}; `;
        texto0 = readFileSync(planPath, "utf8");
        // El sello se verifica antes de lanzar el tramo siguiente (A5): si el plan cambió, no hay builder; queda partial con segment: N+1.
        const selloSiguiente = verificarSello(planPath);
        if (selloSiguiente.estado === "distinto") {
          final = { pausa: true, motivo: "sello", msg: `el plan cambió después de sellarse antes del tramo ${tramo} (sellado ${selloSiguiente.sellado}, ahora ${selloSiguiente.actual}); mostrar el cambio a la persona y volver a sellar`, clase: "decision", senal: "sello" };
          break;
        }
        fijarEstado(planPath, "approved");
        console.error(`kit-run: tramo ${tramo} (builder nuevo)`);
        relanzamientos = 0;
        fallasTarea = 0;
        // `--paso 3` vale solo para el tramo pedido: el siguiente arranca en el nivel normal y con paso 0 (A4).
        pasoTres = false;
        pasoActual = 0;
        gastadoMs = 0;
        fallosVerificacion = new Set();
        prompt = conInforme(promptBuilder(planRel, tramo, null, ticketRel));
        continue;
      }

      console.error("kit-run: revisión (solo lectura)");
      const diff = correr({ exe: "git", args: ["diff", "HEAD"] }, null, raiz).stdout;
      const antes = fingerprintTree(raiz);
      // decisions.md junto al plan (solo si existe): el revisor lo cita por ID.
      const decisionesRel = existsSync(join(dirname(planPath), "decisions.md")) ? join(dirname(planRel), "decisions.md") : undefined;
      // Con ticket, el revisor lee la evidencia que escribió el builder en tickets/ (D-14).
      const evidenciaRel = ticketRel ? evidenciaDelTicket(ticketRel) : undefined;
      // Revisor en solo lectura. Si muere por infraestructura se repite solo el revisor, con el mismo modelo y el contador compartido (D3); no se relanza al builder.
      const revisar = () => {
        for (;;) {
          const rm = medir(() => correr(comando("REVIEWER", a.herramienta, raiz, schemaPath), promptRevisor(planRel, diffParaRevisor(diff, { encadenar }), ESQUEMA_VEREDICTO, textoParaRevisor(puerta), decisionesRel, evidenciaRel), raiz, false, topeMs("REVIEWER")));
          const r = rm.valor;
          if (porTope(r)) { corte = true; bloqueoCorte(); }
          intento.revisor_ms = rm.ms;
          if (fingerprintTree(raiz) !== antes) return { r, modificado: true };
          if (!r.error && r.status === 0) return { r, modificado: false };
          const cl = clasificar({ origen: "revisor", status: r.status, error: r.error, salida: ultimasLineas(r.stderr) });
          intento.clase = cl.clase;
          intento.senal = cl.senal;
          if (a.sinReintentos || decidir({ clase: cl.clase, usados: relanzamientos, limite: MAX_RELANZAMIENTOS }).accion !== "relanzar") return { r, modificado: false, clase: cl.clase, senal: cl.senal };
          intento.resultado = "devuelto";
          intento.motivo_relanzamiento = "infra";
          volcarIntento();
          relanzamientos++;
          intento = { ...nuevoIntento(), huella_fin: fingerprintTree(raiz) };
        }
      };
      const rv = revisar();
      const r = rv.r;
      if (rv.modificado) { final = { pausa: true, motivo: "access", msg: "el revisor modificó el árbol de trabajo; se rechaza su veredicto", clase: "entorno", senal: "arbol_modificado" }; break; }
      if (rv.clase) { final = { pausa: true, motivo: "access", msg: `el revisor falló (${r.error ?? `exit ${r.status}`})`, clase: rv.clase, senal: rv.senal }; break; }
      const val = validarVeredicto(r.stdout);
      if (!val.ok) { final = { pausa: true, motivo: "verify", msg: `veredicto del revisor inválido (${val.error}): ${cola(r.stdout)}`, clase: "entorno", senal: "veredicto_invalido" }; break; }
      const dv = val.datos;
      if (dv.veredicto === "APPROVED") { intento.resultado = "DONE"; final = { aprobado: true, menores: dv.menores }; break; }
      if (dv.veredicto === "PAUSED") { final = { pausa: true, motivo: "design", msg: `el revisor pide pausa: ${JSON.stringify(dv.defectos)}`, clase: "decision", senal: "motivo=design" }; break; }
      intento.clase = "tarea";
      intento.senal = "RETURNED";
      if (fallaTarea({ cuerpo: `The review returned these defects:\n${JSON.stringify(dv.defectos, null, 2)}`, motivoRelanzamiento: "revisor", motivo: "design", msg: `revisión devuelta tras ${relanzamientos + 1} corridas: ${JSON.stringify(dv.defectos)}`, senal: "RETURNED" })) continue;
      break;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // El último intento no se relanza: su resultado es DONE si se aprobó, o PAUSED en otro caso.
  if (intento !== null) {
    intento.resultado = final.aprobado ? "DONE" : "PAUSED";
    intento.clase = final.aprobado ? null : (final.clase ?? null);
    intento.senal = final.aprobado ? null : (final.senal ?? null);
    intento.resuelto_por = final.aprobado ? intento.paso : null;
  }
  // El «hecho» sale de state.json (R03): el intento final cuenta aunque aún no esté en runs.jsonl.
  const { hechos, total } = resumenHecho(reconstruir([...leerRuns(dirname(planPath)), ...(intento !== null ? [intento] : [])]), texto0);
  if (intento !== null) {
    const siguiente = casillasDelPlan(planPath).casillas.find((c) => !c.marcada)?.texto ?? "ninguna";
    // Un intento final cortado por tope, inactividad o espera de entrada termina como INTERRUMPIDO (D-06); el resto, como antes.
    registrarTermino(rutaRegistro, intento, final.interrumpido ? "INTERRUMPIDO" : final.invalido ? "INVALIDO" : intento.resultado, {
      motivo: final.aprobado ? undefined : final.motivo,
      hecho: `${hechos}/${total}`,
      siguiente: final.aprobado ? undefined : siguiente,
      no_intentado: final.aprobado ? undefined : final.msg,
      detalle: final.interrumpido ? `causa=${final.interrumpido}` : final.invalido ? `retorno_invalido; log=${final.log ?? "no escrita"}` : undefined,
    });
    intento = null;
  }
  escribirEstado(planPath, texto0);
  escribirRelevo(planPath, texto0);
  cerrarProgreso({ planPath, herramienta: a.herramienta, raiz, desde: inicioPrimera ?? Date.now(), resultado: final.aprobado ? "DONE" : "PAUSED", motivo: final.motivo, corte: corte && !final.aprobado, nombre: planRel });
  // Corte por pegado: nota con lo hecho, la primera casilla pendiente y la causa. Las casillas no se tocan.
  if (final.pegado) {
    const pendiente = casillasDelPlan(planPath).casillas.find((c) => !c.marcada)?.texto ?? "ninguna";
    anotarNotas(planPath, `builder pegado (${final.pegado.patron}); hecho=${hechos}/${total}; falta=${pendiente}; causa=${final.pegado.detalle}. No se relanzó; revisar el plan antes de reanudar.`);
  }
  if (final.aprobado) {
    fijarEstado(planPath, "done");
    // Menores (R01): se anotan con APPROVED y no relanzan al builder.
    const menores = final.menores?.length ? ` menores=${JSON.stringify(final.menores).slice(0, 600)}.` : "";
    anotarNotas(planPath, `revisión APPROVED tras ${relanzamientos + 1} corrida(s) del builder; verify pasó; revisor=${revisor}.${menores}`);
    veredictoOut(`DONE: plan=${planRel}; ${pieza}verify=pasa`);
    process.exit(0);
  }
  fijarEstado(planPath, "partial");
  if (final.invalido) anotarNotas(planPath, `INVALIDO: ${final.msg}; revisar la bitácora antes de relanzar.`);
  else anotarNotas(planPath, `PAUSED (${final.motivo}): ${final.msg.replace(/\n/g, " ").slice(0, 600)}; revisor=${revisor}.`);
  // Entorno, plan, decisión o infraestructura agotada: diagnóstico de una línea; las tareas no lo llevan (la escalera ya dice qué sigue).
  if (final.clase && final.clase !== "tarea") anotarNotas(planPath, diagnostico({ clase: final.clase, senal: final.senal }));
  if (final.invalido) {
    veredictoOut(`INVALIDO: plan=${planRel}; ${pieza}detalle=retorno_invalido; log=${final.log ?? "no escrita"}`);
    process.exit(1);
  }
  veredictoOut(`PAUSED: plan=${planRel}; ${pieza}motivo=${final.motivo}; hecho=${hechos}/${total}; siguiente=revisar la nota de kit run en el plan; no_intentado=${final.msg.replace(/\n/g, " ").slice(0, 300)}`);
  process.exit(1);
}

await main();
