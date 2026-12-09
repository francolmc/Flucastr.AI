// Inicializa un proyecto sin el kit (D-01, D-02, D-03; A3-A5): plan sin escribir y aplicación. Lo que toca el instalador
// y los procesos llega como argumentos desde kit-doctor.mjs, para no importar en círculo. Todo se valida antes de escribir.
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { destinoDe } from "./restos.mjs";

// Línea que se ignora en Git una sola vez, si el proyecto tiene Git (los ajustes locales del kit).
export const LINEA_IGNORADA = ".claude/settings.local.json";
const CARPETA_CAMBIOS = "changes";

const lstat = (ruta) => lstatSync(ruta, { throwIfNoEntry: false });
const esDirectorio = (ruta) => lstat(ruta)?.isDirectory() === true;
const real = (ruta) => {
  try {
    return realpathSync(ruta);
  } catch {
    return path.resolve(ruta);
  }
};

// Motivo por el que no se inicializa, o null. Mira el proyecto, el HOME, la raíz del kit y cada destino en old/.
// Ruta madre que es enlace o que no es carpeta, o destino ya existente: se rechaza antes de escribir nada.
export function motivoRechazo(proyecto, { home, raizKit, movibles = [] }) {
  const dir = real(proyecto);
  if (dir === real(home)) return `${proyecto} es el HOME de la persona: no se inicializa`;
  if (dir === real(raizKit)) return `${proyecto} es la raíz del kit: no se inicializa`;
  for (const m of movibles) {
    // install.sh --migrate no toca nada si old/v1 ya existe: se rechaza antes en vez de decir «movido».
    if (m.kit === "v1" && lstat(path.join(proyecto, "old", "v1"))) return `ya existe old/v1: el kit v1 ya se migró (no se mueve ${m.rel})`;
    const partes = destinoDe(m).split(path.sep);
    for (let i = 1; i < partes.length; i++) {
      const madre = partes.slice(0, i).join("/");
      const st = lstat(path.join(proyecto, madre));
      if (!st) break;
      if (st.isSymbolicLink()) return `${madre} es un enlace: no se entra en él (destino de ${m.rel})`;
      if (!st.isDirectory()) return `${madre} no es una carpeta: no se puede mover ${m.rel}`;
    }
    if (lstat(path.join(proyecto, destinoDe(m)))) return `ya existe ${destinoDe(m)}: no se mueve ${m.rel}`;
  }
  return null;
}

// Ajustes locales ya ignorados en el .gitignore del proyecto.
function yaIgnorado(proyecto) {
  const ruta = path.join(proyecto, ".gitignore");
  return existsSync(ruta) && readFileSync(ruta, "utf8").split("\n").includes(LINEA_IGNORADA);
}

