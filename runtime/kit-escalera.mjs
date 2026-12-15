// Escalera de recuperación para el flujo por subagente (A8 de changes/escalera-recuperacion/plan.md). El planner pasa el
// retorno o el error de un subagente builder; el comando imprime clase, acción y paso, y registra el intento en
// changes/<nombre>/runs.jsonl. No lanza procesos de modelos: reutiliza las funciones de tools/run/ que usa kit run.
// uso: node scripts/kit-escalera.mjs <plan.md> (--salida <archivo> | --resuelto --revision-aprobada | --rectificar <fecha-ISO-UTC-completa>) [--paso 3] [--herramienta claude|pi|codex] [--raiz <dir>]
// Con --salida y DONE corre la puerta mecánica (kit-check, kit-scope, kit-close): verde registra «puerta» con la evidencia por A#
// y no cierra (el cierre es --resuelto); roja es una falla de tarea con la lista exacta.
// Salida: 0 con acción; 2 por uso o por una combinación no permitida.
// Dos intentos fallidos por tarea agotan la escalera (R08, D-01 y D-03): sale el paso 3 (la persona aprueba --paso 3 o elige
// una opción, según `escalada`) y, tras un paso 3 que falla por tarea, el paso 4 (partial). Con Pi no hay modelo superior.

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { frontmatter, politicaDelPlan } from "../tools/run/plan.mjs";
import { correr } from "../tools/run/process.mjs";
import { registrar } from "../tools/run/registro.mjs";
import { escribirEstado } from "../tools/run/estado.mjs";
import { clasificar } from "../tools/run/clasificar.mjs";
import { MAX_RELANZAMIENTOS, PASO_CUATRO, decidir, diagnostico, historial, pasoTresTexto, ultimasLineas } from "../tools/run/escalera.mjs";
import { decisionesUsadas, handoff } from "../tools/run/handoff.mjs";
import { ejecutarPuerta, textoParaBuilder } from "../tools/run/puerta.mjs";
import { aLineaClasica } from "../tools/run/termination.mjs";
import { casillasDelPlan } from "../observability/progress-watch.mjs";

const RAIZ_KIT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HERRAMIENTAS = ["codex", "claude", "pi"];
const USO = "uso: node scripts/kit-escalera.mjs <plan.md> (--salida <archivo> | --resuelto --revision-aprobada | --rectificar <fecha-ISO-UTC-completa>) [--segment <N>] [--paso 3] [--herramienta claude|pi|codex] [--raiz <dir>]";
// Motivo de relanzamiento en el vocabulario del informe (MOTIVOS de observability/runs-report/informe.mjs): infra,
// revisor (devolución del revisor) o verify (falla de tarea). La señal (`senal`) se guarda aparte y no cambia.
const motivoDeRelanzamiento = (clas) => (clas.clase === "infra" ? "infra" : clas.senal === "RETURNED" ? "revisor" : clas.clase === "tarea" ? "verify" : null);
// Paso 3 (y su cierre con --resuelto --revision-aprobada --paso 3): escalera agotada y sin un paso 3 previo con falla de tarea.
const pasoTresPermitido = (h) => h.usados >= MAX_RELANZAMIENTOS && h.fallasTarea >= 1 && !h.pasoTresTarea;
const mensajePasoTres = (plan, h) => `--paso 3 solo vale con la escalera de ${plan} agotada (${h.usados} relanzamientos y ${h.fallasTarea} fallas de tarea en runs.jsonl) y sin paso 3 previo con tarea`;

function fallar(mensaje, { conUso = false } = {}) {
  console.error(`error: ${mensaje}`);
  if (conUso) console.error(USO);
  process.exit(2);
}

