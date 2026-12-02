#!/usr/bin/env node
// Niveles de ./verify (P19): decide qué pasos corren, reutiliza los que ya pasaron con las mismas entradas y mide cada paso.
// Uso (desde la raíz del repo; ./verify lo llama, no a mano salvo para informes):
//   node tools/verify/pasos.mjs decidir <id> [--cambios] [--sin-cache]  0 «correr <huella>»; 1 «no afectado» o «reutilizado (huella X)»; 2 error
//   node tools/verify/pasos.mjs cerrar       guarda en pruebas/.temporales/verify-cache.json los pasos que pasaron
//   node tools/verify/pasos.mjs tabla        tabla de duración por paso de la corrida actual
//   node tools/verify/pasos.mjs resumen      resto de la línea «verify: …» de la corrida actual
//   node tools/verify/pasos.mjs informe      medición: los 5 pasos más lentos y el estado de cada paso
// Contrato: core/contracts/verification.md, «Niveles». Mapa de pasos: tools/verify/areas.json.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TEMPORALES = path.join(RAIZ, 'pruebas', '.temporales');
const TIEMPOS = path.join(TEMPORALES, 'verify-tiempos.jsonl');
const CACHE = path.join(TEMPORALES, 'verify-cache.json');
const AREAS = path.join(RAIZ, 'tools', 'verify', 'areas.json');
const SALTAR = new Set(['.git', 'node_modules', '.temporales']);

function leerAreas() {
  if (!existsSync(AREAS)) return [];
  return JSON.parse(readFileSync(AREAS, 'utf8')).pasos;
}

