#!/usr/bin/env node
// kit preflight: comprueba, antes de lanzar al builder, lo que antes eran reglas sueltas del planner:
// estado approved, procedimiento del builder, sello del plan, base limpia y rama por cada repo, y avisos de review-plan.
// Cada BLOQUEA trae `Siguiente:` con el comando que lo resuelve. Solo lee; `sellar` es lo único que escribe.
//
// Uso:
//   node scripts/kit-preflight.mjs <plan.md> [--root <dir>]     revisa y dice si se puede lanzar
//   node scripts/kit-preflight.mjs sellar <plan.md>             guarda approved_hash en el plan (tras el sí de Gate 1)
// Salida: 0 listo (puede haber advertencias), 1 bloqueado, 2 uso.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preflight, sellarPlan, textoPreflight } from "../tools/run/preflight.mjs";

const RAIZ_KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function uso(mensaje) {
  console.error(`error: ${mensaje}`);
  console.error("uso: node scripts/kit-preflight.mjs <plan.md> [--root <dir>]\n     node scripts/kit-preflight.mjs sellar <plan.md>");
  process.exit(2);
}

const argv = process.argv.slice(2);
if (argv[0] === "sellar") {
  if (argv.length !== 2) uso("sellar necesita exactamente el plan");
  const plan = path.resolve(argv[1]);
  if (!existsSync(plan)) uso(`no existe el plan ${argv[1]}`);
  process.stdout.write(`sellado: approved_hash=${sellarPlan(plan)}\n`);
  process.exit(0);
}

let plan = null;
let raiz = process.cwd();
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--root") raiz = path.resolve(argv[++i] ?? "");
  else if (argv[i].startsWith("--")) uso(`opción desconocida ${argv[i]}`);
  else if (plan === null) plan = argv[i];
  else uso(`sobra el argumento ${argv[i]}`);
}
if (!plan) uso("falta el plan");
const planPath = path.resolve(raiz, plan);
if (!existsSync(planPath)) uso(`no existe el plan ${plan}`);

const resultado = preflight({ planPath, raiz, raizKit: RAIZ_KIT });
process.stdout.write(textoPreflight(resultado));
process.exit(resultado.bloqueado ? 1 : 0);
