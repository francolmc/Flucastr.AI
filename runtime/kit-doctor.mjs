#!/usr/bin/env node
// Doctor de la instalación del kit (P14). Compara lo que el kit deja en un proyecto con una instalación de
// referencia armada en un HOME y un proyecto temporales (D-03). Solo lee, salvo `marcar` (escribe la marca).
// Uso: scripts/kit doctor [proyecto] [--fix]      node runtime/kit-doctor.mjs marcar <proyecto> <manifiesto>
//      scripts/kit doctor --skills   revisa solo las skills instaladas (Claude Code, Pi, Codex) contra core/skills/; sale 1 si hay hallazgos
// Salidas: 0 sana · 1 hallazgos corregibles · 2 uso o entorno · 3 hay EDITADO (no se toca; decide la persona).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../tools/spawn/sync-seguro.mjs";
import { revisarSkillsInstaladas, textoSkillsInstaladas } from "../tools/check/skills-instaladas.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MARCA = "flucastr.lock.json";
const TIPOS_PROYECTO = new Set(["deny", "allow-claude", "sandbox-allow", "sandbox-claude", "hook-permisos", "hook-progreso", "hook-termino", "hook-compact", "compactacion", "ajuste"]);
const TIPOS_GLOBALES = new Set(["archivo", "enlace"]);
// Marca de cada hook del kit dentro de su comando.
const MARCAS_HOOK = { "hook-permisos": "permissions-hook.mjs", "hook-progreso": "progress-hook.mjs", "hook-termino": "subagent-stop-hook.mjs", "hook-compact": "/scripts/after-compact.mjs" };
const CABECERA_GENERADO = "# flucastr-ai:generado";
const ORDEN_NIVEL = { ROTO: 0, EDITADO: 1, "SIN VERSIÓN": 2, FALTANTE: 3, ACTUALIZABLE: 4 };
const DESCRIPCION = {
  deny: "regla deny", "allow-claude": "regla allow", "sandbox-allow": "ajuste de sandbox", "sandbox-claude": "ajuste de sandbox",
  "hook-permisos": "hook de permisos", "hook-progreso": "hook de progreso", "hook-termino": "hook de término",
  "hook-compact": "hook de compactación", compactacion: "compactación automática", ajuste: "agente predeterminado",
  archivo: "archivo", enlace: "enlace",
};
const MAX_TEXTO = 120;

class ErrorDoctor extends Error {
  constructor(mensaje, codigo = 2) {
    super(mensaje);
    this.codigo = codigo;
  }
}

const hash = (texto) => createHash("sha256").update(texto).digest("hex").slice(0, 16);
const recortar = (texto) => (texto.length > MAX_TEXTO ? `${texto.slice(0, MAX_TEXTO - 1)}…` : texto);
const ultimaLinea = (texto) => texto.trim().split("\n").filter(Boolean).pop() ?? "sin salida";