// Citas de lo movido en los archivos del proyecto (git grep, sin contar lo que se mueve). Sin Git, no hay citas.
export function buscarCitas(proyecto, movibles) {
  if (!existsSync(path.join(proyecto, ".git"))) return [];
  const terminos = [...new Set(movibles.map((m) => m.rel))];
  const citan = new Set();
  for (const termino of terminos) {
    let salida = "";
    try {
      salida = execFileSync("git", ["grep", "-l", "-I", "-F", "--untracked", "-e", termino], { cwd: proyecto, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      continue; // sin coincidencias (código 1) o sin repositorio: no hay cita
    }
    for (const archivo of salida.split("\n").filter(Boolean)) {
      if (!terminos.some((t) => archivo === t || archivo.startsWith(`${t}/`))) citan.add(archivo);
    }
  }
  return [...citan].sort();
}

// Repos hijos (A3): los declarados en AGENTS.md y las subcarpetas directas con .git, sin repetir ni seguir enlaces.
export function reposHijos(proyecto, declarados) {
  const hijos = readdirSync(proyecto, { withFileTypes: true })
    .filter((e) => e.isDirectory() && lstat(path.join(proyecto, e.name, ".git")))
    .map((e) => e.name);
  return [...new Set([...declarados, ...hijos])].filter((r) => r !== ".").sort();
}

// Plan (A3): qué se haría. Solo lee; el HOME y el proyecto quedan como estaban.
// `sinKit`: el proyecto no está inicializado (hay que instalar). `instalar`: argumentos de install.sh.
export function planificarInicializar({ proyecto, sinKit, restos, repos, instalar, citas }) {
  const crear = [];
  if (!existsSync(path.join(proyecto, CARPETA_CAMBIOS))) crear.push(`${CARPETA_CAMBIOS}/.gitkeep`);
  if (existsSync(path.join(proyecto, ".git")) && !yaIgnorado(proyecto)) crear.push(`.gitignore: ${LINEA_IGNORADA}`);
  return {
    proyecto,
    instalar: sinKit ? instalar : null,
    crear,
    mover: restos.movibles.map((m) => ({ ...m, destino: destinoDe(m) })),
    citas,
    repos: repos.filter((r) => r !== "."),
  };
}

// Texto del plan. Sin acciones, lo dice.
export function textoPlan(plan) {
  const lineas = [`Inicializar ${plan.proyecto}: plan (no se escribe nada; para aplicarlo, añade --apply)`];
  if (plan.instalar) lineas.push(`  instalar:    bash install.sh ${plan.instalar.slice(1).join(" ")}`);
  for (const c of plan.crear) lineas.push(`  crear:       ${c}`);
  for (const m of plan.mover) {
    const sufijo = esDirectorio(path.join(plan.proyecto, m.rel)) ? "/" : "";
    const via = m.kit === "v1" ? " (install.sh --migrate)" : "";
    lineas.push(`  mover:       ${m.rel}${sufijo} -> ${m.destino}${sufijo}${via}`);
  }
  if (plan.citas.length) lineas.push(`  citan lo movido: ${plan.citas.join(", ")}`);
  if (plan.repos.length) lineas.push(`  repos hijos: ${plan.repos.join(", ")} (no se tocan; inicializa cada uno con --init <carpeta>)`);
  if (!plan.instalar && !plan.crear.length && !plan.mover.length) lineas.push("  nada que inicializar: el proyecto tiene el kit y no quedan restos.");
  return `${lineas.join("\n")}\n`;
}

// Aplicación (A4). Orden: instalar, migrar v1, mover OpenSpec, crear changes/, ignorar los ajustes locales.
// `instalar(proyecto, argumentos)` y `migrar(proyecto)` llegan de kit-doctor.mjs. Si el instalador falla, no se mueve nada.
// Devuelve las líneas de lo hecho.
export function aplicarInicializar(plan, { instalar, migrar }) {
  const hechos = [];
  if (plan.instalar) {
    instalar(plan.proyecto, plan.instalar);
    hechos.push("kit instalado en el proyecto");
  }
  if (plan.mover.some((m) => m.kit === "v1")) {
    migrar(plan.proyecto);
    hechos.push("kit v1 movido con install.sh --migrate");
  }
  for (const m of plan.mover.filter((x) => x.kit !== "v1")) {
    const origen = path.join(plan.proyecto, m.rel);
    const destino = path.join(plan.proyecto, m.destino);
    if (!lstat(origen) || lstat(destino)) throw new Error(`no se mueve ${m.rel}: el origen cambió o ${m.destino} ya existe`);
    mkdirSync(path.dirname(destino), { recursive: true });
    renameSync(origen, destino);
    hechos.push(`movido: ${m.rel} -> ${m.destino}`);
  }
  if (!existsSync(path.join(plan.proyecto, CARPETA_CAMBIOS))) {
    mkdirSync(path.join(plan.proyecto, CARPETA_CAMBIOS));
    writeFileSync(path.join(plan.proyecto, CARPETA_CAMBIOS, ".gitkeep"), "");
    hechos.push(`creado: ${CARPETA_CAMBIOS}/.gitkeep`);
  }
  if (existsSync(path.join(plan.proyecto, ".git")) && !yaIgnorado(plan.proyecto)) {
    const ruta = path.join(plan.proyecto, ".gitignore");
    const actual = existsSync(ruta) ? readFileSync(ruta, "utf8") : "";
    appendFileSync(ruta, `${actual && !actual.endsWith("\n") ? "\n" : ""}${LINEA_IGNORADA}\n`);
    hechos.push(`ignorado en Git: ${LINEA_IGNORADA}`);
  }
  return hechos;
}

// Texto de lo aplicado: sin hechos, lo dice.
export function textoAplicado(hechos) {
  if (!hechos.length) return "nada que inicializar: el proyecto tiene el kit y no quedan restos.\n";
  return `${hechos.map((h) => `  hecho: ${h}`).join("\n")}\n`;
}
