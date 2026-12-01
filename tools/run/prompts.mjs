import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const COLA = 1500;
const CONTRATO_BUILDER = fileURLToPath(new URL("../../core/agents/builder.md", import.meta.url));

function cola(t) {
  return t.length > COLA ? `…${t.slice(-COLA)}` : t;
}

// Cuerpo de core/agents/builder.md sin su cabecera (el bloque inicial entre `---`). Falla si falta el archivo.
function contratoBuilder() {
  return readFileSync(CONTRATO_BUILDER, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
}

// Cada invocación (también un relanzamiento) lleva el contrato completo delante de la línea de ejecución.
function promptBuilder(planRel, tramo, ajuste) {
  const t = tramo ? ` (segment: ${tramo})` : "";
  const base = `Execute plan ${planRel}${t} using the execute-plan skill. Respond with the return line.`;
  const cuerpo = ajuste ? `${base}\n\nFix before continuing:\n${ajuste}` : base;
  return `Builder contract:\n${contratoBuilder()}\n\n---\n${cuerpo}`;
}

function claveFalloVerificacion(v) {
  return `${v.status ?? "sin-codigo"}:${(v.stdout + v.stderr).trim().replace(/\s+/g, " ")}`;
}

// Los controles A8 van siempre: lista todos los defectos (sin parar en el primero), cada uno con archivo, línea, A# y comando dentro de `descripcion`, y aplica cuatro controles por A#.
// `puertaTexto` (opcional, de textoParaRevisor) y `decisionesRel` (ruta de decisions.md, opcional): sin ellos, el prompt no lleva sus líneas; el resto no cambia.
function promptRevisor(planRel, diff, esquema, puertaTexto, decisionesRel) {
  return [
    `Review plan ${planRel} against the diff below. Read only; do not write anything.`,
    "Return ONLY JSON that conforms to this schema, with no surrounding text:",
    JSON.stringify(esquema),
    "Use veredicto APPROVED if the Aceptación requirements are met; RETURNED with defects (archivo, linea, criterio) otherwise; PAUSED if something missing cannot be decided.",
    "List ALL defects in one response: review every A# of the Aceptación in full and do not stop at the first defect. Each defect is one item: archivo (file path), linea (integer line; 0 when no line applies), criterio (its A#), descripcion (what fails, then the command that shows it, or the plan's command for that A#).",
    "For every A#, apply four checks: 1) review the whole criterion; 2) check that the real flow was tested, not a simulation; 3) check error and negative cases on their own, not only the happy path; 4) check that the commands and facts claimed in the evidence hold. You only read, so judge checks 2 and 3 from the diff and the evidence; report each failed check as a defect.",
    ...(decisionesRel ? [`Decisions: ${decisionesRel}. Read it; do not reopen active rows; a diff that contradicts one is a defect; cite its ID in criterio, e.g. "A# (D-NN)".`] : []),
    ...(puertaTexto ? ["", puertaTexto] : []),
    "",
    "--- diff ---",
    diff,
  ].join("\n");
}

export { claveFalloVerificacion, cola, promptBuilder, promptRevisor };
