// Cabecera del agente para Claude Code. Claude Code ignora `timeoutMs` (ese plazo es de Pi), así que sale;
// el builder lleva `maxTurns` como tope de turnos del lanzamiento (D-03). Los demás agentes no declaran tope.
export const MAX_TURNOS_BUILDER = 150;

export function adaptarCabeceraClaude(cabecera, agente) {
  const sinPlazo = cabecera
    .trimEnd()
    .split("\n")
    .filter((linea) => !/^timeoutMs:/.test(linea))
    .join("\n");
  return agente === "builder" ? `${sinPlazo}\nmaxTurns: ${MAX_TURNOS_BUILDER}` : sinPlazo;
}
