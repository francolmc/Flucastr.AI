#!/usr/bin/env node
// Doctor de la instalación del kit (P14). Compara lo que el kit deja en un proyecto con una instalación de
// referencia armada en un HOME y un proyecto temporales (D-03). Solo lee, salvo `marcar` y `marcar-global` (escriben marcas).
// Uso: scripts/kit doctor [proyecto] [--fix]      node runtime/kit-doctor.mjs marcar <proyecto> <manifiesto>
//      node runtime/kit-doctor.mjs marcar-global <marca> <manifiesto>   (install.sh; huella de lo que el kit escribió)
//      scripts/kit doctor --skills   revisa solo las skills instaladas (Claude Code, Pi, Codex) contra core/skills/; sale 1 si hay hallazgos
//      scripts/kit doctor <proyecto> --init [--apply]   (D-01) plan, o aplica: instala,
//      mueve OpenSpec y v1 a old/ (sin borrar), crea changes/ e ignora los ajustes locales. Nunca con --fix.
// Salidas: 0 sana · 1 hallazgos corregibles · 2 uso o entorno · 3 hay EDITADO (no se toca; decide la persona).
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../tools/spawn/sync-seguro.mjs";
import { revisarSkillsInstaladas, textoSkillsInstaladas } from "../tools/check/skills-instaladas.mjs";
import { HERRAMIENTAS, NOMBRE, carpetaExiste, carpetasDe, herramientaDe, huellasDeArbol, presentesDe, valorCompactacionPi } from "./doctor/herramientas.mjs";
import { buscarRestos, detectarRestos } from "./doctor/restos.mjs";
import { aplicarInicializar, buscarCitas, motivoRechazo, planificarInicializar, reposHijos, textoAplicado, textoPlan } from "./doctor/inicializar.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Marca de versión del proyecto (D-15): .flucastr/lock.json. La antigua .claude/flucastr.lock.json se lee si falta la nueva (D-16).
const MARCA = ".flucastr/lock.json";
const MARCA_ANTIGUA = ".claude/flucastr.lock.json";
const TIPOS_PROYECTO = new Set(["deny", "allow-claude", "sandbox-allow", "sandbox-claude", "hook-permisos", "hook-progreso", "hook-termino", "hook-compact", "compactacion", "ajuste"]);
const TIPOS_GLOBALES = new Set(["archivo", "enlace", "directorio"]);
// Entradas de Codex y Pi que el doctor compara con la referencia (además de las de Claude Code).
const TIPOS_OTRAS = new Set(["archivo", "enlace", "directorio", "codex-reglas", "hook-compact", "compactacion"]);
// Entradas que la marca global guarda con su huella (D-04): lo que el kit escribió como archivo o copia.
const TIPOS_HUELLA = new Set(["archivo", "codex-reglas", "directorio"]);
// Marca de cada hook del kit dentro de su comando.
const MARCAS_HOOK = { "hook-permisos": "permissions-hook.mjs", "hook-progreso": "progress-hook.mjs", "hook-termino": "subagent-stop-hook.mjs", "hook-compact": "/scripts/after-compact.mjs" };
const ORDEN_NIVEL = { ROTO: 0, EDITADO: 1, "SIN VERSIÓN": 2, FALTANTE: 3, ACTUALIZABLE: 4 };
const DESCRIPCION = {
  deny: "regla deny", "allow-claude": "regla allow", "sandbox-allow": "ajuste de sandbox", "sandbox-claude": "ajuste de sandbox",
  "hook-permisos": "hook de permisos", "hook-progreso": "hook de progreso", "hook-termino": "hook de término",
  "hook-compact": "hook de compactación", compactacion: "compactación automática", ajuste: "agente predeterminado",
  archivo: "archivo", enlace: "enlace", directorio: "copia de skill", "codex-reglas": "reglas de Codex",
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

// Rutas: en la marca y en la referencia, el proyecto, las carpetas de Codex y Pi y el HOME se escriben como
// {P}, {CODEX}, {PI} y {H}. Las carpetas van antes que el HOME, que las contiene por defecto.
function norm(texto, c) {
  let t = texto.split(c.proyecto).join("{P}");
  if (c.codex) t = t.split(c.codex).join("{CODEX}");
  if (c.pi) t = t.split(c.pi).join("{PI}");
  return t.split(c.home).join("{H}");
}
function denorm(texto, c) {
  return texto.split("{P}").join(c.proyecto).split("{CODEX}").join(c.codex ?? "{CODEX}").split("{PI}").join(c.pi ?? "{PI}").split("{H}").join(c.home);
}
// Contexto de un proyecto: sus rutas y las del HOME y las carpetas reales de Codex y Pi.
function contexto(dir) {
  return { proyecto: dir, home: os.homedir(), ...carpetasDe(os.homedir()) };
}
// Ruta para mostrar: ~ por el HOME, y la carpeta de Codex o Pi aunque esté fuera del HOME.
function mostrar(rutaN, c) {
  const cola = (ruta) => (ruta.startsWith(`${c.home}${path.sep}`) ? `~${ruta.slice(c.home.length)}` : ruta);
  return rutaN.replace("{P}", ".").replace("{CODEX}", cola(c.codex)).replace("{PI}", cola(c.pi)).replace("{H}", "~");
}
function claveDato(tipo, dato) {
  return tipo === "compactacion" && !dato.startsWith("pi:") ? "claude" : dato;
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
  // Una ruta entre comillas se lee entera (puede llevar espacios); el resto del comando, con el patrón sin espacios.
  const sinComillas = c.replace(/"([^"]*)"|'([^']*)'/g, (_, doble, simple) => {
    const ruta = doble ?? simple;
    if (ruta.startsWith("/") && /\.(?:mjs|cjs|js|sh)$/.test(ruta) && !existsSync(ruta)) faltan.push(ruta);
    return " ";
  });
  for (const m of sinComillas.matchAll(/\/[^\s'"`]+\.(?:mjs|cjs|js|sh)\b/g)) if (!existsSync(m[0])) faltan.push(m[0]);
  return faltan;
}

// Valor canónico de una entrada del kit en su archivo real. null = no está. faltan = scripts o destinos rotos.
function leerEntrada({ tipo, ruta, dato }, c) {
  if (tipo === "archivo" || tipo === "codex-reglas") {
    if (!existsSync(ruta)) return { valor: null, faltan: [] };
    return { valor: norm(readFileSync(ruta, "utf8"), c), faltan: [] };
  }
  if (tipo === "directorio") {
    if (!existsSync(ruta)) return { valor: null, faltan: [] };
    return { valor: norm(estable(huellasDeArbol(ruta)), c), faltan: [] };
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
  if (tipo === "compactacion" && dato.startsWith("pi:")) return { valor: valorCompactacionPi(j, dato), faltan: [] };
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

// Manda la nueva; sin ella, la antigua (sin hallazgo). null si no hay ninguna.
function leerMarca(dir) {
  const nueva = path.join(dir, MARCA);
  const ruta = existsSync(nueva) ? nueva : path.join(dir, MARCA_ANTIGUA);
  if (!existsSync(ruta)) return null;
  try {
    const m = JSON.parse(readFileSync(ruta, "utf8"));
    if (m && typeof m.entradas === "object") return m;
  } catch {
    // cae a "ilegible"
  }
  return "ilegible";
}

// Marca global (D-04): ~/.flucastr-ai/marca.json. null si no existe, "ilegible" si no es JSON válido, o su contenido.
function leerMarcaGlobal() {
  const ruta = path.join(os.homedir(), ".flucastr-ai", "marca.json");
  if (!existsSync(ruta)) return null;
  try {
    const m = JSON.parse(readFileSync(ruta, "utf8"));
    if (m && typeof m.archivos === "object") return m;
  } catch {
    // cae a "ilegible"
  }
  return "ilegible";
}

// Huella de un archivo o de una copia de skill, como la guarda la marca global; null si no se puede leer.
function huellaDe(tipo, ruta) {
  try {
    return tipo === "directorio" ? hash(estable(huellasDeArbol(ruta))) : hash(readFileSync(ruta));
  } catch {
    return null;
  }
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

// Manifiesto de la instalación real (HOME del usuario): su modo y si registra Codex o Pi.
function manifiestoReal() {
  const ruta = path.join(os.homedir(), ".flucastr-ai", "manifiesto.txt");
  return existsSync(ruta) ? readFileSync(ruta, "utf8") : "";
}
// Modo de la instalación: la primera línea `modo` (sin línea, es repo).
function modoInstalado(manifiesto) {
  const [tipo, valor = ""] = manifiesto.split("\n", 1)[0].split("\t");
  return tipo === "modo" && valor ? valor : "repo";
}
// Línea de Codex o Pi en el manifiesto (D-08), con las carpetas reales (herramientas.mjs).
function esDeOtraHerramienta(linea) {
  const [tipo, ruta = "", dato = ""] = linea.split("\t");
  return herramientaDe({ tipo, ruta, dato }, carpetasDe(os.homedir())) !== "claude";
}
// Codex o Pi registrados: --only claude los quitaría, así que --fix no lo pasa (D-02).
function registraOtrasHerramientas(manifiesto) {
  return manifiesto.split("\n").some((linea) => esDeOtraHerramienta(linea));
}
// Argumentos de install.sh: solo Claude salvo que el manifiesto registre Codex o Pi (D-02); con --copy si es descarga.
function argumentosInstalar(manifiesto, proyecto) {
  const args = [path.join(RAIZ, "install.sh")];
  if (modoInstalado(manifiesto) === "descarga") args.push("--copy");
  if (!registraOtrasHerramientas(manifiesto)) args.push("--only", "claude");
  args.push("--project", proyecto);
  return args;
}

// Instalación de referencia: install.sh --only claude --project en un HOME y proyecto temporales, con el
// AGENTS.md y verify del proyecto. Devuelve las entradas esperadas con su valor canónico (en la referencia).
// Usa el modo de la instalación real: un modo descarga se compara contra una referencia descarga.
// Solo se arma la referencia de las herramientas presentes: Codex o Pi con su carpeta en la referencia (CODEX_HOME
// y PI_CODING_AGENT_DIR dentro del HOME temporal). Con solo Claude Code, la referencia es --only claude, como antes.
function referencia(dir, presentes) {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-doctor-"));
  try {
    const home = path.join(base, "home");
    const proyecto = path.join(base, "proyecto");
    mkdirSync(path.join(home, ".claude"), { recursive: true });
    mkdirSync(proyecto);
    const carpetas = carpetasDe(home, {});
    for (const h of ["codex", "pi"]) if (presentes.has(h)) mkdirSync(carpetas[h], { recursive: true });
    for (const f of ["AGENTS.md", "verify"]) if (existsSync(path.join(dir, f))) copyFileSync(path.join(dir, f), path.join(proyecto, f));
    const env = { ...process.env, HOME: home, CODEX_HOME: carpetas.codex, PI_CODING_AGENT_DIR: carpetas.pi };
    delete env.FLUCASTR_MODELOS;
    const modo = modoInstalado(manifiestoReal()) === "descarga" ? ["--copy"] : [];
    const solo = presentes.size === 1 ? ["--only", "claude"] : [];
    const r = spawnSyncSeguro("bash", [path.join(RAIZ, "install.sh"), ...modo, ...solo, "--project", proyecto], {
      encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024, cwd: RAIZ, env, stdio: ["ignore", "pipe", "pipe"],
    });
    if (r.status !== 0) throw new ErrorDoctor(`no pude armar la instalación de referencia: ${ultimaLinea(`${r.stdout ?? ""}${r.stderr ?? ""}`)}`);
    const c = { proyecto, home, ...carpetas };
    const manifiesto = path.join(home, ".flucastr-ai", "manifiesto.txt");
    if (!existsSync(manifiesto)) throw new ErrorDoctor("la referencia no dejó manifiesto");
    const esperadas = new Map();
    for (const linea of readFileSync(manifiesto, "utf8").split("\n")) {
      const [tipo, ruta = "", dato = ""] = linea.split("\t");
      const herramienta = herramientaDe({ tipo, ruta, dato }, carpetas);
      if (!presentes.has(herramienta)) continue;
      if (herramienta === "claude") {
        const globalOk = TIPOS_GLOBALES.has(tipo) && ruta.startsWith(path.join(home, ".claude") + path.sep);
        const proyectoOk = TIPOS_PROYECTO.has(tipo) && ruta.startsWith(proyecto + path.sep) && ruta.includes(`${path.sep}.claude${path.sep}`);
        if (!globalOk && !proyectoOk) continue;
        if (tipo === "hook-compact" && dato !== "claude") continue;
        if (tipo === "compactacion" && !dato.startsWith("claude:")) continue;
      } else if (!TIPOS_OTRAS.has(tipo) || !(ruta.startsWith(home + path.sep) || ruta.startsWith(proyecto + path.sep))) {
        continue;
      }
      const rutaN = norm(ruta, c);
      const id = idDe(tipo, rutaN, dato);
      if (esperadas.has(id)) continue;
      esperadas.set(id, { id, tipo, rutaN, dato, herramienta, valor: leerEntrada({ tipo, ruta, dato }, c).valor });
    }
    return [...esperadas.values()];
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

function clasificar(esperada, c, marca, marcaGlobal) {
  const ruta = denorm(esperada.rutaN, c);
  const conDato = ["deny", "allow-claude", "sandbox-allow", "sandbox-claude", "ajuste"].includes(esperada.tipo);
  const etiqueta = conDato ? `${DESCRIPCION[esperada.tipo]} ${esperada.dato}` : DESCRIPCION[esperada.tipo];
  const donde = mostrar(esperada.rutaN, c);
  // Codex y Pi van con el nombre de su herramienta, para que el hallazgo diga de cuál es.
  const pre = esperada.herramienta && esperada.herramienta !== "claude" ? `${NOMBRE[esperada.herramienta]}: ` : "";
  const h = (nivel, mensaje, extra = {}) => ({ nivel, tipo: esperada.tipo, herramienta: esperada.herramienta ?? "claude", mensaje: `${pre}${mensaje}`, ...extra });
  let real;
  try {
    real = leerEntrada({ tipo: esperada.tipo, ruta, dato: esperada.dato }, c);
  } catch (error) {
    return h("ROTO", `no se puede leer ${donde}: ${error.message}`);
  }
  if (real.faltan.length) return h("ROTO", `${etiqueta}: apunta a ${real.faltan.join(", ")}, que no existe`);
  if (esperada.valor === null) return null;
  // Mismo criterio de rutas que el valor real: si el proyecto es la raíz del kit, sus rutas también son {P} (D-13).
  const esperado = norm(denorm(esperada.valor, c), c);
  if (real.valor === null) return h("FALTANTE", `falta ${etiqueta} en ${donde}`);
  if (real.valor === esperado) return { nivel: "OK", tipo: esperada.tipo, herramienta: esperada.herramienta ?? "claude" };
  const par = { esperado: recortar(esperado), real: recortar(real.valor) };
  if (TIPOS_HUELLA.has(esperada.tipo)) {
    // Sigue como el kit lo escribió (la marca global guarda su huella): es una versión antigua y --fix la renueva.
    // Si cambió, lo editó la persona: EDITADO y no se toca. Sin marca global (instalación previa), también EDITADO.
    const huella = huellaDe(esperada.tipo, ruta);
    if (marcaGlobal && marcaGlobal !== "ilegible" && huella !== null && marcaGlobal.archivos[ruta] === huella) {
      return h("ACTUALIZABLE", `${etiqueta} ${donde} desactualizado (el kit cambió): reinstala`, par);
    }
    const sinMarca = marcaGlobal === null ? " (instalación sin marca global: bash install.sh la registra)" : "";
    return h("EDITADO", `${etiqueta} ${donde} cambió desde la instalación: no se toca${sinMarca}`, par);
  }
  if (esperada.tipo === "enlace") {
    const hacia = denorm(real.valor, c);
    const dentro = hacia.startsWith(RAIZ + path.sep) || hacia === RAIZ;
    return h(dentro ? "ACTUALIZABLE" : "EDITADO", `${etiqueta} apunta a otro lugar`, par);
  }
  if (marca && marca.entradas?.[esperada.id] === hash(real.valor)) {
    return h("ACTUALIZABLE", `${etiqueta} desactualizado (el kit cambió): reinstala`, par);
  }
  return h("EDITADO", `${etiqueta} cambió desde la instalación: no se toca`, par);
}

// Ámbito: lo de Claude Code va como antes; lo de Codex y Pi, al proyecto si cuelga de {P} y, si no, al HOME.
const enProyecto = (e) => e.rutaN.startsWith("{P}");
const esGlobal = (e) => (e.herramienta === "claude" || !e.herramienta ? TIPOS_GLOBALES.has(e.tipo) : !enProyecto(e));
const esDeProyecto = (e) => (e.herramienta === "claude" || !e.herramienta ? TIPOS_PROYECTO.has(e.tipo) : enProyecto(e));

// Revisa un proyecto (o repo) contra su referencia. `global` solo en la primera sección: agentes y enlaces globales.
export function revisar(dir, esperadas, { global }) {
  const c = contexto(dir);
  const marca = leerMarca(dir);
  const marcaGlobal = leerMarcaGlobal();
  const hallazgos = [];
  const okPor = { claude: 0, codex: 0, pi: 0 };
  const propias = esperadas.filter((e) => (global ? esGlobal(e) : esDeProyecto(e)));
  for (const e of propias) {
    const h = clasificar(e, c, marca, marcaGlobal);
    if (!h) continue;
    if (h.nivel === "OK") okPor[e.herramienta ?? "claude"] += 1;
    else hallazgos.push({ ...h, entrada: e });
  }
  if (marca === "ilegible") hallazgos.push({ nivel: "ROTO", tipo: "marca", herramienta: "claude", mensaje: `${MARCA} no es JSON válido` });
  if (global && marcaGlobal === "ilegible") hallazgos.push({ nivel: "ROTO", tipo: "marca", herramienta: "claude", mensaje: "~/.flucastr-ai/marca.json no es JSON válido" });
  else if (marca === null && propias.some((e) => (e.herramienta ?? "claude") === "claude" && TIPOS_PROYECTO.has(e.tipo))) {
    hallazgos.push({ nivel: "SIN VERSIÓN", tipo: "marca", herramienta: "claude", mensaje: `instalación sin versión: falta ${MARCA}` });
  }
  const ok = Object.values(okPor).reduce((a, b) => a + b, 0);
  return { hallazgos, ok, okPor, marca };
}

function codigoDe(hallazgos) {
  if (hallazgos.some((h) => h.nivel === "EDITADO")) return 3;
  if (hallazgos.length) return 1;
  return 0;
}

// Informe: por sección, los hallazgos y luego una línea «sana» por herramienta (o «no instalada» si el manifiesto
// no la registra, en la primera sección).
// `sinKit`: línea SIN INICIALIZAR de un proyecto sin el kit (A1); reemplaza el OK de Claude Code y el siguiente paso.
function formatear(secciones, multiple, presentes, restos = [], sinKit = null) {
  const lineas = sinKit ? [sinKit] : [];
  let ok = 0;
  const cuenta = {};
  const todos = [];
  secciones.forEach((s, indice) => {
    if (multiple) lineas.push(`== ${s.nombre} (${s.dir}) ==`);
    const ordenados = [...s.hallazgos].sort((a, b) => ORDEN_NIVEL[a.nivel] - ORDEN_NIVEL[b.nivel]);
    for (const h of ordenados) {
      lineas.push(`${h.nivel.padEnd(13)}${h.mensaje}`);
      if (h.esperado !== undefined) lineas.push(`             esperado: ${h.esperado}`, `             real:     ${h.real}`);
      cuenta[h.nivel] = (cuenta[h.nivel] ?? 0) + 1;
      todos.push(h);
    }
    for (const t of HERRAMIENTAS) {
      if (t !== "claude" && !presentes.has(t)) {
        // Con carpeta pero sin registro en el manifiesto: aviso, no hallazgo; --fix no la instala (D-12).
        if (indice === 0) lineas.push(`${NOMBRE[t]}: ${carpetaExiste(t, carpetasDe(os.homedir())) ? "presente sin el kit (instalar: bash install.sh)" : "no instalada"}`);
        continue;
      }
      if (ordenados.some((h) => (h.herramienta ?? "claude") === t)) continue;
      if (t === "claude") {
        if (!sinKit) lineas.push(`OK  ${s.nombre}: instalación sana (${s.okPor.claude} entradas)`);
      }
      else if (s.okPor[t]) lineas.push(`OK  ${NOMBRE[t]}: instalación sana (${s.okPor[t]} entradas)`);
    }
    ok += s.ok;
  });
  // Restos y dudas: se informan, pero no entran en el resumen ni cambian el código de salida (A2).
  for (const h of restos) lineas.push(`${h.nivel.padEnd(13)}${h.texto}`);
  const resumen = Object.entries(ORDEN_NIVEL).map(([n]) => `${cuenta[n] ?? 0} ${n}`).join(", ");
  lineas.push(`Resumen: ${resumen}; ${ok} entradas OK.`);
  if (sinKit) lineas.push(`Siguiente paso: scripts/kit doctor "${secciones[0].dir}" --init`);
  else if (!todos.length) lineas.push("Siguiente paso: ninguno (la instalación está sana).");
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
  escribirMarca(dir, { version: versionKit(), entradas });
  process.stdout.write(`marca escrita: ${Object.keys(entradas).length} entradas (kit ${versionKit()})\n`);
  return 0;
}

// `marcar-global <marca> <manifiesto>`: guarda la huella de cada archivo y copia de skill del manifiesto que existe
// ahora (install.sh la llama al final). La marca se identifica por «flucastr-ai:generado», como los archivos del kit,
// para que uninstall.sh la borre. No entra la propia marca.
function marcarGlobal(destino, manifiesto) {
  const archivos = {};
  for (const linea of readFileSync(manifiesto, "utf8").split("\n")) {
    const [tipo, ruta = ""] = linea.split("\t");
    if (!ruta || ruta === destino || !TIPOS_HUELLA.has(tipo)) continue;
    const huella = huellaDe(tipo, ruta);
    if (huella !== null) archivos[ruta] = huella;
  }
  mkdirSync(path.dirname(destino), { recursive: true });
  writeFileSync(destino, `${JSON.stringify({ generado: "flucastr-ai:generado", version: versionKit(), archivos }, null, 2)}\n`);
  process.stdout.write(`${Object.keys(archivos).length} archivos (kit ${versionKit()})\n`);
  return 0;
}

function revisarProyecto(proyecto) {
  const repos = leerRepos(proyecto);
  const multiple = repos.length > 1 || repos[0] !== ".";
  const secciones = [];
  // Herramientas que el manifiesto registra en este HOME: Claude Code siempre; Codex y Pi solo si están instaladas.
  const presentes = presentesDe(manifiestoReal(), carpetasDe(os.homedir()));
  let esperadasGlobales = null;
  for (const repo of repos) {
    const dir = path.resolve(proyecto, repo);
    const nombre = repo === "." ? "proyecto" : repo;
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      secciones.push({ nombre, dir, hallazgos: [{ nivel: "FALTANTE", tipo: "repo", herramienta: "claude", mensaje: `repo declarado en AGENTS.md no existe: ${repo}` }], ok: 0, okPor: { claude: 0, codex: 0, pi: 0 } });
      continue;
    }
    const esperadas = referencia(dir, presentes);
    if (esperadasGlobales === null) esperadasGlobales = esperadas;
    const r = revisar(dir, esperadas, { global: false });
    secciones.push({ nombre, dir, hallazgos: r.hallazgos, ok: r.ok, okPor: r.okPor });
  }
  // Agentes, enlaces y ajustes globales: una sola vez, con la referencia de la primera sección.
  if (esperadasGlobales && secciones.length) {
    const g = revisar(path.resolve(proyecto, repos[0]), esperadasGlobales, { global: true });
    secciones[0].hallazgos.push(...g.hallazgos.map((h) => ({ ...h, global: true })));
    secciones[0].ok += g.ok;
    for (const t of HERRAMIENTAS) secciones[0].okPor[t] += g.okPor[t];
  }
  return { secciones, multiple, presentes };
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
  const carpetas = [];
  const json = new Map();
  for (const { h, dir } of editados) {
    const e = h.entrada;
    const ruta = denorm(e.rutaN, contexto(dir));
    if (e.tipo === "archivo" || e.tipo === "codex-reglas") archivos.push({ ruta, bytes: readFileSync(ruta, "utf8") });
    else if (e.tipo === "enlace") enlaces.push({ ruta, destino: readlinkSync(ruta) });
    else if (e.tipo === "directorio") carpetas.push({ ruta, archivos: capturarArbol(ruta) });
    else if (e.tipo === "compactacion" && e.dato.startsWith("pi:")) {
      // La compactación de Pi es de su modelo: se guarda y restaura ese objeto, no la clave de Claude Code.
      if (!json.has(ruta)) json.set(ruta, { antes: leerJson(ruta) ?? {}, cambios: [] });
      const modelo = e.dato.slice("pi:".length, e.dato.lastIndexOf("="));
      json.get(ruta).cambios.push({ modelo, valor: json.get(ruta).antes.compaction?.modelOverrides?.[modelo] });
    } else if (JSON_CLAVE[e.tipo] || MARCAS_HOOK[e.tipo]) {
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
  return { archivos, enlaces, carpetas, json };
}

// Archivos de una carpeta copiada (ruta relativa → bytes), para devolverla tal como estaba.
function capturarArbol(dir, base = dir, salida = {}) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) capturarArbol(p, base, salida);
    else if (e.isFile()) salida[path.relative(base, p)] = readFileSync(p);
  }
  return salida;
}

function restaurarEditados({ archivos, enlaces, carpetas, json }) {
  for (const a of archivos) writeFileSync(a.ruta, a.bytes);
  for (const l of enlaces) {
    if (esEnlace(l.ruta) && readlinkSync(l.ruta) !== l.destino) {
      rmSync(l.ruta, { force: true });
      symlinkSync(l.destino, l.ruta);
    }
  }
  for (const k of carpetas) {
    rmSync(k.ruta, { recursive: true, force: true });
    for (const [rel, bytes] of Object.entries(k.archivos)) {
      mkdirSync(path.dirname(path.join(k.ruta, rel)), { recursive: true });
      writeFileSync(path.join(k.ruta, rel), bytes);
    }
  }
  for (const [ruta, { cambios }] of json) {
    const j = leerJson(ruta) ?? {};
    for (const c of cambios) {
      if (c.marca) j.hooks = aplicarHooks(j.hooks, c.marca, c.hooks);
      else if (c.modelo !== undefined) {
        j.compaction ??= {};
        j.compaction.modelOverrides ??= {};
        if (c.valor === undefined) delete j.compaction.modelOverrides[c.modelo];
        else j.compaction.modelOverrides[c.modelo] = c.valor;
      } else setPath(j, c.clave, c.valor);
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
  escribirMarca(dir, { version: actual.version, entradas: actual.entradas });
}

// Escribe la marca nueva y quita la antigua (D-16): queda una sola marca por proyecto.
function escribirMarca(dir, marca) {
  mkdirSync(path.dirname(path.join(dir, MARCA)), { recursive: true });
  writeFileSync(path.join(dir, MARCA), `${JSON.stringify(marca, null, 2)}\n`);
  rmSync(path.join(dir, MARCA_ANTIGUA), { force: true });
}

function arreglar(proyecto, secciones, multiple, presentes) {
  const esArreglable = (h) => h.nivel !== "EDITADO" && h.tipo !== "repo";
  const arreglables = secciones.filter((s) => s.hallazgos.some(esArreglable));
  const editados = secciones.flatMap((s) => s.hallazgos.filter((h) => h.nivel === "EDITADO").map((h) => ({ h, dir: s.dir })));
  if (!arreglables.length) {
    process.stdout.write(formatear(secciones, multiple, presentes));
    return codigoDe(secciones.flatMap((s) => s.hallazgos));
  }
  const lineas = ["--fix: haría lo siguiente (lo EDITADO no se toca):"];
  for (const s of arreglables) {
    lineas.push(`  ${s.nombre}: reinstalar con install.sh (--project; Codex y Pi solo si el manifiesto los registra)`);
    for (const h of s.hallazgos.filter(esArreglable)) lineas.push(`    ${h.nivel.padEnd(13)}${h.mensaje}`);
  }
  for (const { h } of editados) lineas.push(`    EDITADO      se conserva: ${h.mensaje}`);
  process.stdout.write(`${lineas.join("\n")}\n`);

  const marcasAntes = new Map(secciones.map((s) => [s.dir, leerMarca(s.dir)]));
  const capturas = capturarEditados(editados);
  // El instalador da un hook por presente aunque su ruta esté rota: se quitan las entradas rotas para que se reescriban.
  for (const s of secciones) {
    for (const h of s.hallazgos) {
      // Un enlace roto (apunta a un destino que no existe) se quita para que el instalador lo vuelva a crear.
      if (h.nivel === "ROTO" && h.entrada?.tipo === "enlace") {
        const ruta = denorm(h.entrada.rutaN, contexto(s.dir));
        if (lstatSync(ruta, { throwIfNoEntry: false })?.isSymbolicLink() && !existsSync(ruta)) rmSync(ruta);
        continue;
      }
      if (h.nivel !== "ROTO" || !h.entrada || !MARCAS_HOOK[h.entrada.tipo]) continue;
      const ruta = denorm(h.entrada.rutaN, contexto(s.dir));
      const j = leerJson(ruta);
      if (!j) continue;
      j.hooks = aplicarHooks(j.hooks, MARCAS_HOOK[h.entrada.tipo], {});
      writeFileSync(ruta, `${JSON.stringify(j, null, 2)}\n`);
    }
  }
  const manifiesto = manifiestoReal();
  for (const s of arreglables) {
    const r = spawnSyncSeguro("bash", argumentosInstalar(manifiesto, s.dir), {
      encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024, cwd: RAIZ, env: process.env, stdio: ["ignore", "pipe", "pipe"],
    });
    if (r.status !== 0) throw new ErrorDoctor(`install.sh falló al reparar ${s.dir}: ${ultimaLinea(`${r.stdout ?? ""}${r.stderr ?? ""}`)}`);
  }
  restaurarEditados(capturas);
  for (const { h, dir } of editados) {
    if (h.entrada.herramienta === "claude" && TIPOS_PROYECTO.has(h.entrada.tipo)) restaurarMarca(dir, h.entrada.id, marcasAntes.get(dir));
  }

  const { secciones: despues, multiple: multi, presentes: ahora } = revisarProyecto(proyecto);
  process.stdout.write("--- después de --fix ---\n");
  process.stdout.write(formatear(despues, multi, ahora));
  return codigoDe(despues.flatMap((s) => s.hallazgos));
}

// Proyecto sin el kit (A1): ni marca (nueva o antigua), ni hooks del kit en .claude/settings.local.json, ni reglas de
// Codex. Un ajuste de hooks que no se puede leer no cuenta como ausencia: lo revisa el diagnóstico normal.
function sinInicializar(proyecto) {
  if (existsSync(path.join(proyecto, MARCA)) || existsSync(path.join(proyecto, MARCA_ANTIGUA))) return false;
  if (existsSync(path.join(proyecto, ".codex", "rules", "flucastr.rules"))) return false;
  const ajustes = path.join(proyecto, ".claude", "settings.local.json");
  if (!existsSync(ajustes)) return true;
  let j;
  try {
    j = JSON.parse(readFileSync(ajustes, "utf8"));
  } catch {
    return false;
  }
  const comandos = Object.values(j?.hooks ?? {}).filter(Array.isArray).flat().flatMap((e) => e?.hooks ?? []).map((h) => h?.command).filter((c) => typeof c === "string");
  return !comandos.some((c) => Object.values(MARCAS_HOOK).some((m) => c.includes(m)));
}

// Línea SIN INICIALIZAR (A1): lo que falta del kit en la raíz del proyecto.
function lineaSinInicializar(proyecto) {
  const faltan = [["AGENTS.md", "AGENTS.md"], ["verify", "verify"], ["changes/", "changes"]].filter(([, ruta]) => !existsSync(path.join(proyecto, ruta))).map(([nombre]) => nombre);
  return `${"SIN INICIALIZAR".padEnd(16)}el proyecto no tiene el kit${faltan.length ? `; faltan: ${faltan.join(", ")}` : ""}`;
}

// Corre install.sh (o --migrate) y devuelve su salida; si falla, lanza con su última línea.
function correrInstalador(argumentos, etiqueta) {
  const r = spawnSyncSeguro("bash", argumentos, { encoding: "utf8", timeout: 300_000, maxBuffer: 16 * 1024 * 1024, cwd: RAIZ, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
  if (r.status !== 0) throw new ErrorDoctor(`${etiqueta}: ${ultimaLinea(`${r.stdout ?? ""}${r.stderr ?? ""}`)}`);
  return r.stdout ?? "";
}
// Instala conservando lo EDITADO tal como estaba (como --fix); lo que la persona cambió no se pisa.
function instalarInicializando(proyecto, argumentos, editados) {
  const capturas = capturarEditados(editados);
  correrInstalador(argumentos, `install.sh falló al inicializar ${proyecto}`);
  restaurarEditados(capturas);
}
function migrarV1(proyecto) {
  process.stdout.write(correrInstalador([path.join(RAIZ, "install.sh"), "--migrate", proyecto], `install.sh --migrate falló en ${proyecto}`));
}

// --init (D-01; A3-A5): sin --apply, solo el plan. Con --apply, instala, migra v1, mueve los restos a old/
// (sin borrar), crea changes/ e ignora los ajustes locales; luego el diagnóstico final.
function inicializar(proyecto, aplicar) {
  const restos = buscarRestos(proyecto);
  const motivo = motivoRechazo(proyecto, { home: os.homedir(), raizKit: RAIZ, movibles: restos.movibles });
  if (motivo) throw new ErrorDoctor(motivo);
  const plan = planificarInicializar({
    proyecto, sinKit: sinInicializar(proyecto), restos, repos: reposHijos(proyecto, leerRepos(proyecto)),
    instalar: argumentosInstalar(manifiestoReal(), proyecto), citas: buscarCitas(proyecto, restos.movibles),
  });
  if (!aplicar) {
    process.stdout.write(textoPlan(plan));
    return 0;
  }
  const { secciones: antes } = revisarProyecto(proyecto);
  const editados = antes.flatMap((s) => s.hallazgos.filter((h) => h.nivel === "EDITADO").map((h) => ({ h, dir: s.dir })));
  const hechos = aplicarInicializar(plan, { instalar: (dir, argumentos) => instalarInicializando(dir, argumentos, editados), migrar: migrarV1 });
  process.stdout.write(textoAplicado(hechos));
  const { secciones, multiple, presentes } = revisarProyecto(proyecto);
  process.stdout.write("--- después de --apply ---\n");
  process.stdout.write(formatear(secciones, multiple, presentes, detectarRestos(proyecto)));
  return codigoDe(secciones.flatMap((s) => s.hallazgos));
}

function principal(argv) {
  if (argv[0] === "marcar") {
    if (argv.length !== 3) throw new ErrorDoctor("uso: kit-doctor.mjs marcar <proyecto> <manifiesto>");
    return marcar(argv[1], argv[2]);
  }
  if (argv[0] === "marcar-global") {
    if (argv.length !== 3) throw new ErrorDoctor("uso: kit-doctor.mjs marcar-global <marca> <manifiesto>");
    return marcarGlobal(argv[1], argv[2]);
  }
  if (argv.length === 1 && argv[0] === "--skills") {
    const hallazgos = revisarSkillsInstaladas({ raizKit: RAIZ });
    process.stdout.write(textoSkillsInstaladas(hallazgos));
    return hallazgos.length ? 1 : 0;
  }
  const opciones = argv.filter((a) => a.startsWith("--"));
  const INICIO = ["--init"];
  const APLICAR = ["--apply"];
  const extra = opciones.filter((a) => a !== "--fix" && !INICIO.includes(a) && !APLICAR.includes(a));
  const uso = "Uso: scripts/kit doctor [proyecto] [--fix] [--init [--apply]]";
  if (extra.length) throw new ErrorDoctor(`opción desconocida: ${extra[0]}\n${uso}`);
  const inicio = opciones.some((a) => INICIO.includes(a));
  const aplicar = opciones.some((a) => APLICAR.includes(a));
  if (aplicar && !inicio) throw new ErrorDoctor(`--apply necesita --init\n${uso}`);
  if (inicio && opciones.includes("--fix")) throw new ErrorDoctor("--fix no se combina con --init: son acciones distintas");
  const posicion = argv.filter((a) => !a.startsWith("--"));
  if (posicion.length > 1) throw new ErrorDoctor(uso);
  const proyecto = path.resolve(posicion[0] ?? process.cwd());
  if (!existsSync(proyecto) || !statSync(proyecto).isDirectory()) throw new ErrorDoctor(`no es una carpeta: ${proyecto}`);
  if (!existsSync(path.join(proyecto, ".git")) && !existsSync(path.join(proyecto, "AGENTS.md"))) {
    throw new ErrorDoctor(`${proyecto} no es un proyecto git ni tiene AGENTS.md; nada que revisar`);
  }
  if (inicio) return inicializar(proyecto, aplicar);
  const { secciones, multiple, presentes } = revisarProyecto(proyecto);
  if (opciones.includes("--fix")) return arreglar(proyecto, secciones, multiple, presentes);
  const restos = detectarRestos(proyecto);
  // Una raíz con repos declarados es un espacio de trabajo: su diagnóstico sigue por sección, como antes.
  const repos = leerRepos(proyecto);
  if (repos.length === 1 && repos[0] === "." && sinInicializar(proyecto)) {
    // Sin el kit (A1): se quitan los hallazgos de Claude Code y Codex del proyecto; lo global y Pi se mantienen (D-06).
    for (const s of secciones) s.hallazgos = s.hallazgos.filter((h) => h.global || (h.herramienta ?? "claude") === "pi");
    process.stdout.write(formatear(secciones, multiple, presentes, restos, lineaSinInicializar(proyecto)));
    const restantes = secciones.flatMap((s) => s.hallazgos);
    return codigoDe([...restantes, { nivel: "SIN INICIALIZAR" }]);
  }
  process.stdout.write(formatear(secciones, multiple, presentes, restos));
  const todos = secciones.flatMap((s) => s.hallazgos);
  return codigoDe(todos);
}

// Solo al ejecutarse como script; los tests importan las funciones sin disparar la revisión.
// Compara rutas reales (espacios, enlaces simbólicos); un argv[1] que no sea archivo no lanza.
function esPrincipal() {
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}
if (process.argv[1] && esPrincipal()) {
  try {
    process.exitCode = principal(process.argv.slice(2));
  } catch (error) {
    const codigo = error instanceof ErrorDoctor ? error.codigo : 2;
    process.stderr.write(`kit doctor: ${error.message}\n`);
    process.exitCode = codigo;
  }
}
