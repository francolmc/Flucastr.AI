import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const COLA = 1500;
const CONTRATO_BUILDER = fileURLToPath(new URL("../../core/agents/builder.md", import.meta.url));
const SKILL_EJECUTAR = fileURLToPath(new URL("../../core/skills/execute-plan/SKILL.md", import.meta.url));
const DETALLE_EJECUTAR = fileURLToPath(new URL("../../core/skills/execute-plan/references/detalle.md", import.meta.url));
const RAIZ_KIT = fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/, "");

function cola(t) {
  return t.length > COLA ? `…${t.slice(-COLA)}` : t;
}

// Cuerpo de core/agents/builder.md sin su cabecera (el bloque inicial entre `---`). Falla si falta el archivo.
function contratoBuilder() {
  return readFileSync(CONTRATO_BUILDER, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
}

// El procedimiento (SKILL.md de execute-plan) viaja dentro del prompt: el builder no tiene que descubrirlo buscando archivos
// (rg no sigue enlaces simbólicos y cada herramienta busca skills en rutas distintas). Falla si falta el archivo.
function procedimientoBuilder() {
  const skill = readFileSync(SKILL_EJECUTAR, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
  return [
    "Skill execute-plan (included here; this is the procedure to follow, do not search for it):",
    skill,
    "",
    `Supporting file of the skill, read it when the skill says so: ${DETALLE_EJECUTAR}`,
    `Kit root: "${RAIZ_KIT}". Where the skill says \`node scripts/<x>\`, run \`node "${RAIZ_KIT}/scripts/<x>"\`.`,
  ].join("\n");
}

// Evidencia del ticket: tickets/ticket-<n>.md → tickets/evidencia-<n>.md (la escribe el builder, sin etiquetas).
function evidenciaDelTicket(ticketRel) {
  return ticketRel.replace(/ticket-(\d+)\.md$/, "evidencia-$1.md");
}

// Cada invocación (también un relanzamiento) lleva el contrato completo delante de la línea de ejecución.
// `ticketRel` (opcional, R05): con ticket la línea nombra solo el ticket y nunca la ruta del plan. Declara lo que
// garantiza kit run (la puerta, la revisión y el estado) y dónde escribir la evidencia; sin ticket no cambia.
function promptBuilder(planRel, tramo, ajuste, ticketRel) {
  const t = tramo ? ` (segment: ${tramo})` : "";
  const base = ticketRel
    ? `Execute ticket ${ticketRel} using the execute-plan skill. Launched by \`kit run\`: it gates approval, runs Verification and the gate, and owns the plan status. Write the check evidence to ${evidenciaDelTicket(ticketRel)} without labels. Respond with the return line.`
    : `Execute plan ${planRel}${t} using the execute-plan skill. Respond with the return line.`;
  // Con ticket, la ruta del plan sale también del texto de ajuste (retorno PAUSED previo, git status, resumen): el builder no la ve.
  const ajusteSinPlan = ticketRel && ajuste ? ajuste.split(planRel).join("(plan)") : ajuste;
  const cuerpo = ajusteSinPlan ? `${base}\n\nFix before continuing:\n${ajusteSinPlan}` : base;
  return `Builder contract:\n${contratoBuilder()}\n\n---\n${procedimientoBuilder()}\n\n---\n${cuerpo}`;
}

function claveFalloVerificacion(v) {
  return `${v.status ?? "sin-codigo"}:${(v.stdout + v.stderr).trim().replace(/\s+/g, " ")}`;
}

// Umbral del revisor (R01): RETURNED solo por cuatro causas graves (defectos); el resto va en menores con APPROVED. Cada hallazgo lleva archivo, línea, A# y comando dentro de `descripcion`.
// `puertaTexto` (opcional, de textoParaRevisor) y `decisionesRel` (ruta de decisions.md, opcional): sin ellos, el prompt no lleva sus líneas; el resto no cambia.
// `evidenciaRel` (opcional, D-14): con ticket, la evidencia tickets/evidencia-<n>.md que el revisor debe leer; sin ella no cambia.
function promptRevisor(planRel, diff, esquema, puertaTexto, decisionesRel, evidenciaRel) {
  return [
    `Review plan ${planRel} against the diff below. Read only; do not write anything.`,
    "Return ONLY JSON that conforms to this schema, with no surrounding text:",
    JSON.stringify(esquema),
    "Use veredicto APPROVED if the Aceptación requirements are met, with or without menores; RETURNED only for the four causes below; PAUSED if something missing cannot be decided.",
    "RETURNED is allowed only for these causes, each one a defecto: 1) a broken A# (a simulated flow where the criterion requires the real one, a missing error or negative case, or evidence whose commands or facts do not hold); 2) a Blockers item: commit, secrets, altered acceptance tests, or verify failing; 3) security; 4) Scope. Review every A# of the Aceptación in full and list every defecto in one response, without stopping at the first.",
    "Every other finding is a menor, and menores never justify RETURNED: use veredicto APPROVED with them. Each defecto and each menor is one item: archivo (file path), linea (integer line; 0 when no line applies), criterio (its A#), descripcion (what fails, then the command that shows it, or the plan's command for that A#). You only read: judge simulated flows and negative cases from the diff and the evidence.",
    ...(decisionesRel ? [`Decisions: ${decisionesRel}. Read it; do not reopen active rows; a diff that contradicts one is a defect; cite its ID in criterio, e.g. "A# (D-NN)".`] : []),
    ...(evidenciaRel ? [`Ticket evidence: ${evidenciaRel}. Judge each A# against the commands and exit codes it records; the gate already ran them.`] : []),
    ...(puertaTexto ? ["", puertaTexto] : []),
    "",
    "--- diff ---",
    diff,
  ].join("\n");
}

export { claveFalloVerificacion, cola, evidenciaDelTicket, promptBuilder, promptRevisor };