function leerArgs(argv) {
  const a = { plan: null, salida: null, resuelto: false, revisionAprobada: false, rectificar: null, segment: null, paso: null, herramienta: "codex", raiz: process.cwd() };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === "--salida") a.salida = argv[++i] ?? "";
    else if (x === "--resuelto") a.resuelto = true;
    else if (x === "--revision-aprobada") a.revisionAprobada = true;
    else if (x === "--rectificar") a.rectificar = argv[++i] ?? "";
    else if (x === "--segment") {
      const v = argv[++i] ?? "";
      if (a.segment !== null) fallar("--segment no se repite", { conUso: true });
      if (!/^\d+$/.test(v) || !Number.isSafeInteger(Number(v)) || Number(v) < 1) fallar("--segment espera un entero positivo", { conUso: true });
      a.segment = Number(v);
    }
    else if (x === "--paso") {
      const v = argv[++i];
      if (v !== "3") fallar("--paso solo admite 3 (nivel superior del builder)", { conUso: true });
      a.paso = Number(v);
    }
    else if (x === "--herramienta") a.herramienta = argv[++i];
    else if (x === "--raiz") a.raiz = resolve(argv[++i] ?? "");
    else if (x.startsWith("--")) fallar(`opción desconocida ${x}`, { conUso: true });
    else if (a.plan === null) a.plan = x;
    else fallar(`sobra el argumento ${x}`, { conUso: true });
  }
  if (!a.plan) fallar("falta el plan", { conUso: true });
  const modos = Number(a.salida !== null) + Number(a.resuelto) + Number(a.rectificar !== null);
  if (modos !== 1) fallar("indica exactamente --salida, --resuelto o --rectificar", { conUso: true });
  if (a.resuelto && !a.revisionAprobada) fallar("--resuelto requiere --revision-aprobada (declaración de quien ejecuta)", { conUso: true });
  if (a.revisionAprobada && !a.resuelto) fallar("--revision-aprobada solo vale con --resuelto", { conUso: true });
  if (a.rectificar !== null && (a.paso !== null || a.revisionAprobada || a.segment !== null)) fallar("--rectificar no se combina con --paso, --revision-aprobada ni --segment", { conUso: true });
  if (a.segment !== null && (!a.resuelto || !a.revisionAprobada || a.paso !== null)) fallar("--segment solo vale con --resuelto --revision-aprobada y sin --paso", { conUso: true });
  if (a.rectificar !== null && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(a.rectificar) || Number.isNaN(Date.parse(a.rectificar)) || new Date(a.rectificar).toISOString() !== a.rectificar)) fallar("--rectificar espera una fecha ISO UTC completa (YYYY-MM-DDTHH:mm:ss.sssZ)", { conUso: true });
  if (!HERRAMIENTAS.includes(a.herramienta)) fallar(`herramienta «${a.herramienta}» no existe`, { conUso: true });
  if (a.paso === 3 && a.herramienta === "pi") fallar("--paso 3 no vale con Pi (sin modelo superior)", { conUso: true });
  return a;
}

// Registro de intentos (runs.jsonl). Si no se puede leer, se cuenta desde cero y se avisa.
function lineasRegistro(ruta) {
  try {
    return readFileSync(ruta, "utf8").split("\n");
  } catch (e) {
    if (e.code !== "ENOENT") console.error(`kit-escalera: el registro ${ruta} no se puede leer (${e.message}); se cuenta desde cero`);
    return [];
  }
}

// Archivos cambiados (git status) para el handoff; sin git, texto vacío.
function archivosTocados(raiz) {
  return correr({ exe: "git", args: ["status", "--porcelain"] }, null, raiz).stdout ?? "";
}

// Diff del intento (git diff HEAD) para el handoff del relanzamiento (D-02); sin git, texto vacío.
function diffDelIntento(raiz) {
  return correr({ exe: "git", args: ["diff", "HEAD"] }, null, raiz).stdout ?? "";
}

