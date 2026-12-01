// Decisión de la escalera de recuperación de kit run (paso 0). Funciones puras: no leen archivos ni procesos.
// Reglas en changes/escalera-recuperacion/plan.md (Handoff y Decisions D3) y tramo-2.md.
// decidir: infra relanza mientras queden cupos; tarea sigue la conducta actual; entorno, plan y decisión devuelven a la persona.
// diagnostico: nota de una línea para el plan, sin la palabra «relevo» (no se ofrece relevo en este paso).

const QUE_HACER = {
  infra: "el proceso murió por infraestructura y se agotaron las repeticiones con el mismo modelo; revisar memoria, contexto o tiempo del proceso y volver a correr kit run",
  entorno: "corregir el entorno (espacio, Docker, permisos, navegador, límite de uso o red) y volver a correr kit run; no se gastó ninguna corrida extra",
  plan: "revisar el alcance o el plan con la persona antes de volver a correr kit run; el builder no lo puede resolver solo",
  decision: "tomar la decisión que pide el builder o el revisor, dejarla como fila en decisions.md (sin ese archivo, en el plan con Resuelto:) y volver a correr kit run",
  tarea: "revisar el defecto de verificación, puerta mecánica o revisión que devolvió el intento",
};

// Relanzamientos de tarea permitidos por tramo (kit run y kit-escalera).
export const MAX_RELANZAMIENTOS = 2;
export const MAX_CONSEJO = 2000;

// Consejo del planner: una línea que empieza por «Consejo (tramo N):» (con «- » opcional), con texto distinto de «…»
// y ≤ 2000 caracteres. Las notas de kit run («- kit run: paso 2: escribe «Consejo …») no cuentan. Devuelve la última o null.
export function consejoDelPlan(texto, tramo) {
  let ultimo = null;
  for (const m of String(texto ?? "").matchAll(new RegExp(`^(?:- )?Consejo \\(tramo ${tramo ?? 1}\\):[ \\t]*(.*)$`, "gm"))) ultimo = m[1].trim();
  return ultimo && ultimo !== "…" && ultimo.length <= MAX_CONSEJO ? ultimo : null;
}

// Historial desde el último DONE vigente. Los cierres rectificados dividen contadores que se reiniciaron;
// al llegar a la rectificación se consolida el total, pues los registros nuevos usan ese total. Líneas ilegibles se saltan.
export function historial(lineas, plan, tramo) {
  const registros = [];
  for (const linea of lineas ?? []) {
    let r;
    try { r = JSON.parse(linea); } catch { continue; }
    if (r && r.plan === plan && (r.tramo ?? null) === (tramo ?? null)) registros.push(r);
  }
  const rectificadas = new Set(registros.filter((r) => r.resultado === "RECTIFICACION").map((r) => r.rectifica_fecha));
  let base = 0, local = 0, fallasTarea = 0, paso = 0, pasoTresTarea = false;
  for (const r of registros) {
    if (r.resultado === "DONE") {
      if (rectificadas.has(r.fecha)) { base += local; local = 0; }
      else { base = 0; local = 0; fallasTarea = 0; paso = 0; pasoTresTarea = false; }
    } else if (r.resultado === "RECTIFICACION") {
      local += base; base = 0;
    } else {
      local = Math.max(local, Number(r.relanzamientos) || 0);
      paso = Math.max(paso, Number(r.paso) || 0);
      if (r.clase === "tarea") fallasTarea++;
      if (r.paso === 3 && r.clase === "tarea") pasoTresTarea = true;
    }
  }
  return { usados: base + local, fallasTarea, paso, pasoTresTarea };
}

// Clase → acción. Infra relanza solo si quedan cupos (usados < limite); el contador es el mismo de los relanzamientos de tarea (D3).
export function decidir({ clase, usados = 0, limite = 2, fallasTarea = 0, consejo = false } = {}) {
  if (clase === "infra") return { accion: usados < limite ? "relanzar" : "devolver" };
  if (clase === "tarea") return decidirTarea({ usados, limite, fallasTarea, consejo });
  return { accion: "devolver" };
}

