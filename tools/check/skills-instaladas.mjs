// Revisa que las skills instaladas (Claude Code, Pi y Codex) coincidan con core/skills/ del kit.
// Detecta tres cosas: falta una skill, un enlace roto o con nombre distinto al `name:` de su SKILL.md,
// y enlaces u copias de una instalación anterior (p. ej. `ejecutar-plan` tras renombrar a `execute-plan`).
// Solo lee. Lo usan `kit doctor --skills` y `kit-preflight`.
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const MARCA_COPIA = ".flucastr-ai";
// `templates` lo instala el kit junto a las skills; no es una skill.
const NO_SON_SKILLS = new Set(["templates"]);

export function nombreDeclarado(archivo) {
  try {
    const m = readFileSync(archivo, "utf8").match(/^---\n([\s\S]*?)\n---/);
    const n = m?.[1].match(/^name:\s*(.+)$/m);
    return n ? n[1].trim().replace(/^["']|["']$/g, "") : null;
  } catch {
    return null;
  }
}

export function skillsDelKit(raizKit) {
  const base = path.join(raizKit, "core", "skills");
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(path.join(base, e.name, "SKILL.md")))
    .map((e) => e.name)
    .sort();
}

export function destinosDeSkills({ home = os.homedir(), env = process.env } = {}) {
  const pi = env.PI_CODING_AGENT_DIR || path.join(home, ".pi", "agent");
  const codex = env.CODEX_HOME || path.join(home, ".codex");
  return [
    { herramienta: "Claude Code", instalada: existsSync(path.join(home, ".claude")), dir: path.join(home, ".claude", "skills") },
    { herramienta: "Pi", instalada: existsSync(pi), dir: path.join(pi, "skills") },
    { herramienta: "Codex", instalada: existsSync(codex), dir: path.join(home, ".agents", "skills") },
  ];
}

function existeEntrada(ruta) {
  try {
    lstatSync(ruta);
    return true;
  } catch {
    return false;
  }
}

function esDeInstalacionAnterior(ruta) {
  try {
    const st = lstatSync(ruta);
    if (st.isSymbolicLink()) return readlinkSync(ruta).split(path.sep).join("/").includes("/core/skills/");
    if (st.isDirectory()) return existsSync(path.join(ruta, MARCA_COPIA));
  } catch {
    // ilegible: no se considera del kit
  }
  return false;
}

// Devuelve [{ nivel, herramienta, skill, mensaje }]. Niveles: FALTANTE, ROTO, OBSOLETO.
export function revisarSkillsInstaladas({ raizKit, home, env } = {}) {
  const kit = skillsDelKit(raizKit);
  const hallazgos = [];
  for (const d of destinosDeSkills({ home, env })) {
    if (!d.instalada) continue;
    for (const nombre of kit) {
      const ruta = path.join(d.dir, nombre);
      if (!existeEntrada(ruta)) {
        hallazgos.push({ nivel: "FALTANTE", herramienta: d.herramienta, skill: nombre, mensaje: `${d.herramienta}: falta la skill «${nombre}» en ${d.dir}` });
        continue;
      }
      const archivo = path.join(ruta, "SKILL.md");
      if (!existsSync(archivo)) {
        hallazgos.push({ nivel: "ROTO", herramienta: d.herramienta, skill: nombre, mensaje: `${d.herramienta}: «${nombre}» no tiene SKILL.md legible (enlace roto o carpeta vacía)` });
        continue;
      }
      const declarado = nombreDeclarado(archivo);
      if (declarado !== nombre) {
        hallazgos.push({ nivel: "ROTO", herramienta: d.herramienta, skill: nombre, mensaje: `${d.herramienta}: la carpeta «${nombre}» declara name «${declarado ?? "?"}» en su SKILL.md` });
      }
    }
    let entradas = [];
    try {
      entradas = readdirSync(d.dir);
    } catch {
      // sin carpeta de skills: ya se informó cada faltante
    }
    for (const e of entradas) {
      if (kit.includes(e) || NO_SON_SKILLS.has(e)) continue;
      if (esDeInstalacionAnterior(path.join(d.dir, e))) {
        hallazgos.push({ nivel: "OBSOLETO", herramienta: d.herramienta, skill: e, mensaje: `${d.herramienta}: «${e}» es de una instalación anterior (el kit ya no tiene esa skill; el nombre puede haber cambiado)` });
      }
    }
  }
  return hallazgos;
}

export function textoSkillsInstaladas(hallazgos) {
  if (!hallazgos.length) return "OK  las skills instaladas coinciden con core/skills/\n";
  const lineas = hallazgos.map((h) => `${h.nivel.padEnd(10)}${h.mensaje}`);
  lineas.push("Siguiente paso: bash install.sh (desinstala lo anterior según el manifiesto y enlaza los nombres actuales; agrega --copy si usa el modo descarga)");
  return `${lineas.join("\n")}\n`;
}