function leerTiempos() {
  if (!existsSync(TIEMPOS)) return [];
  return readFileSync(TIEMPOS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

function leerCache() {
  if (!existsSync(CACHE)) return {};
  try {
    return JSON.parse(readFileSync(CACHE, 'utf8'));
  } catch {
    return {};
  }
}

// Glob a expresión regular: «*» no cruza «/», «**» sí, «**/» admite cero carpetas.
export function reGlob(glob) {
  let s = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        i++;
        if (glob[i + 1] === '/') {
          i++;
          s += '(?:.*/)?';
        } else {
          s += '.*';
        }
      } else {
        s += '[^/]*';
      }
    } else if (c === '?') {
      s += '[^/]';
    } else {
      s += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${s}$`);
}

// Carpeta literal de un glob: lo que va antes de su primer comodín. Sin comodín, el propio glob es un archivo.
function base(glob) {
  if (!/[*?]/.test(glob)) return glob;
  const partes = glob.split('/');
  const lit = [];
  for (const p of partes.slice(0, -1)) {
    if (/[*?]/.test(p)) break;
    lit.push(p);
  }
  return lit.join('/');
}

function recorrer(dir, out) {
  let entradas;
  try {
    entradas = readdirSync(path.join(RAIZ, dir), { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entradas) {
    if (SALTAR.has(e.name)) continue;
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) recorrer(rel, out);
    else if (e.isFile()) out.push(rel);
  }
}

// Archivos del repo que cuentan para un paso: los de sus globs, en orden de ruta.
export function archivosDe(globs) {
  const hallados = new Set();
  for (const g of globs) {
    if (!/[*?]/.test(g)) {
      if (existsSync(path.join(RAIZ, g))) hallados.add(g);
      continue;
    }
    const todos = [];
    recorrer(base(g), todos);
    const re = reGlob(g);
    for (const f of todos) if (re.test(f)) hallados.add(f);
  }
  return [...hallados].sort();
}

// Huella de un paso: sha256 de sus archivos (ruta y contenido). 12 hex.
export function huella(globs) {
  const h = createHash('sha256');
  for (const rel of archivosDe(globs)) {
    h.update(`${rel}\0`);
    h.update(createHash('sha256').update(readFileSync(path.join(RAIZ, rel))).digest());
  }
  return h.digest('hex').slice(0, 12);
}

function git(args) {
  const r = spawnSync('git', args, { cwd: RAIZ, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  return r.status === 0 ? r.stdout : null;
}

// Base de --cambios: merge-base con origin/main; si no existe, con main. null si no hay ninguna (corren todos los pasos).
function baseCambios() {
  for (const rama of ['origin/main', 'main']) {
    if (git(['rev-parse', '--verify', '--quiet', `${rama}^{commit}`]) === null) continue;
    const mb = git(['merge-base', 'HEAD', rama]);
    if (mb && mb.trim()) return mb.trim();
  }
  return null;
}

// Archivos cambiados respecto a la base: modificados, en el índice y sin seguimiento; sin changes/ ni pruebas/.
function cambiados(baseSha) {
  const a = git(['diff', '--name-only', baseSha]);
  const b = git(['ls-files', '--others', '--exclude-standard']);
  if (a === null || b === null) return null;
  return [...new Set([...a.split('\n'), ...b.split('\n')])]
    .filter((f) => f && !f.startsWith('changes/') && !f.startsWith('pruebas/'));
}

// Decide un paso. Devuelve { codigo, texto }: 0 correr (texto «correr <huella>»), 1 saltar, 2 uso.
export function decidir(id, { cambios = false, sinCache = false } = {}) {
  const areas = leerAreas();
  const entrada = areas.find((a) => a.id === id);
  if (!entrada) return { codigo: 0, texto: 'correr' };
  if (cambios && !entrada.siempre) {
    const b = baseCambios();
    const cam = b ? cambiados(b) : null;
    if (cam !== null && !cam.some((f) => entrada.globs.some((g) => reGlob(g).test(f)))) {
      return { codigo: 1, texto: 'no afectado' };
    }
  }
  if (entrada.cache === false) return { codigo: 0, texto: 'correr' };
  // La huella cubre también cache_globs (lecturas reales fuera de globs, D-14); la selección de --cambios no.
  const h = huella([...entrada.globs, ...(entrada.cache_globs || [])]);
  if (!sinCache && leerCache()[id] === h) return { codigo: 1, texto: `reutilizado (huella ${h})` };
  return { codigo: 0, texto: `correr ${h}` };
}

// Guarda en la caché solo los pasos que pasaron: tienen un paso o el «fin» después. Un fallo borra su entrada.
export function cerrar() {
  const lineas = leerTiempos();
  const cache = leerCache();
  const areas = leerAreas();
  lineas.forEach((l, i) => {
    if (l.id === 'fin' || l.estado !== 'corrio') return;
    const entrada = areas.find((a) => a.id === l.id);
    const pasó = i + 1 < lineas.length;
    if (pasó && l.huella && entrada && entrada.cache !== false) cache[l.id] = l.huella;
    else delete cache[l.id];
  });
  mkdirSync(TEMPORALES, { recursive: true });
  writeFileSync(CACHE, JSON.stringify(cache, null, 2) + '\n');
  return { codigo: 0 };
}

// Lista de filas: id, segundos y estado de la corrida actual. Un paso sin línea siguiente y «corrio» falló.
export function filas() {
  const lineas = leerTiempos();
  const areas = leerAreas();
  const ids = areas.length ? areas.map((a) => a.id) : lineas.filter((l) => l.id !== 'fin').map((l) => l.id);
  return ids.map((id) => {
    const i = lineas.findIndex((l) => l.id === id);
    if (i < 0) return { id, segundos: '-', estado: 'no ejecutado' };
    const l = lineas[i];
    const sig = lineas[i + 1];
    if (!sig) return { id, segundos: '-', estado: 'fallo' };
    const estado = l.estado === 'corrio' ? 'corrio' : l.estado;
    return { id, segundos: sig.t - l.t, estado };
  });
}

export function tabla() {
  const lineas = filas();
  const ancho = Math.max(...lineas.map((f) => f.id.length), 2);
  const out = ['Duración por paso (segundos, corrida actual):', `${'id'.padEnd(ancho)}  seg  estado`];
  for (const f of lineas) out.push(`${f.id.padEnd(ancho)}  ${String(f.segundos).padStart(3)}  ${f.estado}`);
  return out.join('\n');
}

function masLentos(n) {
  return filas()
    .filter((f) => typeof f.segundos === 'number')
    .sort((a, b) => b.segundos - a.segundos)
    .slice(0, n);
}

export function resumen() {
  const fs = filas();
  const total = fs.reduce((s, f) => s + (typeof f.segundos === 'number' ? f.segundos : 0), 0);
  const cuenta = (e) => fs.filter((f) => f.estado === e).length;
  const top = masLentos(3).map((f) => `${f.id} (${f.segundos} s)`).join(', ');
  return `${total} s; corrieron ${cuenta('corrio')}, reutilizados ${cuenta('reutilizado')}, no afectados ${cuenta('no afectado')}` +
    `; los más lentos: ${top || 'ninguno'}`;
}

export function informe() {
  const lineas = filas();
  const corridas = existsSync(path.join(RAIZ, 'changes', 'kit-run', 'runs.jsonl'))
    ? readFileSync(path.join(RAIZ, 'changes', 'kit-run', 'runs.jsonl'), 'utf8').split('\n').filter(Boolean).length
    : 0;
  const pasaron = lineas.filter((f) => f.estado === 'corrio').map((f) => f.id);
  const fallaron = lineas.filter((f) => f.estado === 'fallo').map((f) => f.id);
  const out = [
    'Medición de la corrida actual (un registro de verify por corrida: no hay historial de fallos por paso).',
    `Corridas registradas en changes/kit-run/runs.jsonl: ${corridas}.`,
    `5 pasos más lentos: ${masLentos(5).map((f) => `${f.id} (${f.segundos} s)`).join(', ') || 'ninguno'}.`,
    `Pasaron en esta corrida (desde la línea base): ${pasaron.join(' ') || 'ninguno'}.`,
    `Fallaron en esta corrida: ${fallaron.join(' ') || 'ninguno'}. Lo anterior a la línea base es «no verificado».`,
    '',
    tabla(),
  ];
  return out.join('\n');
}

function principal(argv) {
  const [orden, ...resto] = argv;
  const cambios = resto.includes('--cambios');
  const sinCache = resto.includes('--sin-cache') || process.env.VERIFY_SIN_CACHE === '1';
  if (orden === 'decidir') {
    const id = resto.find((a) => !a.startsWith('--'));
    if (!id) {
      console.error('pasos: decidir necesita un id de paso');
      return 2;
    }
    const r = decidir(id, { cambios, sinCache });
    console.log(r.texto);
    return r.codigo;
  }
  if (orden === 'cerrar') return cerrar().codigo;
  if (orden === 'tabla') {
    console.log(tabla());
    return 0;
  }
  if (orden === 'resumen') {
    console.log(resumen());
    return 0;
  }
  if (orden === 'informe') {
    console.log(informe());
    return 0;
  }
  if (orden === 'limpiar') {
    rmSync(TIEMPOS, { force: true });
    return 0;
  }
  console.error('pasos: orden desconocida (decidir, cerrar, tabla, resumen, informe, limpiar)');
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2));
}
