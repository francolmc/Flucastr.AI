// Escalera de recuperación para el flujo por subagente (A8 de changes/escalera-recuperacion/plan.md). El planner pasa el
// retorno o el error de un subagente builder; el comando imprime clase, acción y paso, y registra el intento en
// changes/<nombre>/runs.jsonl. No lanza procesos de modelos: reutiliza las funciones de tools/run/ que usa kit run.
// uso: node scripts/kit-escalera.mjs <plan.md> (--salida <archivo> | --resuelto --revision-aprobada | --rectificar <fecha-ISO-UTC-completa>) [--paso 3|4] [--herramienta claude|pi|codex]
//      [--tokens entrada,caché,salida] [--raiz <dir>]
// Con --salida y DONE corre la puerta mecánica (kit-check, kit-scope, kit-close): verde registra «puerta» con la evidencia por A#
// y no cierra (el cierre es --resuelto); roja es una falla de tarea con la lista exacta.
// Salida: 0 con acción; 2 por uso o por una combinación no permitida.
// El paso 3 (propuesta o --paso 3) exige antes el diagnóstico de capacidad en el plan: «Diagnóstico de capacidad (tramo N): 1) …; 2) …; 3) …; 4) …; 5) …».

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { frontmatter } from "../tools/run/plan.mjs";
import { correr } from "../tools/run/process.mjs";
import { registrar } from "../tools/run/registro.mjs";
import { escribirEstado } from "../tools/run/estado.mjs";
import { clasificar } from "../tools/run/clasificar.mjs";
import { CABECERA_DIAGNOSTICO, MAX_CONSEJO, MAX_DIAGNOSTICO, MAX_RELANZAMIENTOS, PREGUNTAS_CAPACIDAD, consejoDelPlan, decidir, diagnostico, diagnosticoDelPlan, historial, ultimasLineas } from "../tools/run/escalera.mjs";
import { decisionesUsadas, handoff } from "../tools/run/handoff.mjs";
import { conNivelSuperior } from "../tools/run/nivel.mjs";
import { leerTokens, notaPaso4 } from "../tools/run/estimar.mjs";
import { ejecutarPuerta, textoParaBuilder } from "../tools/run/puerta.mjs";
import { aLineaClasica } from "../tools/run/termination.mjs";
import { crearResolucionModelos } from "../tools/model-resolution/models.mjs";
import { casillasDelPlan } from "../observability/progress-watch.mjs";

const RAIZ_KIT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HERRAMIENTAS = ["codex", "claude", "pi"];
// Herramienta → perfil de models.json (igual que kit run).
const MODELO_HERRAMIENTA = { codex: "codex", claude: "claude-code", pi: "pi" };
const MODELOS = crearResolucionModelos(RAIZ_KIT);
const USO = "uso: node scripts/kit-escalera.mjs <plan.md> (--salida <archivo> | --resuelto --revision-aprobada | --rectificar <fecha-ISO-UTC-completa>) [--paso 3|4] [--herramienta claude|pi|codex] [--tokens entrada,caché,salida] [--raiz <dir>]";
// Paso 3 (y su cierre con --resuelto --revision-aprobada --paso 3): escalera agotada y sin un paso 3 previo con falla de tarea.
// Motivo de relanzamiento en el vocabulario del informe (MOTIVOS de observability/runs-report/informe.mjs): infra,
// revisor (devolución del revisor) o verify (falla de tarea). La señal (`senal`) se guarda aparte y no cambia.
const motivoDeRelanzamiento = (clas) => (clas.clase === "infra" ? "infra" : clas.senal === "RETURNED" ? "revisor" : clas.clase === "tarea" ? "verify" : null);
const pasoTresPermitido = (h) => h.usados >= MAX_RELANZAMIENTOS && h.fallasTarea >= 1 && !h.pasoTresTarea;
const mensajePasoTres = (plan, h) => `--paso 3 solo vale con la escalera de ${plan} agotada (${h.usados} relanzamientos y ${h.fallasTarea} fallas de tarea en runs.jsonl) y sin paso 3 previo con tarea`;
// Sin diagnóstico no hay intento que registrar (como el consejo): se imprimen las preguntas y el planner vuelve a llamar.
function lineasDiagnostico(tramo, paso) {
  return [
    `clase=tarea; accion=diagnostico; paso=${paso}`,
    `Antes de proponer el paso 3, responde las cinco preguntas en el plan como «${CABECERA_DIAGNOSTICO(tramo)}» (una línea, ≤ ${MAX_DIAGNOSTICO} caracteres) y vuelve a llamar con el mismo --salida. Sin registro hasta entonces.`,
    ...PREGUNTAS_CAPACIDAD.map((p, i) => `${i + 1}) ${p}`),
  ];
}

