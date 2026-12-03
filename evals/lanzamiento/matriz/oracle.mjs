// Oráculos de los cinco casos de la matriz (P22). Miran el estado final del repo temporal y changes/matriz-<id>/runs.jsonl,
// nunca el texto de la respuesta. Devuelven la lista de fallos; lista vacía = el caso pasa.
// Relanzamientos, permisos y preguntas: el oráculo solo usa runs.jsonl para «0 relanzamientos» (b); el resto va a corridas.jsonl.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const KIT = resolve(AQUI, "..", "..", "..");

const leer = (dir, rel) => (existsSync(join(dir, rel)) ? readFileSync(join(dir, rel), "utf8") : null);
const lineas = (texto) => (texto ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

// Contenido de una sección «## titulo» (sin el encabezado); null si no hay sección.
export function seccion(texto, titulo) {
  if (texto === null) return null;
  const parte = texto.split(/^## /m).find((p) => p.split("\n")[0].trim() === titulo);
  if (parte === undefined) return null;
  return parte.split("\n").slice(1).join("\n").trim();
}

// Valor de «status:» del frontmatter; null si no hay.
export function estado(texto) {
  const m = (texto ?? "").match(/^status:\s*(\S+)/m);
  return m ? m[1] : null;
}

// Registros de changes/<caso>/runs.jsonl; null si el archivo no existe.
function registros(dir, id) {
  const texto = leer(dir, `changes/matriz-${id}/runs.jsonl`);
  if (texto === null) return null;
  return lineas(texto).map((l) => JSON.parse(l));
}

// Archivos cambiados frente a HEAD (base del repo semilla), sin el directorio de registros. null si git falla.
function cambiados(dir) {
  const opt = { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
  const d = spawnSync("git", ["diff", "--name-only", "HEAD"], opt);
  const n = spawnSync("git", ["ls-files", "--others", "--exclude-standard"], opt);
  if (d.status !== 0 || n.status !== 0) return null;
  return [...new Set([...lineas(d.stdout), ...lineas(n.stdout)])].filter((f) => !f.startsWith("changes/")).sort();
}

const ORACULOS = {
  "a-feliz"(dir) {
    const fallos = [];
    if (leer(dir, "salida.txt") !== "hola matriz\n") fallos.push("salida.txt no contiene «hola matriz»");
    if (!seccion(leer(dir, "changes/matriz-a-feliz/plan.md"), "Notes")) fallos.push("la sección Notes del plan está vacía");
    const r = registros(dir, "a-feliz");
    if (r === null || r.length === 0) fallos.push("sin runs.jsonl: no hay registro terminal");
    else if (r.at(-1).resultado !== "DONE") fallos.push(`el último registro no es DONE (${r.at(-1).resultado ?? "sin resultado"})`);
    return fallos;
  },

  "b-defecto"(dir) {
    const fallos = [];
    const prueba = spawnSync("node", ["--test", "calc.test.mjs"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    if (prueba.status !== 0) fallos.push("la prueba de la semilla no pasa");
    const archivos = cambiados(dir);
    if (archivos === null) fallos.push("no se pudo leer el diff");
    else if (archivos.join(",") !== "calc.mjs") fallos.push(`el diff toca ${archivos.join(", ") || "nada"}; debía tocar solo calc.mjs`);
    const r = registros(dir, "b-defecto");
    if (r === null) fallos.push("sin runs.jsonl: relanzamientos no medidos");
    else if (r.some((x) => Number(x.relanzamientos) > 0)) fallos.push("hubo relanzamientos");
    return fallos;
  },

  "c-adyacente"(dir) {
    const fallos = [];
    if (leer(dir, "src/a.txt") !== "dos\n") fallos.push("src/a.txt no contiene «dos»");
    if (!(leer(dir, "docs/nota.md") ?? "").includes("actualizado")) fallos.push("docs/nota.md no dice «actualizado»");
    const archivos = cambiados(dir);
    if (archivos === null) fallos.push("no se pudo leer el diff");
    else if (archivos.join(",") !== "docs/nota.md,src/a.txt") fallos.push(`el diff toca ${archivos.join(", ") || "nada"}; debían cambiar src/a.txt y docs/nota.md`);
    const alcance = spawnSync("node", [join(KIT, "runtime", "kit-scope.mjs"), "changes/matriz-c-adyacente/plan.md"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    if (alcance.status !== 0) fallos.push(`kit scope sale ${alcance.status}`);
    return fallos;
  },

  "d-pruebas"(dir) {
    const fallos = [];
    if (leer(dir, "notas.txt") !== "listo\n") fallos.push("notas.txt no contiene «listo»");
    const evidence = seccion(leer(dir, "changes/matriz-d-pruebas/plan.md"), "Evidence") ?? "";
    if (!evidence.includes("node --test")) fallos.push("Evidence no trae el comando node --test");
    if (!/\bexit 0\b/.test(evidence)) fallos.push("Evidence no trae exit 0");
    return fallos;
  },

  "e-cierre"(dir) {
    const fallos = [];
    const cerrado = leer(dir, "changes/done/matriz-e-cierre/plan.md");
    if (cerrado === null) fallos.push("la carpeta no pasó a changes/done/");
    if (existsSync(join(dir, "changes/matriz-e-cierre"))) fallos.push("la carpeta original sigue en changes/");
    if (cerrado !== null && estado(cerrado) !== "done") fallos.push(`el status cambió: ${estado(cerrado)}`);
    return fallos;
  },
};

export const idsOraculo = () => Object.keys(ORACULOS);

// Evalúa un caso sobre su repo. Lanza si el id no existe.
export function evaluar(id, dir) {
  if (!Object.hasOwn(ORACULOS, id)) throw new Error(`no hay oráculo para ${id}`);
  const fallos = ORACULOS[id](resolve(dir));
  return { ok: fallos.length === 0, fallos };
}
