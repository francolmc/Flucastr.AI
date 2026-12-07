// Herramientas que revisa el doctor (P14, A3): Claude Code, Codex y Pi. Dice qué herramienta es cada línea del
// manifiesto, en qué carpeta vive cada una y cómo leer las entradas que no son de Claude. Solo lee.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const HERRAMIENTAS = ["claude", "codex", "pi"];
export const NOMBRE = { claude: "Claude Code", codex: "Codex", pi: "Pi" };

// Carpetas de Codex y Pi con la misma regla que install.sh: la variable propia, o la de por defecto en el HOME.
export function carpetasDe(home, env = process.env) {
  return {
    codex: path.resolve(env.CODEX_HOME || path.join(home, ".codex")),
    pi: path.resolve(env.PI_CODING_AGENT_DIR || path.join(home, ".pi", "agent")),
  };
}

const dentro = (ruta, dir) => ruta === dir || ruta.startsWith(`${dir}${path.sep}`);

// Herramienta de una línea `tipo<TAB>ruta<TAB>dato` del manifiesto (D-08): por tipo, por carpeta propia o por nombre.
// Sin pista, es de Claude Code.
export function herramientaDe({ tipo, ruta = "", dato = "" }, carpetas) {
  if (tipo === "compactacion") return dato.startsWith("pi:") ? "pi" : "claude";
  if (tipo === "codex-reglas") return "codex";
  if (tipo === "hook-compact") return dato === "codex" ? "codex" : "claude";
  if (!["archivo", "enlace", "directorio"].includes(tipo)) return "claude";
  if (dentro(ruta, carpetas.codex) || /\/\.(codex|agents)\//.test(ruta) || /(^|\/)codex-[^/]*$|\/kit-run$/.test(ruta)) return "codex";
  if (dentro(ruta, carpetas.pi) || /\/\.pi\//.test(ruta) || /(^|\/)pi-[^/]*$/.test(ruta)) return "pi";
  return "claude";
}

// Herramientas registradas en el manifiesto. Claude Code siempre cuenta; Codex y Pi solo si hay líneas suyas.
// Así «no instalada» significa que install.sh nunca la registró en este HOME.
export function presentesDe(manifiesto, carpetas) {
  const presentes = new Set(["claude"]);
  for (const linea of manifiesto.split("\n")) {
    const [tipo, ruta = "", dato = ""] = linea.split("\t");
    if (!tipo || tipo === "modo" || tipo === "raiz") continue;
    presentes.add(herramientaDe({ tipo, ruta, dato }, carpetas));
  }
  return presentes;
}

// Carpeta de configuración de la herramienta existe en disco (D-12): aunque el manifiesto no la registre, el doctor la avisa.
export function carpetaExiste(herramienta, carpetas) {
  return existsSync(carpetas[herramienta]);
}

// Valor de la compactación de Pi: reserveTokens del modelo que nombra el dato `pi:<modelo>=<n>:<estado>`.
export function valorCompactacionPi(ajustes, dato) {
  const modelo = dato.slice("pi:".length, dato.lastIndexOf("="));
  const valor = ajustes?.compaction?.modelOverrides?.[modelo]?.reserveTokens;
  return valor === undefined ? null : `reserveTokens=${JSON.stringify(valor)}`;
}

// Huella de cada archivo de una carpeta copiada (modo descarga): ruta relativa → hash de su contenido.
export function huellasDeArbol(dir, base = dir, salida = {}) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) huellasDeArbol(p, base, salida);
    else if (e.isFile()) salida[path.relative(base, p)] = createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 16);
  }
  return salida;
}
