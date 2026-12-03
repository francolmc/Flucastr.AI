// Cobertura de alcance: Request y Coverage de un plan con «cobertura: 1» en el frontmatter.
// Función pura: recibe el texto del plan y devuelve avisos «cobertura: <mensaje>» con su línea,
// la nota de totales y los ítems pendientes. Formato en core/skills/plan-change/references/cobertura.md.

const ESTADOS = new Set(['in segment', 'done', 'pending', 'dropped']);

// Marcador del frontmatter: «cobertura: 1».
export function tieneCobertura(texto) {
  const cabecera = texto.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/);
  return Boolean(cabecera && /^cobertura\s*:\s*1\s*$/m.test(cabecera[1]));
}

// Filas de «## <nombre>» (hasta el siguiente «## ») con su número de línea (1-based); null si falta.
function seccion(lineas, nombre) {
  const inicio = lineas.findIndex((l) => new RegExp(`^##\\s+${nombre}\\s*$`, 'i').test(l.trim()));
  if (inicio < 0) return null;
  const siguiente = lineas.findIndex((l, i) => i > inicio && /^##\s+/.test(l));
  const fin = siguiente < 0 ? lineas.length : siguiente;
  return {
    linea: inicio + 1,
    filas: lineas.slice(inicio + 1, fin).map((texto, k) => ({ texto, linea: inicio + k + 2 })),
  };
}

// Celdas de una fila «| a | b |»; sin escapes de pipe (las celdas de Coverage no los usan).
function celdas(texto) {
  let cuerpo = texto.trim();
  if (cuerpo.startsWith('|')) cuerpo = cuerpo.slice(1);
  if (cuerpo.endsWith('|')) cuerpo = cuerpo.slice(0, -1);
  return cuerpo.split('|').map((c) => c.trim());
}

// Devuelve { activo, avisos: [{ linea, mensaje }], nota, pendientes }. Sin el marcador, no hay nada que revisar.
// «X in segment» y «Y done» cuentan filas de Coverage; «pendientes» son los números de ítem con fila pending.
export function analizarCobertura(texto) {
  if (!tieneCobertura(texto)) return { activo: false, avisos: [], nota: null, pendientes: [] };
  const lineas = texto.replace(/\r\n/g, '\n').split('\n');
  const avisos = [];
  const aviso = (linea, mensaje) => avisos.push({ linea, mensaje: `cobertura: ${mensaje}` });

  const request = seccion(lineas, 'Request');
  const coverage = seccion(lineas, 'Coverage');
  if (!request) aviso(1, 'falta ## Request');
  if (!coverage) aviso(1, 'falta ## Coverage');

  const items = (request?.filas ?? []).flatMap(({ texto: t }) => {
    const m = t.match(/^\s*(\d+)\.\s+\S/);
    return m ? [Number(m[1])] : [];
  });

  const filas = [];
  for (const { texto: t, linea } of coverage?.filas ?? []) {
    if (!t.trim().startsWith('|')) continue;
    const [item = '', scope = '', status = '', where = ''] = celdas(t);
    if (item === 'item' || /^:?-+:?$/.test(item)) continue;
    if (!/^\d+$/.test(item)) {
      aviso(linea, `fila sin número de ítem («${item}»)`);
      continue;
    }
    filas.push({ item: Number(item), scope, status, where, linea });
  }

  const conFila = new Set(filas.map((f) => f.item));
  for (const n of items) if (!conFila.has(n)) aviso(coverage?.linea ?? 1, `ítem ${n} de Request sin fila en Coverage`);

  for (const f of filas) {
    if (!ESTADOS.has(f.status)) aviso(f.linea, `ítem ${f.item} con estado no válido («${f.status}»; usa in segment, done, pending o dropped)`);
    if (f.status === 'dropped' && !f.where) aviso(f.linea, `ítem ${f.item} dropped sin motivo en where`);
  }

  // A# definidos en el plan: líneas «A<n>:» (criterios de historia o de Acceptance).
  const definidos = new Set([...texto.matchAll(/^\s*(?:[-*]\s*)?(?:Acceptance\s+)?A(\d+)\s*:/gim)].map((m) => Number(m[1])));
  const citados = new Set();
  for (const f of filas) {
    for (const m of f.scope.matchAll(/\bA(\d+)\b/g)) {
      const a = Number(m[1]);
      citados.add(a);
      // D-02: solo una fila «in segment» avisa por un A# que el plan no define.
      if (!definidos.has(a) && f.status === 'in segment') aviso(f.linea, `ítem ${f.item} cita A${a}, que el plan no define`);
    }
  }
  for (const a of [...definidos].sort((x, y) => x - y)) {
    if (!citados.has(a)) aviso(coverage?.linea ?? 1, `A${a} sin fila en Coverage`);
  }

  const cuenta = (estado) => filas.filter((f) => f.status === estado).length;
  const pendientes = [...new Set(filas.filter((f) => f.status === 'pending').map((f) => f.item))].sort((a, b) => a - b);
  const nota = `nota: cobertura ${items.length} ítems · ${cuenta('in segment')} in segment · ${cuenta('done')} done · ${cuenta('pending')} pending: ${pendientes.join(', ') || 'ninguno'}`;
  return { activo: true, avisos, nota, pendientes };
}