function fallar(mensaje, { conUso = false } = {}) {
  console.error(`error: ${mensaje}`);
  if (conUso) console.error(USO);
  process.exit(2);
}

function leerArgs(argv) {
  const a = { plan: null, salida: null, resuelto: false, revisionAprobada: false, rectificar: null, paso: null, herramienta: "codex", tokens: null, raiz: RAIZ_KIT };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x === "--salida") a.salida = argv[++i] ?? "";
    else if (x === "--resuelto") a.resuelto = true;
    else if (x === "--revision-aprobada") a.revisionAprobada = true;
    else if (x === "--rectificar") a.rectificar = argv[++i] ?? "";
    else if (x === "--paso") {
      const v = argv[++i];
      if (v !== "3" && v !== "4") fallar("--paso solo admite 3 (nivel superior del builder) o 4 (relevo, con --resuelto)", { conUso: true });
      a.paso = Number(v);
    }
    else if (x === "--herramienta") a.herramienta = argv[++i];
    else if (x === "--tokens") a.tokens = argv[++i] ?? "";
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
  if (a.rectificar !== null && (a.paso !== null || a.revisionAprobada || a.tokens !== null)) fallar("--rectificar no se combina con --paso, --revision-aprobada ni --tokens", { conUso: true });
  if (a.rectificar !== null && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(a.rectificar) || Number.isNaN(Date.parse(a.rectificar)) || new Date(a.rectificar).toISOString() !== a.rectificar)) fallar("--rectificar espera una fecha ISO UTC completa (YYYY-MM-DDTHH:mm:ss.sssZ)", { conUso: true });
  if (!a.resuelto && a.paso === 4) fallar("--paso 4 solo vale con --resuelto (relevo que termina DONE)", { conUso: true });
  if (!HERRAMIENTAS.includes(a.herramienta)) fallar(`herramienta «${a.herramienta}» no existe`, { conUso: true });
  if (a.tokens !== null) {
    const t = leerTokens(a.tokens);
    if (t === null) fallar("--tokens espera entrada,caché,salida: tres enteros ≥ 0", { conUso: true });
    a.tokens = t;
  }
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

// Tarifas de scripts/rates.json del kit; sin archivo legible no hay ninguna: la nota dice «sin tarifa».
function tarifasDelKit() {
  try { return JSON.parse(readFileSync(join(RAIZ_KIT, "scripts", "rates.json"), "utf8")).modelos ?? {}; } catch { return {}; }
}

// Modelo que models.json da a un agente con la herramienta; «?» si no se puede resolver.
function modeloDe(agente, herramienta) {
  try { return MODELOS.resolverModelo(agente, MODELO_HERRAMIENTA[herramienta]); } catch { return "?"; }
}

// Nivel superior del builder y su modelo; null si no hay superior. conNivelSuperior copia la configuración solo durante la llamada.
async function nivelSuperior(herramienta) {
  try {
    return await conNivelSuperior(RAIZ_KIT, async ({ nivel }) => ({ nivel, modelo: modeloDe("builder", herramienta) }));
  } catch {
    return null;
  }
}

// Archivos cambiados (git status) para el handoff; sin git, texto vacío.
function archivosTocados(raiz) {
  return correr({ exe: "git", args: ["status", "--porcelain"] }, null, raiz).stdout ?? "";
}

