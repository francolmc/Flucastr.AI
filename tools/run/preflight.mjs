// Preflight del lanzamiento del builder y sello del plan aprobado.
// Reúne en un solo lugar lo que antes eran reglas en prosa: base limpia, rama, procedimiento del builder
// disponible, advertencias del plan y sello (hash) del plan aprobado. Cada bloqueo trae el comando que lo resuelve.
// Solo `sellarPlan` escribe (una línea `approved_hash:` en el frontmatter del plan). Nada aquí hace commit.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tieneRegistro } from "../check/memoria.mjs";
import { revisarSkillsInstaladas } from "../check/skills-instaladas.mjs";
import { frontmatter } from "./plan.mjs";

const RAIZ_KIT_DEFECTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// ---------- Sello del plan ----------

// Secciones que definen lo aprobado. Evidence, Notes, Coverage y Decisions cambian durante la ejecución
// (builder y planner las editan), por eso no entran en el sello.
const SECCIONES_DEL_CONTRATO = new Set(["Goal", "Scope", "Verification", "Steps", "Acceptance", "Tickets", "Design"]);
const SECCIONES_DEL_BUILDER = new Set(["Evidence", "Notes"]);

// Las casillas `- [x]` y `- [ ]` cuentan igual: marcarlas es progreso, no un cambio aprobado.
const limpiar = (texto) => texto.replace(/^(\s*- )\[[ xX]\]/gm, "$1[ ]").replace(/[ \t]+$/gm, "").trim();
const sinFrontmatter = (texto) => texto.replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n?/, "");