// Rutas: en la marca y en la referencia, el proyecto y el HOME se escriben como {P} y {H}.
function norm(texto, c) {
  return texto.split(c.proyecto).join("{P}").split(c.home).join("{H}");
}
function denorm(texto, c) {
  return texto.split("{P}").join(c.proyecto).split("{H}").join(c.home);
}
function claveDato(tipo, dato) {
  return tipo === "compactacion" || tipo === "hook-compact" ? "claude" : dato;
}
function idDe(tipo, rutaN, dato) {
  return `${tipo}|${rutaN}|${claveDato(tipo, dato)}`;
}
function estable(valor) {
  return JSON.stringify(valor, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
}
function getPath(objeto, clave) {
  let o = objeto;
  for (const k of clave.split(".")) {
    if (o && typeof o === "object" && k in o) o = o[k];
    else return undefined;
  }
  return o;
}
function leerJson(ruta) {
  if (!existsSync(ruta)) return null;
  const j = JSON.parse(readFileSync(ruta, "utf8")); // un JSON inválido lanza y lo informa quien llama
  return j && typeof j === "object" && !Array.isArray(j) ? j : null;
}
function esEnlace(ruta) {
  try {
    return lstatSync(ruta).isSymbolicLink();
  } catch {
    return false;
  }
}
// Scripts que un comando de hook necesita y no existen. Expande $HOME y $(cat "archivo") como lo hace el shell.
function faltantesDelComando(comando, home) {
  const faltan = [];
  const c = comando.split("${HOME}").join(home).split("$HOME").join(home).replace(/\$\(cat\s+"?([^")]+)"?\)/g, (_, f) => {
    try {
      return readFileSync(f, "utf8").trim();
    } catch {
      faltan.push(f);
      return "";
    }
  });
  for (const m of c.matchAll(/\/[^\s'"`]+\.(?:mjs|cjs|js|sh)\b/g)) if (!existsSync(m[0])) faltan.push(m[0]);
  return faltan;
}

// Valor canónico de una entrada del kit en su archivo real. null = no está. faltan = scripts o destinos rotos.
function leerEntrada({ tipo, ruta, dato }, c) {
  if (tipo === "archivo") {
    if (!existsSync(ruta)) return { valor: null, faltan: [] };
    return { valor: norm(readFileSync(ruta, "utf8"), c), faltan: [] };
  }
  if (tipo === "enlace") {
    if (!esEnlace(ruta)) return { valor: existsSync(ruta) ? "(no es enlace)" : null, faltan: [] };
    const destino = readlinkSync(ruta);
    return { valor: norm(destino, c), faltan: existsSync(destino) ? [] : [destino] };
  }
  const j = leerJson(ruta);
  if (tipo === "deny" || tipo === "allow-claude") {
    const lista = tipo === "deny" ? j?.permissions?.deny : j?.permissions?.allow;
    return { valor: Array.isArray(lista) && lista.includes(dato) ? dato : null, faltan: [] };
  }
  if (tipo === "sandbox-allow" || tipo === "sandbox-claude") {
    const clave = dato.slice(0, dato.indexOf("="));
    const v = getPath(j, clave);
    return { valor: v === undefined ? null : norm(`${clave}=${estable(v)}`, c), faltan: [] };
  }
  if (tipo === "compactacion") {
    const v = j?.autoCompactWindow;
    return { valor: v === undefined ? null : `autoCompactWindow=${estable(v)}`, faltan: [] };
  }
  if (tipo === "ajuste") {
    const v = j?.agent;
    return { valor: v === undefined ? null : `agent=${estable(v)}`, faltan: [] };
  }
  const marca = MARCAS_HOOK[tipo];
  if (!marca) throw new ErrorDoctor(`tipo de entrada desconocido: ${tipo}`);
  const hallados = [];
  const faltan = [];
  for (const [evento, lista] of Object.entries(j?.hooks ?? {})) {
    if (!Array.isArray(lista)) continue;
    for (const entrada of lista) {
      const comandos = (entrada?.hooks ?? []).filter((h) => typeof h?.command === "string" && h.command.includes(marca));
      if (!comandos.length) continue;
      hallados.push({ evento, entrada });
      for (const h of comandos) faltan.push(...faltantesDelComando(h.command, c.home));
    }
  }
  if (!hallados.length) return { valor: null, faltan: [] };
  return { valor: norm(estable(hallados), c), faltan };
}

function leerMarca(dir) {
  const ruta = path.join(dir, ".claude", MARCA);
  if (!existsSync(ruta)) return null;
  try {
    const m = JSON.parse(readFileSync(ruta, "utf8"));
    if (m && typeof m.entradas === "object") return m;
  } catch {
    // cae a "ilegible"
  }
  return "ilegible";
}

function versionKit() {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "desconocida";
  }
}

// Repos del proyecto: línea `repos: [a, b]` en AGENTS.md (como en el frontmatter de un plan); por defecto, solo la raíz.
export function leerRepos(proyecto) {
  const archivo = path.join(proyecto, "AGENTS.md");
  if (!existsSync(archivo)) return ["."];
  const m = readFileSync(archivo, "utf8").match(/^\s*(?:[-*]\s*)?(?:\*\*)?repos(?:\*\*)?:\s*\[?([^\]\n]*)\]?\s*$/im);
  if (!m) return ["."];
  const lista = m[1].split(",").map((s) => s.trim().replace(/^[`'"]|[`'"]$/g, "")).filter(Boolean);
  return lista.length ? lista : ["."];
}

// Instalación de referencia: install.sh --only claude --project en un HOME y proyecto temporales, con el
// AGENTS.md y verify del proyecto. Devuelve las entradas esperadas con su valor canónico (en la referencia).
function referencia(dir) {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-doctor-"));
  try {
    const home = path.join(base, "home");
    const proyecto = path.join(base, "proyecto");
    mkdirSync(path.join(home, ".claude"), { recursive: true });
    mkdirSync(proyecto);
    for (const f of ["AGENTS.md", "verify"]) if (existsSync(path.join(dir, f))) copyFileSync(path.join(dir, f), path.join(proyecto, f));
    const env = { ...process.env, HOME: home };
    for (const k of ["CODEX_HOME", "PI_CODING_AGENT_DIR", "FLUCASTR_MODELOS"]) delete env[k];
    const r = spawnSyncSeguro("bash", [path.join(RAIZ, "install.sh"), "--only", "claude", "--project", proyecto], {
      encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024, cwd: RAIZ, env, stdio: ["ignore", "pipe", "pipe"],
    });
    if (r.status !== 0) throw new ErrorDoctor(`no pude armar la instalación de referencia: ${ultimaLinea(`${r.stdout ?? ""}${r.stderr ?? ""}`)}`);
    const c = { proyecto, home };
    const manifiesto = path.join(home, ".flucastr-ai", "manifiesto.txt");
    if (!existsSync(manifiesto)) throw new ErrorDoctor("la referencia no dejó manifiesto");
    const esperadas = new Map();
    for (const linea of readFileSync(manifiesto, "utf8").split("\n")) {
      const [tipo, ruta = "", dato = ""] = linea.split("\t");
      const globalOk = TIPOS_GLOBALES.has(tipo) && ruta.startsWith(path.join(home, ".claude") + path.sep);
      const proyectoOk = TIPOS_PROYECTO.has(tipo) && ruta.startsWith(proyecto + path.sep) && ruta.includes(`${path.sep}.claude${path.sep}`);
      if (!globalOk && !proyectoOk) continue;
      if (tipo === "hook-compact" && dato !== "claude") continue;
      if (tipo === "compactacion" && !dato.startsWith("claude:")) continue;
      const rutaN = norm(ruta, c);
      const id = idDe(tipo, rutaN, dato);
      if (esperadas.has(id)) continue;
      esperadas.set(id, { id, tipo, rutaN, dato, valor: leerEntrada({ tipo, ruta, dato }, c).valor });
    }
    return [...esperadas.values()];
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

function clasificar(esperada, c, marca) {
  const ruta = denorm(esperada.rutaN, c);
  const conDato = ["deny", "allow-claude", "sandbox-allow", "sandbox-claude", "ajuste"].includes(esperada.tipo);
  const etiqueta = conDato ? `${DESCRIPCION[esperada.tipo]} ${esperada.dato}` : DESCRIPCION[esperada.tipo];
  const donde = esperada.rutaN.replace("{P}", ".").replace("{H}", "~");
  let real;
  try {
    real = leerEntrada({ tipo: esperada.tipo, ruta, dato: esperada.dato }, c);
  } catch (error) {
    return { nivel: "ROTO", tipo: esperada.tipo, mensaje: `no se puede leer ${donde}: ${error.message}` };
  }
  if (real.faltan.length) return { nivel: "ROTO", tipo: esperada.tipo, mensaje: `${etiqueta}: apunta a ${real.faltan.join(", ")}, que no existe` };
  if (esperada.valor === null) return null;
  // Mismo criterio de rutas que el valor real: si el proyecto es la raíz del kit, sus rutas también son {P} (D-13).
  const esperado = norm(denorm(esperada.valor, c), c);
  if (real.valor === null) return { nivel: "FALTANTE", tipo: esperada.tipo, mensaje: `falta ${etiqueta} en ${donde}` };
  if (real.valor === esperado) return { nivel: "OK", tipo: esperada.tipo };
  const par = { esperado: recortar(esperado), real: recortar(real.valor) };
  if (esperada.tipo === "archivo") {
    const generado = readFileSync(ruta, "utf8").startsWith(CABECERA_GENERADO);
    return { nivel: generado ? "ACTUALIZABLE" : "EDITADO", tipo: esperada.tipo, mensaje: `${etiqueta} distinto de la versión del kit`, ...par };
  }
  if (esperada.tipo === "enlace") {
    const hacia = denorm(real.valor, c);
    const dentro = hacia.startsWith(RAIZ + path.sep) || hacia === RAIZ;
    return { nivel: dentro ? "ACTUALIZABLE" : "EDITADO", tipo: esperada.tipo, mensaje: `${etiqueta} apunta a otro lugar`, ...par };
  }
  if (marca && marca.entradas?.[esperada.id] === hash(real.valor)) {
    return { nivel: "ACTUALIZABLE", tipo: esperada.tipo, mensaje: `${etiqueta} desactualizado (el kit cambió): reinstala`, ...par };
  }
  return { nivel: "EDITADO", tipo: esperada.tipo, mensaje: `${etiqueta} cambió desde la instalación: no se toca`, ...par };
}

// Revisa un proyecto (o repo) contra su referencia. `global` solo en la primera sección: agentes y enlaces de Claude.
export function revisar(dir, esperadas, { global }) {
  const c = { proyecto: dir, home: os.homedir() };
  const marca = leerMarca(dir);
  const hallazgos = [];
  let ok = 0;
  const propias = esperadas.filter((e) => (global ? TIPOS_GLOBALES.has(e.tipo) : TIPOS_PROYECTO.has(e.tipo)));
  for (const e of propias) {
    const h = clasificar(e, c, marca);
    if (!h) continue;
    if (h.nivel === "OK") ok += 1;
    else hallazgos.push({ ...h, entrada: e });
  }
  if (marca === "ilegible") hallazgos.push({ nivel: "ROTO", tipo: "marca", mensaje: `.claude/${MARCA} no es JSON válido` });
  else if (marca === null && propias.some((e) => TIPOS_PROYECTO.has(e.tipo))) {
    hallazgos.push({ nivel: "SIN VERSIÓN", tipo: "marca", mensaje: `instalación sin versión: falta .claude/${MARCA}` });
  }
  return { hallazgos, ok, marca };
}

function codigoDe(hallazgos) {
  if (hallazgos.some((h) => h.nivel === "EDITADO")) return 3;
  if (hallazgos.length) return 1;
  return 0;
}

function formatear(secciones, multiple) {
  const lineas = [];
  let ok = 0;
  const cuenta = {};
  const todos = [];
  for (const s of secciones) {
    if (multiple) lineas.push(`== ${s.nombre} (${s.dir}) ==`);
    const ordenados = [...s.hallazgos].sort((a, b) => ORDEN_NIVEL[a.nivel] - ORDEN_NIVEL[b.nivel]);
    if (!ordenados.length) lineas.push(`OK  ${s.nombre}: instalación sana (${s.ok} entradas)`);
    for (const h of ordenados) {
      lineas.push(`${h.nivel.padEnd(13)}${h.mensaje}`);
      if (h.esperado !== undefined) lineas.push(`             esperado: ${h.esperado}`, `             real:     ${h.real}`);
      cuenta[h.nivel] = (cuenta[h.nivel] ?? 0) + 1;
      todos.push(h);
    }
    ok += s.ok;
  }
  const resumen = Object.entries(ORDEN_NIVEL).map(([n]) => `${cuenta[n] ?? 0} ${n}`).join(", ");
  lineas.push(`Resumen: ${resumen}; ${ok} entradas OK; Pi y Codex no se revisan (fuera de alcance).`);
  if (!todos.length) lineas.push("Siguiente paso: ninguno (la instalación está sana).");
  else if (todos.some((h) => h.nivel === "EDITADO")) lineas.push("Siguiente paso: revisa los EDITADO a mano; el doctor no los sobrescribe.");
  else lineas.push(`Siguiente paso: bash install.sh --project "${secciones[0].dir}" (reinstala lo que falta)`);
  return `${lineas.join("\n")}\n`;
}

function marcar(proyecto, manifiesto) {
  const dir = path.resolve(proyecto);
  const c = { proyecto: dir, home: os.homedir() };
  const entradas = {};
  for (const linea of readFileSync(manifiesto, "utf8").split("\n")) {
    const [tipo, ruta = "", dato = ""] = linea.split("\t");
    if (!TIPOS_PROYECTO.has(tipo) || !ruta.startsWith(dir + path.sep) || !ruta.includes(`${path.sep}.claude${path.sep}`)) continue;
    if (tipo === "hook-compact" && dato !== "claude") continue;
    if (tipo === "compactacion" && !dato.startsWith("claude:")) continue;
    try {
      const { valor } = leerEntrada({ tipo, ruta, dato }, c);
      if (valor !== null) entradas[idDe(tipo, norm(ruta, c), dato)] = hash(valor);
    } catch {
      // una entrada ilegible queda sin marca; el doctor la reportará
    }
  }
  mkdirSync(path.join(dir, ".claude"), { recursive: true });
  writeFileSync(path.join(dir, ".claude", MARCA), `${JSON.stringify({ version: versionKit(), entradas }, null, 2)}\n`);
  process.stdout.write(`marca escrita: ${Object.keys(entradas).length} entradas (kit ${versionKit()})\n`);
  return 0;
}

function revisarProyecto(proyecto) {
  const repos = leerRepos(proyecto);
  const multiple = repos.length > 1 || repos[0] !== ".";
  const secciones = [];
  let esperadasGlobales = null;
  for (const repo of repos) {
    const dir = path.resolve(proyecto, repo);
    const nombre = repo === "." ? "proyecto" : repo;
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      secciones.push({ nombre, dir, hallazgos: [{ nivel: "FALTANTE", tipo: "repo", mensaje: `repo declarado en AGENTS.md no existe: ${repo}` }], ok: 0 });
      continue;
    }
    const esperadas = referencia(dir);
    if (esperadasGlobales === null) esperadasGlobales = esperadas;
    const r = revisar(dir, esperadas, { global: false });
    secciones.push({ nombre, dir, hallazgos: r.hallazgos, ok: r.ok });
  }
  // Agentes y enlaces globales: una sola vez, con la referencia de la primera sección.
  if (esperadasGlobales && secciones.length) {
    const g = revisar(path.resolve(proyecto, repos[0]), esperadasGlobales, { global: true });
    secciones[0].hallazgos.push(...g.hallazgos);
    secciones[0].ok += g.ok;
  }
  return { secciones, multiple };
}

// --fix: reinstala con install.sh (idempotente) y devuelve lo EDITADO tal como estaba. Antes de instalar se guarda
// el valor de cada EDITADO; después se restaura, y la marca conserva el hash antiguo para que siga siendo EDITADO.
const JSON_CLAVE = { "sandbox-allow": 1, "sandbox-claude": 1, compactacion: 1, ajuste: 1 };
function esDeMarca(entrada, marca) {
  return (entrada?.hooks ?? []).some((x) => typeof x?.command === "string" && x.command.includes(marca));
}
function entradasConMarca(hooks, marca) {
  const out = {};
  for (const [ev, lista] of Object.entries(hooks ?? {})) {
    if (!Array.isArray(lista)) continue;
    const mias = lista.filter((e) => esDeMarca(e, marca));
    if (mias.length) out[ev] = mias;
  }
  return out;
}
function aplicarHooks(hooks, marca, guardadas) {
  const h = { ...(hooks ?? {}) };
  for (const ev of new Set([...Object.keys(h), ...Object.keys(guardadas)])) {
    const resto = (Array.isArray(h[ev]) ? h[ev] : []).filter((e) => !esDeMarca(e, marca));
    const todas = [...resto, ...(guardadas[ev] ?? [])];
    if (todas.length) h[ev] = todas;
    else delete h[ev];
  }
  return h;
}
function setPath(objeto, clave, valor) {
  const ks = clave.split(".");
  let o = objeto;
  for (const k of ks.slice(0, -1)) {
    if (!o[k] || typeof o[k] !== "object") {
      if (valor === undefined) return;
      o[k] = {};
    }
    o = o[k];
  }
  const ultimo = ks.at(-1);
  if (valor === undefined) delete o[ultimo];
  else o[ultimo] = valor;
}

// Guarda el estado de cada EDITADO antes de instalar. Las reglas deny/allow no se guardan: el doctor solo
// comprueba su presencia, así que nunca son EDITADO.
function capturarEditados(editados) {
  const archivos = [];
  const enlaces = [];
  const json = new Map();
  for (const { h, dir } of editados) {
    const e = h.entrada;
    const ruta = denorm(e.rutaN, { proyecto: dir, home: os.homedir() });
    if (e.tipo === "archivo") archivos.push({ ruta, bytes: readFileSync(ruta, "utf8") });
    else if (e.tipo === "enlace") enlaces.push({ ruta, destino: readlinkSync(ruta) });
    else if (JSON_CLAVE[e.tipo] || MARCAS_HOOK[e.tipo]) {
      if (!json.has(ruta)) json.set(ruta, { antes: leerJson(ruta) ?? {}, cambios: [] });
      const { antes, cambios } = json.get(ruta);
      if (MARCAS_HOOK[e.tipo]) cambios.push({ marca: MARCAS_HOOK[e.tipo], hooks: entradasConMarca(antes.hooks, MARCAS_HOOK[e.tipo]) });
      else if (e.tipo === "compactacion") cambios.push({ clave: "autoCompactWindow", valor: antes.autoCompactWindow });
      else if (e.tipo === "ajuste") cambios.push({ clave: "agent", valor: antes.agent });
      else {
        const clave = e.dato.slice(0, e.dato.indexOf("="));
        cambios.push({ clave, valor: getPath(antes, clave) });
      }
    }
  }
  return { archivos, enlaces, json };
}

function restaurarEditados({ archivos, enlaces, json }) {
  for (const a of archivos) writeFileSync(a.ruta, a.bytes);
  for (const l of enlaces) {
    if (esEnlace(l.ruta) && readlinkSync(l.ruta) !== l.destino) {
      rmSync(l.ruta, { force: true });
      symlinkSync(l.destino, l.ruta);
    }
  }
  for (const [ruta, { cambios }] of json) {
    const j = leerJson(ruta) ?? {};
    for (const c of cambios) {
      if (c.marca) j.hooks = aplicarHooks(j.hooks, c.marca, c.hooks);
      else setPath(j, c.clave, c.valor);
    }
    writeFileSync(ruta, `${JSON.stringify(j, null, 2)}\n`);
  }
}

// Devuelve la marca a su estado antiguo para un id EDITADO: el hash que tenía, o ninguno si no lo tenía.
function restaurarMarca(dir, id, antigua) {
  const actual = leerMarca(dir);
  if (!actual || actual === "ilegible") return;
  if (antigua && antigua !== "ilegible" && id in antigua.entradas) actual.entradas[id] = antigua.entradas[id];
  else delete actual.entradas[id];
  writeFileSync(path.join(dir, ".claude", MARCA), `${JSON.stringify({ version: actual.version, entradas: actual.entradas }, null, 2)}\n`);
}

function arreglar(proyecto, secciones, multiple) {
  const esArreglable = (h) => h.nivel !== "EDITADO" && h.tipo !== "repo";
  const arreglables = secciones.filter((s) => s.hallazgos.some(esArreglable));
  const editados = secciones.flatMap((s) => s.hallazgos.filter((h) => h.nivel === "EDITADO").map((h) => ({ h, dir: s.dir })));
  if (!arreglables.length) {
    process.stdout.write(formatear(secciones, multiple));
    return codigoDe(secciones.flatMap((s) => s.hallazgos));
  }
  const lineas = ["--fix: haría lo siguiente (lo EDITADO no se toca):"];
  for (const s of arreglables) {
    lineas.push(`  ${s.nombre}: reinstalar con install.sh --only claude --project`);
    for (const h of s.hallazgos.filter(esArreglable)) lineas.push(`    ${h.nivel.padEnd(13)}${h.mensaje}`);
  }
  for (const { h } of editados) lineas.push(`    EDITADO      se conserva: ${h.mensaje}`);
  process.stdout.write(`${lineas.join("\n")}\n`);

  const marcasAntes = new Map(secciones.map((s) => [s.dir, leerMarca(s.dir)]));
  const capturas = capturarEditados(editados);
  // El instalador da un hook por presente aunque su ruta esté rota: se quitan las entradas rotas para que se reescriban.
  for (const s of secciones) {
    for (const h of s.hallazgos) {
      if (h.nivel !== "ROTO" || !h.entrada || !MARCAS_HOOK[h.entrada.tipo]) continue;
      const ruta = denorm(h.entrada.rutaN, { proyecto: s.dir, home: os.homedir() });
      const j = leerJson(ruta);
      if (!j) continue;
      j.hooks = aplicarHooks(j.hooks, MARCAS_HOOK[h.entrada.tipo], {});
      writeFileSync(ruta, `${JSON.stringify(j, null, 2)}\n`);
    }
  }
  for (const s of arreglables) {
    const r = spawnSyncSeguro("bash", [path.join(RAIZ, "install.sh"), "--only", "claude", "--project", s.dir], {
      encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024, cwd: RAIZ, env: process.env, stdio: ["ignore", "pipe", "pipe"],
    });
    if (r.status !== 0) throw new ErrorDoctor(`install.sh falló al reparar ${s.dir}: ${ultimaLinea(`${r.stdout ?? ""}${r.stderr ?? ""}`)}`);
  }
  restaurarEditados(capturas);
  for (const { h, dir } of editados) {
    if (TIPOS_PROYECTO.has(h.entrada.tipo)) restaurarMarca(dir, h.entrada.id, marcasAntes.get(dir));
  }

  const { secciones: despues, multiple: multi } = revisarProyecto(proyecto);
  process.stdout.write("--- después de --fix ---\n");
  process.stdout.write(formatear(despues, multi));
  return codigoDe(despues.flatMap((s) => s.hallazgos));
}

function principal(argv) {
  if (argv[0] === "marcar") {
    if (argv.length !== 3) throw new ErrorDoctor("uso: kit-doctor.mjs marcar <proyecto> <manifiesto>");
    return marcar(argv[1], argv[2]);
  }
  if (argv.length === 1 && argv[0] === "--skills") {
    const hallazgos = revisarSkillsInstaladas({ raizKit: RAIZ });
    process.stdout.write(textoSkillsInstaladas(hallazgos));
    return hallazgos.length ? 1 : 0;
  }
  const opciones = argv.filter((a) => a.startsWith("--"));
  const extra = opciones.filter((a) => a !== "--fix");
  if (extra.length) throw new ErrorDoctor(`opción desconocida: ${extra[0]}\nUso: scripts/kit doctor [proyecto] [--fix]`);
  const posicion = argv.filter((a) => !a.startsWith("--"));
  if (posicion.length > 1) throw new ErrorDoctor("uso: scripts/kit doctor [proyecto] [--fix]");
  const proyecto = path.resolve(posicion[0] ?? process.cwd());
  if (!existsSync(proyecto) || !statSync(proyecto).isDirectory()) throw new ErrorDoctor(`no es una carpeta: ${proyecto}`);
  if (!existsSync(path.join(proyecto, ".git")) && !existsSync(path.join(proyecto, "AGENTS.md"))) {
    throw new ErrorDoctor(`${proyecto} no es un proyecto git ni tiene AGENTS.md; nada que revisar`);
  }
  const { secciones, multiple } = revisarProyecto(proyecto);
  if (opciones.includes("--fix")) return arreglar(proyecto, secciones, multiple);
  process.stdout.write(formatear(secciones, multiple));
  const todos = secciones.flatMap((s) => s.hallazgos);
  return codigoDe(todos);
}

// Solo al ejecutarse como script; los tests importan las funciones sin disparar la revisión.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = principal(process.argv.slice(2));
  } catch (error) {
    const codigo = error instanceof ErrorDoctor ? error.codigo : 2;
    process.stderr.write(`kit doctor: ${error.message}\n`);
    process.exitCode = codigo;
  }
}