async function main() {
  const a = leerArgs(process.argv.slice(2));
  const planPath = resolve(a.raiz, a.plan);
  if (!existsSync(planPath)) fallar(`no existe el plan ${a.plan}`);
  const texto = readFileSync(planPath, "utf8");
  const tramo = frontmatter(texto).segment;
  const numTramo = tramo ? Number(tramo) : null;
  const ruta = join(dirname(planPath), "runs.jsonl");
  const registroLineas = lineasRegistro(ruta);
  const h = historial(registroLineas, a.plan, numTramo);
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
  const base = (campos) => ({
    ruta: "completa",
    plan: a.plan, tramo: numTramo, fecha: new Date().toISOString(), herramienta: a.herramienta, builder_modelo: null,
    builder_ms: null, verify_ms: null, revisor_ms: null, resultado: null, motivo_relanzamiento: null, relanzamientos: h.usados,
    huella_inicio: null, huella_fin: null, puerta: null, puerta_ms: null, puerta_a: null, clase: null, paso: h.paso, resuelto_por: null, senal: null,
    ...campos,
  });
  // Cada registro deja state.json y handoff.md reconstruidos desde runs.jsonl (R03).
  const registrarEstado = (registro) => {
    const ok = registrar(ruta, registro);
    escribirEstado(planPath);
    return ok;
  };

  // --resuelto: la persona (o el planner tras revisar) confirma que el tramo está resuelto. Sin --paso, el paso que lo resolvió
  // es el mayor del tramo; con --paso 3 o --paso 4 (DONE del paso 3 o del relevo) es ese paso, con las mismas condiciones.
  if (a.resuelto) {
    if (a.paso === 3 && !pasoTresPermitido(h)) fallar(mensajePasoTres(a.plan, h));
    if (a.paso === 4 && !h.pasoTresTarea) fallar("--paso 4 solo vale tras un paso 3 que falló por tarea (relevo)");
    const resueltoPor = a.paso ?? h.paso;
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

  // --paso 3 (aprobado por la persona): solo con la escalera agotada y sin un paso 3 previo con falla de tarea.
  const pasoTres = a.paso === 3;
  if (pasoTres && !pasoTresPermitido(h)) fallar(mensajePasoTres(a.plan, h));
  if (pasoTres && diagnosticoDelPlan(texto, numTramo) === null) fallar(`--paso 3 exige el diagnóstico de capacidad en el plan («${CABECERA_DIAGNOSTICO(numTramo)}», con las cinco respuestas)`);

  const fallasTarea = h.fallasTarea + (clas.clase === "tarea" ? 1 : 0);
  const consejo = consejoDelPlan(texto, numTramo);
  const d = decidir({ clase: clas.clase, usados: h.usados, limite: MAX_RELANZAMIENTOS, fallasTarea, consejo: consejo !== null });

  // Consejo pendiente: no hay intento que registrar. El planner lo escribe y vuelve a llamar con el mismo --salida.
  if (!pasoTres && d.accion === "consejo") {
    console.log("clase=tarea; accion=consejo; paso=2");
    console.log(`Escribe «Consejo (tramo ${numTramo ?? 1}): …» en el plan (una línea, ≤ ${MAX_CONSEJO} caracteres) y vuelve a llamar con el mismo --salida. Sin registro hasta entonces.`);
    process.exit(0);
  }

  // Escalera agotada con falla de tarea y sin paso 3 previo: antes de proponer el paso 3 hace falta el diagnóstico (A7).
  const nivel = !pasoTres && d.accion === "devolver" && clas.clase === "tarea" && !h.pasoTresTarea ? await nivelSuperior(a.herramienta) : null;
  if (nivel && diagnosticoDelPlan(texto, numTramo) === null) {
    for (const l of lineasDiagnostico(numTramo, h.paso)) console.log(l);
    process.exit(0);
  }

  const relanza = !pasoTres && d.accion === "relanzar";
  const paso = pasoTres ? 3 : relanza ? (d.paso ?? 0) : h.paso;
  // Relanzar y el paso 3 cuentan como un relanzamiento más (D1 y D3).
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
    lineas.push(handoff({ casillas: casillasDelPlan(planPath).casillas, decisiones: decisionesUsadas(texto), archivos: archivosTocados(a.raiz), error: textoError }));
    if (paso === 2) lineas.push(`Consejo del planner:\n${consejo}`);
  }
  if (!relanza && clas.clase !== "tarea") lineas.push(diagnostico({ clase: clas.clase, senal: clas.senal }));
  // Falla de tarea agotada sin paso 3 previo: se propone el paso 3 con el nivel superior, solo con el sí de la persona.
  // La propuesta solo sale con el diagnóstico ya escrito (el bloque anterior lo exige): «nivel» es el mismo cálculo.
  if (!relanza && !pasoTres && clas.clase === "tarea" && !h.pasoTresTarea && nivel) {
    lineas.push(`propuesta: paso 3 con el nivel ${nivel.nivel} (modelo ${nivel.modelo}); solo con tu sí. Si lo das, corre el builder en ese nivel: si termina DONE, cierra con \`--resuelto --revision-aprobada --paso 3\`; si falla, vuelve a llamar con --paso 3 y el mismo --salida.`);
  }
  // Paso 3 que falló por tarea: nota paso 4 con los créditos estimados y la pregunta de relevo. Otras clases no la llevan.
  if (pasoTres && clas.clase === "tarea") {
    const sup = await nivelSuperior(a.herramienta);
    lineas.push(notaPaso4({
      causa: retorno || ultimasLineas(salida),
      nivel: sup?.nivel ?? "?",
      modeloBuilder: sup?.modelo ?? "?",
      modeloPlanner: modeloDe("planner", a.herramienta),
      tokens: a.tokens,
      tarifas: tarifasDelKit(),
      cierre: "si el relevo termina DONE, cierra con `--resuelto --revision-aprobada --paso 4`.",
    }));
  }
  for (const l of lineas) console.log(l);
  if (!ok) process.exit(1);
}

await main();
