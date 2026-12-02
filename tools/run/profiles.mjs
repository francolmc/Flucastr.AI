import { spawnSyncSeguro } from "../spawn/sync-seguro.mjs";
import { join } from "node:path";

// Herramienta de kit run → nombre que usa resolver.mjs (models.json).
const HERRAMIENTA_RESOLVER = { codex: "codex", claude: "claude-code", pi: "pi" };

function crearResolutoresPerfil(raizKit) {
  // Resuelve modelo o esfuerzo de un agente con resolver.mjs (models.json del kit) para la herramienta de kit run.
  // `effort` solo admite herramienta con codex (traduce el esfuerzo); con claude o pi se llama sin ella.
  function resolverAgente(subcomando, agente, herramienta = "codex") {
    const h = HERRAMIENTA_RESOLVER[herramienta];
    const extra = subcomando === "effort" ? (herramienta === "codex" ? ["codex"] : []) : [h];
    const r = spawnSyncSeguro(process.execPath,[join(raizKit, "scripts", "resolver.mjs"), subcomando, agente, ...extra], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`resolver ${subcomando} ${agente} ${h} falló: ${r.stderr.trim()}`);
    return r.stdout.trim();
  }

  // Umbral de compactación de Codex del agente (compactar-codex de resolver.mjs): "" si no hay uno válido.
  function resolverCompactacion(agente) {
    const r = spawnSyncSeguro(process.execPath,[join(raizKit, "scripts", "resolver.mjs"), "compactar-codex", agente], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`resolver compactar-codex ${agente} falló: ${r.stderr.trim()}`);
    return r.stdout.trim();
  }

  // Modelo y esfuerzo del revisor de kit run (resolver.mjs reviewer): kit_run.reviewer de models.json, o el de planner.
  function resolverRevisorKit(herramienta) {
    const h = HERRAMIENTA_RESOLVER[herramienta];
    const r = spawnSyncSeguro(process.execPath,[join(raizKit, "scripts", "resolver.mjs"), "reviewer", h], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`resolver revisor ${h} falló: ${r.stderr.trim()}`);
    const [modelo, esfuerzo = ""] = r.stdout.split("\n");
    return { modelo, esfuerzo };
  }

  // Rastro del revisor para la nota del plan: modelo:esfuerzo (o solo el modelo). claude y pi usan su perfil.
  function etiquetaRevisor(herramienta) {
    const { modelo, esfuerzo } = resolverRevisorKit(herramienta);
    return esfuerzo ? `${modelo}:${esfuerzo}` : modelo;
  }

  // Rastro del builder para el registro de intentos: modelo:esfuerzo del agente builder en esa herramienta.
  function etiquetaBuilder(herramienta) {
    const r = spawnSyncSeguro(process.execPath,[join(raizKit, "scripts", "resolver.mjs"), "modelo-esfuerzo", "builder", HERRAMIENTA_RESOLVER[herramienta]], { encoding: "utf8" });
    if (r.status !== 0) throw new Error(`resolver modelo-esfuerzo builder ${herramienta} falló: ${r.stderr.trim()}`);
    return r.stdout.trim();
  }

  // Claude debe recibir el mismo hook del proyecto tanto en el builder como en el revisor.
  // Ambos procesos arrancan con cwd=raiz, por lo que Claude carga esta configuración de proyecto.
  function comprobarPoliticaClaude(raiz) {
    const r = spawnSyncSeguro(process.execPath,[join(raizKit, "scripts", "permissions-hook.mjs"), "comprobar", raiz], { encoding: "utf8" });
    if (r.status !== 0 || r.stdout.trim() !== "instalado") {
      throw new Error(`Claude Code no tiene instalada la política conservadora en ${raiz}; ejecuta install.sh --project ${raiz}`);
    }
  }

  return { resolverAgente, resolverCompactacion, resolverRevisorKit, etiquetaRevisor, etiquetaBuilder, comprobarPoliticaClaude };
}

export { crearResolutoresPerfil };