async function main() {
  const a = leerArgs(process.argv.slice(2));
  const planPath = resolve(a.raiz, a.plan);
  if (!existsSync(planPath)) fallar(`no existe el plan ${a.plan}`);
  const texto = readFileSync(planPath, "utf8");
  const tramo = frontmatter(texto).segment;
  const numTramo = tramo ? Number(tramo) : null;
  const politica = politicaDelPlan(texto);
  const ruta = join(dirname(planPath), "runs.jsonl");
  const registroLineas = lineasRegistro(ruta);
  const h = historial(registroLineas, a.plan, numTramo);
  if (a.segment !== null) {
    if (!Number.isSafeInteger(numTramo) || a.segment >= numTramo) fallar(`--segment ${a.segment} debe ser anterior al tramo activo ${numTramo ?? "desconocido"}`);
    const registros = [];
    for (const linea of registroLineas) {
      if (!linea.trim()) continue;
      let r;
      try { r = JSON.parse(linea); } catch { fallar(`--segment no puede validar el registro corrupto de ${a.plan}`); }
      if (r?.plan === a.plan && (r.tramo ?? 1) === a.segment) registros.push(r);
    }
    const rectificadas = new Set(registros.filter((r) => r.resultado === "RECTIFICACION").map((r) => r.rectifica_fecha));
    if (registros.some((r) => r.resultado === "DONE" && !rectificadas.has(r.fecha))) fallar(`--segment ${a.segment} ya tiene un cierre DONE vigente`);
    const indiceTerminacion = registros.findLastIndex((r) => r.resultado == null && r.terminacion?.resultado === "DONE");
    if (indiceTerminacion < 0) fallar(`--segment ${a.segment} no tiene una terminación DONE declarada`);
    if (indiceTerminacion !== registros.length - 1) fallar(`--segment ${a.segment} tiene eventos posteriores que contradicen la terminación DONE`);
  }
  // D-05: tope_min es el tiempo de builder del ticket; gastado, no hay otro relanzamiento ni paso 3.
  const sinTiempo = h.ms >= politica.tope_min * 60000;
  if (a.rectificar !== null) {
    const filas = [];
    for (const linea of registroLineas) { try { const r = JSON.parse(linea); if (r?.plan === a.plan && (r.tramo ?? null) === (numTramo ?? null)) filas.push(r); } catch {} }
    const rectificadas = new Set(filas.filter((r) => r.resultado === "RECTIFICACION").map((r) => r.rectifica_fecha));
    const candidatos = filas.filter((r) => r.resultado === "DONE" && r.fecha === a.rectificar);
    if (candidatos.length !== 1) fallar(candidatos.length ? `--rectificar ${a.rectificar} es ambiguo: hay más de un cierre DONE` : `no hay un cierre DONE del plan y tramo para ${a.rectificar}`);
    const objetivo = candidatos[0];
    if (rectificadas.has(objetivo.fecha)) fallar(`el cierre DONE ${objetivo.fecha} ya está rectificado`);
    const cierresActivos = filas.filter((r) => r.resultado === "DONE" && !rectificadas.has(r.fecha));
    if (cierresActivos.at(-1)?.fecha !== objetivo.fecha) fallar(`el cierre ${objetivo.fecha} no es el último cierre DONE no rectificado`);
    const evento = { ruta: "completa", plan: a.plan, tramo: numTramo, fecha: new Date().toISOString(), resultado: "RECTIFICACION", rectifica_fecha: objetivo.fecha };
    appendFileSync(ruta, `${JSON.stringify(evento)}\n`, { encoding: "utf8", flag: "a" });
    escribirEstado(planPath);
    console.log(`accion=rectificada; rectifica_fecha=${objetivo.fecha}`);
    return;
  }
  const historiaRegistro = a.segment === null ? h : historial(registroLineas, a.plan, a.segment);
  const pasoRegistro = a.segment === null || registroLineas.some((linea) => {
    try {
      const r = JSON.parse(linea);
      return r?.plan === a.plan && (r.tramo ?? 1) === a.segment && r.paso != null && Number.isFinite(Number(r.paso));
    } catch { return false; }
  }) ? historiaRegistro.paso : null;
  const base = (campos) => ({
    ruta: "completa",
    plan: a.plan, tramo: a.segment ?? numTramo, fecha: new Date().toISOString(), herramienta: a.herramienta, builder_modelo: null,
    builder_ms: null, verify_ms: null, revisor_ms: null, resultado: null, motivo_relanzamiento: null, relanzamientos: historiaRegistro.usados,
    huella_inicio: null, huella_fin: null, puerta: null, puerta_ms: null, puerta_a: null, clase: null, paso: pasoRegistro, resuelto_por: null, senal: null,
    ...campos,
  });
  // Cada registro deja state.json y handoff.md reconstruidos desde runs.jsonl (R03).
  const registrarEstado = (registro) => {
    const ok = registrar(ruta, registro);
    escribirEstado(planPath);
    return ok;
  };

  // --resuelto: la persona (o el planner tras revisar) confirma que el tramo está resuelto. Sin --paso, el paso que lo resolvió
  // es el mayor del tramo; con --paso 3 (DONE del paso 3) es ese paso, con las mismas condiciones.
  if (a.resuelto) {
    if (a.paso === 3 && !pasoTresPermitido(h)) fallar(mensajePasoTres(a.plan, h));
    const resueltoPor = a.paso ?? pasoRegistro;
    const ok = registrarEstado(base({ resultado: "DONE", paso: resueltoPor, resuelto_por: resueltoPor }));
    console.log(`accion=resuelto; resuelto_por=${resueltoPor}`);
    process.exit(ok ? 0 : 1);
  }

  let salida;
  try {
    salida = readFileSync(resolve(a.salida), "utf8");
  } catch (e) {
    fallar(`no se puede leer ${a.salida} (${e.message})`);
  }
  // Un retorno JSON válido cuenta como su línea clásica; uno inválido no se toma por retorno.
  const retorno = aLineaClasica(salida.split("\n").map((l) => l.trim()).find((l) => /^(DONE|PAUSED)\b/.test(l) || aLineaClasica(l) !== l) ?? "");
  // DONE: la puerta mecánica corre aquí (es la entrada del flujo por subagente). Verde: evidencia por A# y sin cierre.
  // Roja: falla de tarea con la lista exacta, por la misma escalera que un PAUSED de tarea.
  let puertaA = null;
  let textoError = salida;
  let clas;
  if (retorno.startsWith("DONE")) {
    const pm = ejecutarPuerta({ planPath, raiz: a.raiz, tramo: numTramo });
    puertaA = pm.filasA;
    if (!pm.bloquea) {
      const okPuerta = registrarEstado(base({ resultado: "puerta", puerta: pm.estado, puerta_a: puertaA, paso: null, relanzamientos: null }));
      console.log(`accion=puerta; estado=${pm.estado}`);
      process.exit(okPuerta ? 0 : 1);
    }
    clas = { clase: "tarea", senal: "puerta" };
    textoError = textoParaBuilder(pm);
  } else {
    // Sin DONE ni PAUSED el texto cuenta como proceso muerto (clasificar lo lee con status 1).
    clas = clasificar({ origen: "builder", status: retorno ? 0 : 1, retorno, salida: ultimasLineas(salida) });
  }

  // --paso 3 (aprobado por la persona): solo con la escalera agotada, sin un paso 3 previo con falla de tarea y con tiempo.
  const pasoTres = a.paso === 3;
  if (pasoTres && !pasoTresPermitido(h)) fallar(mensajePasoTres(a.plan, h));
  if (pasoTres && sinTiempo) fallar(`--paso 3 no cabe en tope_min (${politica.tope_min} min de builder por ticket, ya gastados)`);

  const fallasTarea = h.fallasTarea + (clas.clase === "tarea" ? 1 : 0);
  const d = sinTiempo ? { accion: "devolver" } : decidir({ clase: clas.clase, usados: h.usados, limite: MAX_RELANZAMIENTOS, fallasTarea });
  const relanza = !pasoTres && d.accion === "relanzar";
  const paso = pasoTres ? 3 : relanza ? (d.paso ?? 0) : h.paso;
  // Relanzar y el paso 3 cuentan como un relanzamiento más (D-01 y D-03).
  const usados = h.usados + (relanza || pasoTres ? 1 : 0);
  const ok = registrarEstado(base({
    resultado: relanza ? "devuelto" : "PAUSED",
    clase: clas.clase,
    paso,
    relanzamientos: usados,
    motivo_relanzamiento: relanza ? (clas.senal === "puerta" ? "puerta" : motivoDeRelanzamiento(clas)) : null,
    senal: clas.senal,
    puerta: puertaA ? "falla" : null,
    puerta_a: puertaA,
  }));

  const lineas = [`clase=${clas.clase}; accion=${relanza ? "relanzar" : "devolver"}; paso=${paso}`];
  if (relanza && clas.clase === "tarea") {
    lineas.push(handoff({ casillas: casillasDelPlan(planPath).casillas, decisiones: decisionesUsadas(texto), archivos: archivosTocados(a.raiz), error: textoError, diff: diffDelIntento(a.raiz) }));
  }
  if (!relanza && clas.clase !== "tarea") lineas.push(diagnostico({ clase: clas.clase, senal: clas.senal }));
  // Escalera agotada por tarea: el paso 3 (por la `escalada` del plan) o, tras un paso 3 que falló por tarea, el paso 4.
  if (!relanza && clas.clase === "tarea") lineas.push(pasoTres || h.pasoTresTarea ? PASO_CUATRO : pasoTresTexto(politica.escalada, a.herramienta));
  if (!relanza && sinTiempo) lineas.push(`tope_min del ticket gastado (${politica.tope_min} min de builder): sin otro relanzamiento`);
  for (const l of lineas) console.log(l);
  if (!ok) process.exit(1);
}

await main();
