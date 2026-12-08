// Decisión de la escalera de recuperación de kit run (paso 0). Funciones puras: no leen archivos ni procesos.
// Reglas en changes/escalera-recuperacion/plan.md (Handoff y Decisions D3) y tramo-2.md.
// decidir: infra relanza mientras queden cupos; tarea sigue la conducta actual; entorno devuelve a la persona; plan y decisión
// los resuelve el planner (regla 4 de core/references/planner/atascos.md, D-01 a D-03 de planner-autonomo).
// diagnostico: nota de una línea para el plan, sin la palabra «relevo» (no se ofrece relevo en este paso).

const QUE_HACER = {
  infra: "el proceso murió por infraestructura y se agotaron las repeticiones con el mismo modelo; revisar memoria, contexto o tiempo del proceso y volver a correr kit run",
  entorno: "corregir el entorno (espacio, Docker, permisos, navegador, límite de uso o red) y volver a correr kit run; no se gastó ninguna corrida extra",
  plan: "el planner resuelve el alcance o el plan según la regla 4 de core/references/planner/atascos.md y vuelve a correr kit run; pregunta a la persona por riesgo de daño o si `escalada` es `pedir`",
  decision: "el planner toma la decisión que pide el builder o el revisor según la regla 4 de core/references/planner/atascos.md, la deja como fila en decisions.md con razón autónoma: (sin ese archivo, en el plan con Resuelto:) y vuelve a correr kit run; pregunta a la persona por riesgo de daño o si `escalada` es `pedir`",
  tarea: "revisar el defecto de verificación, puerta mecánica o revisión que devolvió el intento",
};

// Relanzamientos permitidos por tramo (kit run y kit-escalera): 2 corridas del builder en total (D-01).
export const MAX_RELANZAMIENTOS = 1;

// Opciones del paso 3, tras dos fallos (D-03): sin `modelo_superior` cuando la herramienta es Pi.
export function opcionesPasoTres({ herramienta } = {}) {
  const opciones = [
    { clave: "arreglar_plan", texto: "el planner corrige el defecto si son ≤ 20 líneas y ≤ 2 archivos" },
    { clave: "dividir_ticket", texto: "reescribir o dividir el ticket" },
  ];
  if (herramienta !== "pi") opciones.push({ clave: "modelo_superior", texto: "un lanzamiento con modelo superior (una vez)" });
  return opciones;
}
// Texto del paso 3 tras dos fallos (D-03) para kit run y kit-escalera: quién elige según `escalada` (pedir: la persona
// aprueba --paso 3 o elige una; auto: el planner aplica una sin preguntar). Con Pi no hay paso 3 con modelo superior.
export function pasoTresTexto(escalada, herramienta) {
  const opciones = opcionesPasoTres({ herramienta }).map((o) => o.texto).join("; ");
  if (herramienta === "pi") return `paso 3 sin modelo superior con Pi: ${opciones}`;
  return `paso 3 (${escalada === "auto" ? "auto: el planner aplica una opción sin preguntar" : "la persona aprueba --paso 3 o elige una"}): ${opciones}`;
}
// Paso 4 tras un paso 3 que falla por tarea (D-03, D-06): partial y tres opciones cerradas; no hay relevo.
export const PASO_CUATRO = "paso 4: partial; opciones: reescribir o dividir el ticket; corregir el plan y relanzar; cerrar como parcial";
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
  let base = 0, local = 0, fallasTarea = 0, paso = 0, pasoTresTarea = false, ms = 0;
  for (const r of registros) {
    if (r.resultado === "DONE") {
      if (rectificadas.has(r.fecha)) { base += local; local = 0; }
      else { base = 0; local = 0; fallasTarea = 0; paso = 0; pasoTresTarea = false; ms = 0; }
    } else if (r.resultado === "RECTIFICACION") {
      local += base; base = 0;
    } else {
      local = Math.max(local, Number(r.relanzamientos) || 0);
      paso = Math.max(paso, Number(r.paso) || 0);
      if (r.clase === "tarea") fallasTarea++;
      if (r.paso === 3 && r.clase === "tarea") pasoTresTarea = true;
      // D-05: el tiempo de builder gastado en el ticket cuenta desde el último DONE (un DONE rectificado no lo reinicia).
      ms += Number(r.builder_ms) || 0;
    }
  }
  return { usados: base + local, fallasTarea, paso, pasoTresTarea, ms };
}

// Clase → acción. Infra relanza solo si quedan cupos (usados < limite); el contador es el mismo de los relanzamientos de tarea (D3).
export function decidir({ clase, usados = 0, limite = MAX_RELANZAMIENTOS, fallasTarea = 0 } = {}) {
  if (clase === "infra") return { accion: usados < limite ? "relanzar" : "devolver" };
  if (clase === "tarea") return decidirTarea({ usados, limite });
  return { accion: "devolver" };
}

// Tarea (verificación, puerta o revisor): la primera falla relanza con handoff (paso 1); sin cupo, se agota (D-01).
function decidirTarea({ usados, limite }) {
  if (usados >= limite) return { accion: "devolver", agotada: true };
  return { accion: "relanzar", paso: 1 };
}

// Línea de diagnóstico para la nota del plan: clase, señal y qué hacer.
export function diagnostico({ clase, senal }) {
  return `Diagnóstico: clase=${clase}; señal=${senal ?? "desconocida"}; qué hacer=${QUE_HACER[clase] ?? QUE_HACER.tarea}`;
}

// Últimas n líneas de un texto de salida: solo esto se pasa a clasificar (el stderr del builder puede traer texto del proyecto).
export function ultimasLineas(texto, n = 40) {
  return String(texto ?? "").split("\n").slice(-n).join("\n");
}
