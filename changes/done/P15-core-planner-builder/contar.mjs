// Conteo reproducible de la línea base P15 (diagnostico.md, A6). Lee changes/done/P00..P12*/runs.jsonl desde la raíz del repo.
// Uso: node changes/P15-core-planner-builder/contar.mjs [--eventos]
//   sin opción: resumen JSON (tramos, fallas, primera señal, paso máximo y desconocidos).
//   --eventos:  una fila TSV por evento de falla (carpeta, tramo, línea, resultado, señal, paso, clase).
// Reglas: un evento es una línea con «resultado» de nivel superior (devuelto, PAUSED, DONE); se excluyen las
// terminaciones sin «resultado» de nivel superior y RECTIFICACION. Falla = devuelto o PAUSED. Tramo = carpeta + número.
// Primera señal = la señal del primer evento de falla del tramo, en orden de línea; sin señal = desconocida;
// «motivo=» se quita antes de contar. Paso máximo = mayor «paso» numérico del tramo; sin número = sin dato (no 0).
// Las líneas que el informe de runs-report no acepta se cuentan aquí igual (lectura cruda) y se informan aparte.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Raíz del repo: el primer ancestro que contiene el informe de runs-report. Así funciona desde changes/<nombre>/
// y desde changes/done/<nombre>/, o desde cualquier carpeta bajo el repo.
function raizDelRepo() {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (;;) {
    if (existsSync(join(dir, 'observability', 'runs-report', 'informe.mjs'))) return dir;
    const padre = dirname(dir);
    if (padre === dir) throw new Error('no se encontró la raíz del repo (observability/runs-report/informe.mjs)');
    dir = padre;
  }
}

const raiz = raizDelRepo();
// Importación tras resolver la raíz: una ruta relativa fija dependería de la profundidad de esta carpeta.
const { leerRegistro } = await import(pathToFileURL(join(raiz, 'observability', 'runs-report', 'informe.mjs')).href);
const dirs = readdirSync(join(raiz, 'changes', 'done'))
  .filter((x) => /^P(?:0\d|1[0-2])(?:\D|$)/.test(x))
  .sort();
const soloEventos = process.argv.includes('--eventos');
let carpetasConRuns = 0;

const grupos = new Map();
const excluidas = { terminaciones: 0, rectificaciones: 0 };
let corruptas = 0;
let corruptasDeFalla = 0;
const notes = { total: 0, defecto: 0, omision: 0, verify: 0, otro: 0 };

for (const dir of dirs) {
  const ruta = join(raiz, 'changes', 'done', dir, 'runs.jsonl');
  if (existsSync(ruta)) {
    carpetasConRuns++;
    const lineas = readFileSync(ruta, 'utf8').split('\n');
    lineas.forEach((linea, i) => {
      if (!linea.trim()) return;
      const r = JSON.parse(linea);
      if (!Number.isInteger(r.tramo)) return;
      if (r.resultado === undefined) {
        excluidas.terminaciones++;
        return;
      }
      if (r.resultado === 'RECTIFICACION') {
        excluidas.rectificaciones++;
        return;
      }
      const esFalla = r.resultado === 'devuelto' || r.resultado === 'PAUSED';
      const valida = leerRegistro(linea).validos.length === 1;
      if (!valida) {
        corruptas++;
        if (esFalla) corruptasDeFalla++;
      }
      const clave = `${dir} t${r.tramo}`;
      if (!grupos.has(clave)) grupos.set(clave, { dir, tramo: r.tramo, eventos: [] });
      grupos.get(clave).eventos.push({
        linea: i + 1,
        resultado: r.resultado,
        falla: esFalla,
        senal: r.senal == null || r.senal === '' ? 'desconocida' : String(r.senal).replace(/^motivo=/, ''),
        paso: typeof r.paso === 'number' ? r.paso : null,
        clase: r.clase ?? '-',
        valida,
      });
    });
  }
  const plan = join(raiz, 'changes', 'done', dir, 'plan.md');
  if (existsSync(plan)) {
    for (const linea of readFileSync(plan, 'utf8').split('\n')) {
      const m = linea.match(/^- Devuelto: (defecto|omision|verify|otro)\b/);
      if (m) {
        notes[m[1]]++;
        notes.total++;
      }
    }
  }
}

if (soloEventos) {
  console.log(['carpeta', 'tramo', 'linea', 'resultado', 'senal', 'paso', 'clase', 'valida_informe'].join('\t'));
  for (const g of [...grupos.values()].sort((a, b) => a.dir.localeCompare(b.dir) || a.tramo - b.tramo)) {
    for (const e of g.eventos) {
      if (e.falla) console.log([g.dir, g.tramo, e.linea, e.resultado, e.senal, e.paso ?? 'sin dato', e.clase, e.valida ? 'si' : 'no'].join('\t'));
    }
  }
  process.exit(0);
}

const primera = {};
const pasoMaximo = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, sin_dato: 0 };
const senalesDeFalla = {};
let falla = 0;
let eventos = 0;
let eventosFalla = 0;
for (const g of grupos.values()) {
  eventos += g.eventos.length;
  const fallas = g.eventos.filter((e) => e.falla);
  eventosFalla += fallas.length;
  for (const e of fallas) senalesDeFalla[e.senal] = (senalesDeFalla[e.senal] ?? 0) + 1;
  if (fallas.length) {
    falla++;
    primera[fallas[0].senal] = (primera[fallas[0].senal] ?? 0) + 1;
  }
  const pasos = g.eventos.map((e) => e.paso).filter((p) => p !== null);
  if (pasos.length === 0) pasoMaximo.sin_dato++;
  else {
    const max = Math.max(...pasos);
    pasoMaximo[max >= 4 ? 4 : max]++;
  }
}

console.log(
  JSON.stringify(
    {
      carpetas_con_runs: carpetasConRuns,
      tramos: grupos.size,
      falla,
      primera,
      paso_maximo: pasoMaximo,
      eventos_contados: eventos,
      eventos_falla: eventosFalla,
      senales_en_eventos_falla: senalesDeFalla,
      excluidas,
      lineas_no_validas_por_informe: corruptas,
      de_ellas_eventos_falla: corruptasDeFalla,
      devueltos_en_notes: notes,
    },
    null,
    2,
  ),
);