export function seccionesDelContrato(texto) {
  const partes = [];
  let actual = null;
  for (const linea of sinFrontmatter(texto).split("\n")) {
    if (/^- kit run:/.test(linea)) continue;
    const h = linea.match(/^## (.+?)\s*$/);
    if (h) {
      actual = SECCIONES_DEL_CONTRATO.has(h[1]) ? [linea] : null;
      if (actual) partes.push(actual);
      continue;
    }
    if (actual) actual.push(linea);
  }
  return partes.map((p) => limpiar(p.join("\n"))).join("\n\n");
}

// Para tramo-N.md y tickets/*.md: todo el archivo salvo lo que escribe el builder.
function sinSeccionesDelBuilder(texto) {
  const salida = [];
  let omitir = false;
  for (const linea of sinFrontmatter(texto).split("\n")) {
    if (/^- kit run:/.test(linea)) continue;
    const h = linea.match(/^## (.+?)\s*$/);
    if (h) omitir = SECCIONES_DEL_BUILDER.has(h[1]);
    if (!omitir) salida.push(linea);
  }
  return limpiar(salida.join("\n"));
}

export function huellaDelPlan(planPath) {
  const dir = path.dirname(planPath);
  const piezas = [seccionesDelContrato(readFileSync(planPath, "utf8"))];
  const extras = readdirSync(dir).sort().filter((f) => /^tramo-\d+\.md$/.test(f)).map((f) => path.join(dir, f));
  const tickets = path.join(dir, "tickets");
  // Solo ticket-*.md: la evidencia y las notas del builder se escriben en tickets/ durante la ejecución (D-05).
  if (existsSync(tickets)) extras.push(...readdirSync(tickets).sort().filter((f) => /^ticket-.*\.md$/.test(f)).map((f) => path.join(tickets, f)));
  for (const e of extras) piezas.push(`# ${path.basename(e)}\n${sinSeccionesDelBuilder(readFileSync(e, "utf8"))}`);
  return createHash("sha256").update(piezas.join("\n\n====\n\n")).digest("hex").slice(0, 16);
}

export function sellarPlan(planPath) {
  const hash = huellaDelPlan(planPath);
  const texto = readFileSync(planPath, "utf8");
  const m = texto.match(/^---\n([\s\S]*?)\n---/);
  if (!m) throw new Error("el plan no tiene frontmatter");
  const linea = `approved_hash: ${hash}`;
  const conHash = /^approved_hash:.*$/m.test(m[1]) ? m[1].replace(/^approved_hash:.*$/m, linea) : `${m[1]}\n${linea}`;
  // `memoria: 1` marca el plan para el aviso de memoria al cerrarse; el frontmatter no entra en el sello.
  const nuevo = /^memoria:.*$/m.test(conHash) ? conHash.replace(/^memoria:.*$/m, "memoria: 1") : `${conHash}\nmemoria: 1`;
  writeFileSync(planPath, texto.replace(m[0], () => `---\n${nuevo}\n---`));
  return hash;
}

// estado: "sin-sello" (plan anterior al sello o aún sin sellar), "ok" o "distinto".
export function verificarSello(planPath) {
  const fm = frontmatter(readFileSync(planPath, "utf8"));
  if (!fm.approved_hash) return { estado: "sin-sello" };
  const actual = huellaDelPlan(planPath);
  return fm.approved_hash === actual ? { estado: "ok", hash: actual } : { estado: "distinto", sellado: fm.approved_hash, actual };
}

// ---------- Encadenado de tramos (`encadenar: si`) ----------

// Bloque de un tramo: desde `### Segment N` hasta el siguiente `### ` o `## `. Null si el plan no lo tiene.
export function bloqueDelSegmento(texto, n) {
  const lineas = texto.replace(/\r\n/g, "\n").split("\n");
  const inicio = lineas.findIndex((l) => new RegExp(`^### Segment ${n}(\\s|—|-)`).test(l));
  if (inicio < 0) return null;
  const fin = lineas.findIndex((l, i) => i > inicio && /^#{2,3} /.test(l));
  return lineas.slice(inicio, fin < 0 ? lineas.length : fin).join("\n");
}

export function segmentosDelPlan(texto) {
  return [...texto.matchAll(/^### Segment (\d+)\b/gm)].map((m) => Number(m[1]));
}

// Comando de `Segment verification:` del tramo n (primer código entre acentos graves), en su bloque o en tramo-N.md.
export function comandoDelTramo({ texto, dir, n }) {
  const archivo = path.join(dir, `tramo-${n}.md`);
  const bloque = bloqueDelSegmento(texto, n) ?? (existsSync(archivo) ? readFileSync(archivo, "utf8") : "");
  const linea = bloque.split("\n").find((l) => /^-?\s*Segment verification\s*:/i.test(l));
  const cod = linea?.match(/`([^`]+)`/);
  return cod ? cod[1] : null;
}

// Requisitos de `encadenar: si` antes de lanzar: texto del problema, o null. No escribe nada.
export function problemaDeEncadenar({ texto, dir, fm }) {
  if (fm.encadenar !== "si") return null;
  if (!/^\d+$/.test(fm.segment ?? "")) return "encadenar: si exige `segment:` con un número";
  if (fm.continuity === "continuous") return "encadenar: si no combina con `continuity: continuous`";
  if (existsSync(path.join(dir, "tickets"))) return "encadenar: si no combina con `tickets/` junto al plan";
  const numeros = segmentosDelPlan(texto);
  if (!numeros.length) return "encadenar: si exige tramos `### Segment N` en el plan";
  const activo = Number(fm.segment);
  const ultimo = Math.max(...numeros);
  if (activo > ultimo) return `segment: ${activo} no existe en el plan (el último es ${ultimo})`;
  const sin = [];
  for (let n = activo; n <= ultimo; n++) if (!comandoDelTramo({ texto, dir, n })) sin.push(n);
  return sin.length ? `falta Segment verification con comando en el tramo ${sin.join(", ")}` : null;
}

// ---------- Procedimiento del builder ----------

export function problemaDeSkillEjecutar(raizKit = RAIZ_KIT_DEFECTO) {
  const archivo = path.join(raizKit, "core", "skills", "execute-plan", "SKILL.md");
  try {
    return readFileSync(archivo, "utf8").trim() ? null : `${archivo} está vacío`;
  } catch (e) {
    return `no puedo leer ${archivo} (${e.code ?? e.message})`;
  }
}

// ---------- Estado del repositorio ----------

const git = (args, cwd) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
};

export function reposDelPlan(fm) {
  const m = (fm.repos ?? "").match(/^\[(.*)\]$/);
  const lista = m ? m[1].split(",").map((s) => s.trim().replace(/^[`'"]|[`'"]$/g, "")).filter(Boolean) : [];
  return lista.length ? lista : null;
}

// Entradas de `git status --porcelain -z`: { x, y, ruta }. Los renombrados traen una ruta extra que se descarta.
export function entradasDeStatus(salida) {
  const partes = salida.split("\0");
  const entradas = [];
  for (let i = 0; i < partes.length; i++) {
    const p = partes[i];
    if (p.length < 4) continue;
    const x = p[0];
    entradas.push({ x, y: p[1], ruta: p.slice(3) });
    if (x === "R" || x === "C") i++;
  }
  return entradas;
}

const lista = (rutas) => `${rutas.slice(0, 5).join(", ")}${rutas.length > 5 ? ` y ${rutas.length - 5} más` : ""}`;

// Hallazgos de un repo: { nivel: OK|ADVERTENCIA|BLOQUEA, tema, detalle, siguiente? }.
export function evaluarRepo({ raiz, repo, planDir, rama, base }) {
  const dir = path.resolve(raiz, repo);
  const tema = `repo ${repo}`;
  if (!existsSync(dir)) return [{ nivel: "BLOQUEA", tema, detalle: `la carpeta ${dir} no existe`, siguiente: "corrige `repos:` en el plan" }];
  if (!existsSync(path.join(dir, ".git"))) return [{ nivel: "ADVERTENCIA", tema, detalle: "sin .git: el builder lo anota en Notes y sigue" }];
  const consultaRama = git(["branch", "--show-current"], dir);
  if (consultaRama.status !== 0) return [{ nivel: "BLOQUEA", tema, detalle: `Git no pudo consultar la rama (${consultaRama.stderr.trim() || `exit ${consultaRama.status}`})`, siguiente: "reparar el repositorio Git antes de lanzar" }];
  const actual = consultaRama.stdout.trim();
  if (rama && actual === rama) return [{ nivel: "OK", tema, detalle: `ya está en la rama ${rama}` }];
  const hallazgos = [];
  if (rama && git(["rev-parse", "--verify", "--quiet", `refs/heads/${rama}`], dir).status === 0) {
    hallazgos.push({ nivel: "BLOQUEA", tema, detalle: `la rama ${rama} ya existe y no es la actual (${actual || "sin rama"})`, siguiente: `git switch ${rama}   (lo hace usted; el planner pregunta antes de cambiar)` });
  }
  const relativo = path.relative(dir, planDir).split(path.sep).join("/");
  const prefijo = relativo && !relativo.startsWith("..") ? `${relativo}/` : null;
  const consultaEstado = git(["status", "--porcelain", "-z", "--untracked-files=all"], dir);
  if (consultaEstado.status !== 0) return [{ nivel: "BLOQUEA", tema, detalle: `Git no pudo consultar el estado (${consultaEstado.stderr.trim() || `exit ${consultaEstado.status}`})`, siguiente: "reparar el repositorio Git antes de lanzar" }];
  const sucias = entradasDeStatus(consultaEstado.stdout).filter((e) => !(prefijo && e.ruta.startsWith(prefijo)));
  const lock = sucias.filter((e) => e.ruta === ".flucastr/lock.json");
  const lockRegularSinPreparar = lock.length === 1
    && ((lock[0].x === "?" && lock[0].y === "?") || (lock[0].x === " " && lock[0].y === "M"))
    && (() => { try { return lstatSync(path.join(dir, lock[0].ruta)).isFile(); } catch { return false; } })();
  const suciasFueraLock = lockRegularSinPreparar ? sucias.filter((e) => e !== lock[0]) : sucias;
  if (lockRegularSinPreparar) hallazgos.push({ nivel: "ADVERTENCIA", tema, detalle: "se conserva sin cambios la marca regular nueva o modificada sin preparar .flucastr/lock.json; no se solicita stash" });
  const preparadas = suciasFueraLock.filter((e) => e.x !== " " && e.x !== "?");
  const sinPreparar = suciasFueraLock.filter((e) => e.x === " " || e.x === "?");
  if (preparadas.length) {
    hallazgos.push({
      nivel: "BLOQUEA", tema,
      detalle: `${preparadas.length} cambio(s) preparados en el índice de Git (staging): ${lista(preparadas.map((e) => e.ruta))}`,
      siguiente: "o los commitea usted, o los deshace con `git restore --staged -- <ruta>` (conserva los archivos). El builder exige base limpia y el kit no hace commits",
    });
  }
  if (sinPreparar.length) {
    hallazgos.push({
      nivel: "BLOQUEA", tema,
      detalle: `${sinPreparar.length} cambio(s) sin preparar o archivos nuevos fuera de ${prefijo ?? "el plan"}: ${lista(sinPreparar.map((e) => e.ruta))}`,
      siguiente: "commitearlos, guardarlos con `git stash -u` o descartarlos (lo decide usted) antes de lanzar",
    });
  }
  if (base && git(["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${base}`], dir).status === 0) {
    const atras = Number.parseInt(git(["rev-list", "--count", `HEAD..origin/${base}`], dir).stdout.trim(), 10);
    if (Number.isFinite(atras) && atras > 0) {
      hallazgos.push({ nivel: "BLOQUEA", tema, detalle: `la base está ${atras} commit(s) atrás de origin/${base}`, siguiente: `git pull --ff-only origin ${base}   (lo hace usted)` });
    }
  }
  if (!hallazgos.length) hallazgos.push({ nivel: "OK", tema, detalle: "base limpia y al día" });
  return hallazgos;
}

// ---------- Memoria de los cerrados ----------

// Cerrados (changes/done/<n>/plan.md) marcados `memoria: 1` y sin registro en notes.md: ADVERTENCIA, nunca BLOQUEA.
export function avisosDeMemoria({ raiz, raizKit = RAIZ_KIT_DEFECTO }) {
  const done = path.join(raiz, "changes", "done");
  if (!existsSync(done)) return [];
  const kit = path.join(raizKit, "scripts", "kit");
  const avisos = [];
  for (const n of readdirSync(done).sort()) {
    const dir = path.join(done, n);
    const plan = path.join(dir, "plan.md");
    if (!existsSync(plan) || frontmatter(readFileSync(plan, "utf8")).memoria !== "1") continue;
    if (tieneRegistro(dir)) continue;
    avisos.push({
      nivel: "ADVERTENCIA", tema: "memoria",
      detalle: `${n} cerrado sin registro en notes.md (changes/done/${n})`,
      siguiente: `"${kit}" memoria anotar changes/done/${n}   o   "${kit}" memoria nada changes/done/${n}`,
    });
  }
  return avisos;
}

// ---------- Preflight completo ----------

// Devuelve { hallazgos, bloqueado }. No modifica nada.
export function preflight({ planPath, raiz, raizKit = RAIZ_KIT_DEFECTO, home, env }) {
  const hallazgos = [];
  const agregar = (h) => hallazgos.push(...[].concat(h));
  const texto = readFileSync(planPath, "utf8");
  const fm = frontmatter(texto);
  const planDir = path.dirname(planPath);

  agregar(fm.status === "approved"
    ? { nivel: "OK", tema: "estado", detalle: "el plan está approved" }
    : { nivel: "BLOQUEA", tema: "estado", detalle: `el plan está en «${fm.status ?? "?"}»`, siguiente: "aprobarlo con la persona (Gate 1) y sellarlo" });

  const problema = problemaDeSkillEjecutar(raizKit);
  agregar(problema
    ? { nivel: "BLOQUEA", tema: "procedimiento del builder", detalle: problema, siguiente: "restaurar core/skills/execute-plan/ en el kit" }
    : { nivel: "OK", tema: "procedimiento del builder", detalle: "kit-run lo entrega dentro del prompt; no depende de enlaces instalados" });

  const sello = verificarSello(planPath);
  if (sello.estado === "ok") agregar({ nivel: "OK", tema: "sello", detalle: `el plan coincide con lo aprobado (${sello.hash})` });
  else if (sello.estado === "distinto") {
    agregar({ nivel: "BLOQUEA", tema: "sello", detalle: `el plan cambió después de sellarse (sellado ${sello.sellado}, ahora ${sello.actual})`, siguiente: `mostrar el cambio a la persona, obtener un nuevo sí y correr \`node "${raizKit}/scripts/kit-preflight.mjs" sellar <plan>\`` });
  } else {
    agregar({ nivel: "ADVERTENCIA", tema: "sello", detalle: "el plan no está sellado", siguiente: `tras el sí de Gate 1: \`node "${raizKit}/scripts/kit-preflight.mjs" sellar <plan>\`` });
  }

  const repos = reposDelPlan(fm);
  if (!repos) agregar({ nivel: "BLOQUEA", tema: "repos", detalle: "el plan no declara `repos:`", siguiente: "declarar `repos: [.]` o la lista de carpetas" });
  else for (const repo of repos) agregar(evaluarRepo({ raiz, repo, planDir, rama: fm.branch, base: fm.base }));

  const revisor = path.join(raizKit, "scripts", "review-plan.mjs");
  if (existsSync(revisor)) {
    const r = spawnSync(process.execPath, [revisor, planPath], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const avisos = (r.stdout ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
    agregar(avisos.length
      ? { nivel: "ADVERTENCIA", tema: "review-plan", detalle: `${avisos.length} aviso(s): ${lista(avisos)}`, siguiente: "corregirlos o explicarlos antes de pedir la aprobación" }
      : { nivel: "OK", tema: "review-plan", detalle: "sin avisos" });
  }

  agregar(avisosDeMemoria({ raiz: raiz ?? path.resolve(planDir, "..", ".."), raizKit }));

  const skills = revisarSkillsInstaladas({ raizKit, home, env });
  if (skills.length) {
    agregar({ nivel: "ADVERTENCIA", tema: "skills instaladas", detalle: `${skills.length} hallazgo(s); el primero: ${skills[0].mensaje}`, siguiente: "bash install.sh (afecta a los builders de Claude Code y Pi; kit-run no depende de esto)" });
  }
  return { hallazgos, bloqueado: hallazgos.some((h) => h.nivel === "BLOQUEA") };
}

export function textoPreflight({ hallazgos, bloqueado }) {
  const lineas = [];
  for (const h of hallazgos) {
    lineas.push(`${h.nivel.padEnd(11)}${h.tema}: ${h.detalle}`);
    if (h.siguiente) lineas.push(`${" ".repeat(11)}Siguiente: ${h.siguiente}`);
  }
  lineas.push(bloqueado ? "RESULTADO: BLOQUEADO" : "RESULTADO: LISTO para lanzar");
  return `${lineas.join("\n")}\n`;
}
