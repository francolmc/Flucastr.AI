// Cabecera del agente para Claude Code. Claude Code ignora `timeoutMs` (ese plazo es de Pi), así que sale;
// el builder lleva `maxTurns` como tope de turnos del lanzamiento (D-03). Los demás agentes no declaran tope.
// El builder declara solo las herramientas que usa (A1 de builder-ligero); el planner no declara `tools`.
export const MAX_TURNOS_BUILDER = 150;
export const HERRAMIENTAS_BUILDER = "Bash, Read, Edit, Write, Monitor, TaskStop";

export function adaptarCabeceraClaude(cabecera, agente) {
  const sinPlazo = cabecera
    .trimEnd()
    .split("\n")
    .filter((linea) => !/^timeoutMs:/.test(linea))
    .join("\n");
  return agente === "builder"
    ? `${sinPlazo}\nmaxTurns: ${MAX_TURNOS_BUILDER}\ntools: ${HERRAMIENTAS_BUILDER}`
    : sinPlazo;
}