// Tarea (verificación, puerta o revisor): la primera falla relanza con handoff (paso 1); la segunda pausa pidiendo
// consejo; con consejo, el paso 2 es el segundo relanzamiento. Sin cupo o tras el paso 2, se agota.
function decidirTarea({ usados, limite, fallasTarea, consejo }) {
  if (usados >= limite) return { accion: "devolver", agotada: true };
  if (fallasTarea <= 1) return { accion: "relanzar", paso: 1 };
  if (fallasTarea === 2) return consejo ? { accion: "relanzar", paso: 2 } : { accion: "consejo" };
  return { accion: "devolver", agotada: true };
}

// Línea de diagnóstico para la nota del plan: clase, señal y qué hacer.
export function diagnostico({ clase, senal }) {
  return `Diagnóstico: clase=${clase}; señal=${senal ?? "desconocida"}; qué hacer=${QUE_HACER[clase] ?? QUE_HACER.tarea}`;
}

// Diagnóstico de capacidad antes del paso 3 (A7, D-14 y D-17): una línea «Diagnóstico de capacidad (tramo N): 1) …; 2) …; 3) …; 4) …; 5) …»
// en el plan, con las cinco preguntas respondidas. Lo comparten kit run y kit-escalera. Solo se comprueba la forma.
export const MAX_DIAGNOSTICO = 2000;
export const PREGUNTAS_CAPACIDAD = [
  "¿qué A# o paso falla, y con qué salida o archivo:línea?",
  "¿qué capacidad falta: contexto, lectura, herramienta, permiso o modelo?",
  "¿se repite la misma causa en cada intento (sí o no, y cuál)?",
  "¿qué cambia en el siguiente intento además de repetir el mismo encargo?",
  "¿qué alternativa más barata se descartó (dividir, corregir el plan, relevo o partial), y por qué?",
];
export const CABECERA_DIAGNOSTICO = (tramo) => `Diagnóstico de capacidad (tramo ${tramo ?? 1}): 1) …; 2) …; 3) …; 4) …; 5) …`;
const FORMA_DIAGNOSTICO = /^1\)\s*(.+?);\s*2\)\s*(.+?);\s*3\)\s*(.+?);\s*4\)\s*(.+?);\s*5\)\s*(.+)$/;
const RESPUESTA_VACIA = (r) => r.trim() === "" || r.trim() === "…";

// Última línea «Diagnóstico de capacidad (tramo N): …» con las cinco respuestas; null si falta, es muy larga o tiene huecos.
export function diagnosticoDelPlan(texto, tramo) {
  let ultimo = null;
  for (const m of String(texto ?? "").matchAll(new RegExp(`^(?:- )?Diagnóstico de capacidad \\(tramo ${tramo ?? 1}\\):[ \\t]*(.*)$`, "gm"))) ultimo = m[1].trim();
  if (!ultimo || ultimo.length > MAX_DIAGNOSTICO) return null;
  const partes = ultimo.match(FORMA_DIAGNOSTICO);
  return partes && !partes.slice(1).some(RESPUESTA_VACIA) ? ultimo : null;
}

// Oferta del relanzamiento que sube el nivel (paso 3): con diagnóstico, la aprobación de la persona; sin él, pide el
// diagnóstico y no nombra el paso 3 (no se propone).
export function ofertaPasoTres(texto, tramo) {
  return diagnosticoDelPlan(texto, tramo) !== null
    ? "Para otro relanzamiento la persona aprueba --paso 3"
    : `Antes de otro relanzamiento escribe «${CABECERA_DIAGNOSTICO(tramo)}» con las cinco respuestas en el plan y vuelve a lanzar`;
}

// Últimas n líneas de un texto de salida: solo esto se pasa a clasificar (el stderr del builder puede traer texto del proyecto).
export function ultimasLineas(texto, n = 40) {
  return String(texto ?? "").split("\n").slice(-n).join("\n");
}
