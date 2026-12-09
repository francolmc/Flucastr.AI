// Restos de kits anteriores en un proyecto (catálogo: changes/done/doctor-inicializar/catalogo.md; D-02). Solo lee.
// No sigue enlaces simbólicos: un enlace se informa como DUDOSO y no se entra en él. No mira el HOME.
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const FIRMA_OPENSPEC = ["specs", "changes", "config.yaml", "project.md", "AGENTS.md"];
const FIRMA_V1 = ["PROJECT.md", "BACKLOG.md", "STATUS.md"];
const HERRAMIENTAS_OPENSPEC = ["claude", "agents", "codex", "pi", "cursor", "opencode", "github"];
// Rutas relativas al proyecto; un `*` solo va en el último segmento de cada patrón.
const PATRONES_OPENSPEC = [
  ".claude/commands/opsx",
  ".claude/commands/openspec",
  ...HERRAMIENTAS_OPENSPEC.map((h) => `.${h}/skills/openspec-*`),
  ".agents/skills/.openspec-target",
  ".pi/prompts/opsx-*.md",
  ".cursor/commands/opsx-*.md",
  ".cursor/commands/openspec-*.md",
  ".opencode/commands/opsx-*.md",
  ".github/prompts/opsx-*.prompt.md",
  ".github/prompts/openspec-*.prompt.md",
  ".github/agents/openspec.agent.md",
  ".windsurf/workflows/openspec-*.md",
  ".clinerules/workflows/openspec-*.md",
  ".roo/commands/openspec-*.md",
];

const lstat = (ruta) => lstatSync(ruta, { throwIfNoEntry: false });
const esDirReal = (ruta) => lstat(ruta)?.isDirectory() === true;
const escapar = (texto) => texto.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

// Rutas relativas que cuadran con el patrón. Un segmento intermedio debe ser carpeta real: no se entra en enlaces.
// El último segmento puede ser un enlace; quien llama lo informa como DUDOSO.
function coincidencias(proyecto, patron) {
  let rutas = [""];
  for (const parte of patron.split("/")) {
    const siguientes = [];
    for (const rel of rutas) {
      const dir = path.join(proyecto, rel);
      if (rel !== "" && !esDirReal(dir)) continue;
      if (parte.includes("*")) {
        const re = new RegExp(`^${parte.split("*").map(escapar).join(".*")}$`);
        for (const nombre of readdirSync(dir)) if (re.test(nombre)) siguientes.push(path.join(rel, nombre));
      } else if (lstat(path.join(dir, parte))) {
        siguientes.push(path.join(rel, parte));
      }
    }
    rutas = siguientes;
  }
  return rutas;
}

// Destino de un resto movible en old/ (catálogo, D-02): old/<kit>/<ruta sin el punto de cada segmento>; v1 va a old/v1/.
export function destinoDe({ kit, rel }) {
  if (kit === "v1") return path.join("old", "v1", rel);
  return path.join("old", kit, ...rel.split("/").map((s) => s.replace(/^\./, "")));
}

// Restos con firma y su destino: { hallazgos, movibles }. `hallazgos` son { nivel: "RESTOS" | "DUDOSO" | "AVISO", texto };
// `movibles` son { kit, rel } relativos al proyecto (solo los que tienen firma y no son enlaces).
export function buscarRestos(proyecto) {
  const hallazgos = [];
  const movibles = [];
  const mostrar = (rel) => (esDirReal(path.join(proyecto, rel)) ? `${rel}/` : rel);
  const dudosas = [];
  const firmadas = [];
  const firmar = (rel) => {
    firmadas.push(rel);
    movibles.push({ kit: "openspec", rel });
  };

  // OpenSpec: openspec/ solo cuenta con su firma; los demás artefactos son claros y van a RESTOS.
  const openspec = lstat(path.join(proyecto, "openspec"));
  if (openspec?.isSymbolicLink()) dudosas.push("openspec/ es un enlace: no se sigue ni se mueve");
  else if (openspec?.isDirectory() && FIRMA_OPENSPEC.some((f) => lstat(path.join(proyecto, "openspec", f)))) firmar("openspec");
  else if (openspec) dudosas.push("openspec/ sin firma conocida (specs/, changes/, config.yaml, project.md o AGENTS.md): no se mueve");
  for (const patron of PATRONES_OPENSPEC) {
    for (const rel of coincidencias(proyecto, patron)) {
      if (lstat(path.join(proyecto, rel))?.isSymbolicLink()) dudosas.push(`${rel} es un enlace: no se sigue ni se mueve`);
      else firmar(rel);
    }
  }
  if (firmadas.length) hallazgos.push({ nivel: "RESTOS", texto: `OpenSpec: ${firmadas.map(mostrar).join(", ")}` });

  // Bloque OpenSpec en AGENTS.md o CLAUDE.md: solo se avisa; el script no edita esos archivos.
  for (const f of ["AGENTS.md", "CLAUDE.md"]) {
    const st = lstat(path.join(proyecto, f));
    if (st?.isFile() && readFileSync(path.join(proyecto, f), "utf8").split("\n").some((l) => l.includes("OPENSPEC:START"))) {
      hallazgos.push({ nivel: "AVISO", texto: `${f}: bloque OpenSpec (el script no lo edita)` });
    }
  }

  // Kit v1: solo si definitions/ tiene su firma. features/ y registro/ se miran entonces; sin firma no se mencionan.
  const v1 = ["definitions", "features", "registro"].filter((c) => lstat(path.join(proyecto, c)));
  const definiciones = path.join(proyecto, "definitions");
  if (esDirReal(definiciones) && FIRMA_V1.some((f) => lstat(path.join(definiciones, f))?.isFile())) {
    const feat = path.join(proyecto, "features");
    const registro = path.join(proyecto, "registro");
    const firmaFeatures = !lstat(feat) || (esDirReal(feat) && readdirSync(feat).some((d) => esDirReal(path.join(feat, d)) && readdirSync(path.join(feat, d)).some((f) => /^task-.*\.md$/.test(f))));
    const firmaRegistro = !lstat(registro) || (esDirReal(registro) && readdirSync(registro).some((f) => /\.jsonl$/.test(f)));
    if (firmaFeatures && firmaRegistro) {
      hallazgos.push({ nivel: "RESTOS", texto: `Kit v1: ${v1.map((c) => `${c}/`).join(", ")}` });
      for (const rel of v1) movibles.push({ kit: "v1", rel });
    } else {
      // Una carpeta sin su firma: las tres salen DUDOSO y no se llama a --migrate.
      for (const c of v1) hallazgos.push({ nivel: "DUDOSO", texto: `${c}/ de kit v1 sin la firma completa: no se mueve` });
    }
  }
  for (const texto of dudosas) hallazgos.push({ nivel: "DUDOSO", texto });
  return { hallazgos, movibles };
}

// Solo los hallazgos (RESTOS, DUDOSO, AVISO); lista vacía si el proyecto no tiene restos.
export function detectarRestos(proyecto) {
  return buscarRestos(proyecto).hallazgos;
}
