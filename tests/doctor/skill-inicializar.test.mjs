// Doctor: la skill completa lo que el script no puede tras SIN INICIALIZAR (A6 del cambio doctor-inicializar).
// Son comprobaciones de texto sobre los documentos que la persona y el agente leen: cada frase exigida es literal o
// una expresión que solo acepta el sentido pedido.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const leer = (rel) => readFileSync(path.join(raiz, rel), "utf8");

const skill = leer("core/skills/doctor/SKILL.md");

// A6: la skill exige mostrar el plan y esperar el sí antes de aplicar.
test("A6: la skill muestra el plan de --init y espera el sí antes de --apply", () => {
  assert.match(skill, /SIN INICIALIZAR/);
  assert.match(skill, /--init/);
  assert.match(skill, /--apply/);
  assert.ok(skill.indexOf("--init") < skill.indexOf("--apply"), "--apply debe ir después de --init");
  assert.match(skill, /show (the|its) plan[\s\S]*wait[\s\S]*(yes|approval)/i);
});

// A6: según haya código o no, la skill carga define-project o prepare-project.
test("A6: la skill elige define-project sin código y prepare-project con código", () => {
  assert.match(skill, /define-project/);
  assert.match(skill, /prepare-project/);
  assert.match(skill, /without code[\s\S]*define-project|define-project[\s\S]*without code/i);
  assert.match(skill, /with code[\s\S]*prepare-project|prepare-project[\s\S]*with code/i);
});

// A6: resumen de specs en el documento del proyecto, sin escribirlo desde cero.
test("A6: la skill resume las specs en docs/proyecto.md y no lo escribe desde cero", () => {
  assert.match(skill, /summar\w*[\s\S]*specs?[\s\S]*docs\/proyecto\.md|docs\/proyecto\.md[\s\S]*summar\w*[\s\S]*specs?/i);
  assert.match(skill, /never[\s\S]*from scratch|from scratch[\s\S]*never|not from scratch/i);
});

// A6: un plan draft por cambio activo, creado con plan-change.
test("A6: la skill deja un plan draft por cambio activo con plan-change", () => {
  assert.match(skill, /plan-change/);
  assert.match(skill, /draft/);
  assert.match(skill, /active change/i);
});

// A6: el bloque OpenSpec se quita solo con aprobación.
test("A6: el bloque OpenSpec se quita solo con aprobación", () => {
  assert.match(skill, /OpenSpec/);
  assert.match(skill, /remov\w*[\s\S]*OpenSpec[\s\S]*(approval|approves)|OpenSpec[\s\S]*remov\w*[\s\S]*(approval|approves)/i);
});

// A6 (D-03): si falta verify, la skill deja un plan draft para crearlo; no lo construye.
test("A6: si falta verify, la skill deja un plan draft para verify (D-03)", () => {
  assert.match(skill, /verify[\s\S]*draft|draft[\s\S]*verify/);
  assert.match(skill, /(do not|does not|never) (build|create|write) verify|verify[\s\S]*not[\s\S]*build/i);
});

// A6 (D-12): la referencia del planner no prohíbe al agente de la skill ejecutar --init ni --apply tras el sí.
test("A6: la referencia del planner deja al agente de la skill ejecutar --init y --apply tras el sí (D-12)", () => {
  const ref = leer("core/references/planner/doctor.md");
  assert.doesNotMatch(ref, /Only the person runs/i);
  assert.match(ref, /doctor` skill[\s\S]*--init[\s\S]*--apply[\s\S]*(yes|approv)/i);
  assert.doesNotMatch(ref, /planner does not run/i);
});

// A6 (D-12): el bloque OpenSpec sale de AGENTS.md o CLAUDE.md, y las specs y cambios activos están en old/openspec/openspec/.
test("A6: la skill ubica specs y cambios activos en old/openspec/openspec/ y el bloque en AGENTS.md o CLAUDE.md (D-12)", () => {
  assert.match(skill, /old\/openspec\/openspec\/specs/);
  assert.match(skill, /old\/openspec\/openspec\/changes/);
  assert.match(skill, /archive/);
  assert.match(skill, /AGENTS\.md[\s\S]*CLAUDE\.md|CLAUDE\.md[\s\S]*AGENTS\.md/);
});

// A6: el contrato, la referencia del planner y la documentación nombran --init.
test("A6: contrato, referencia del planner y docs/como-funciona.md nombran --init", () => {
  for (const rel of ["core/contracts/doctor.md", "core/references/planner/doctor.md", "docs/como-funciona.md"]) {
    assert.match(leer(rel), /--init\b/, `${rel} no nombra --init`);
  }
});

// A2: las cuatro piezas nombran --init y --apply, sin opciones en español ni la frase que dice que van en español.
test("A2: skill, referencia, contrato y docs nombran --init y --apply y ninguna opción española", () => {
  for (const rel of ["core/skills/doctor/SKILL.md", "core/references/planner/doctor.md", "core/contracts/doctor.md", "docs/como-funciona.md"]) {
    const texto = leer(rel);
    assert.match(texto, /--init\b/, `${rel} no nombra --init`);
    assert.match(texto, /--apply\b/, `${rel} no nombra --apply`);
    assert.doesNotMatch(texto, /--inicializar|--aplicar/, `${rel} aún nombra una opción en español`);
    assert.doesNotMatch(texto, /opciones (van|se escriben) en español|sus opciones en español|options (are|go) in Spanish/i, `${rel} dice que las opciones van en español`);
  }
});

// A3: planner.md trae los textos del sí y de la marca del kit; la skill y la referencia invocan por <kit-root>, y la skill da el comando completo si el sandbox niega.
test("A3: planner.md trae los textos del sí y de la marca del kit; la skill invoca por <kit-root> y da el comando si el sandbox niega", () => {
  const planner = leer("core/agents/planner.md");
  const ref = leer("core/references/planner/doctor.md");
  assert.ok(planner.includes("After the person's yes, the `doctor` skill may run `--init --apply`."), "falta el texto del sí en Read-only commands");
  assert.ok(planner.includes("No `.flucastr/lock.json`: load `doctor` first; on `SIN INICIALIZAR`, offer to initialize; if declined, continue."), "falta el texto de la marca del kit en 1. Explore");
  assert.match(skill, /<kit-root>\/scripts\/kit" doctor/);
  assert.match(ref, /<kit-root>\/scripts\/kit" doctor/);
  assert.match(skill, /~\/\.flucastr-ai\/raiz/);
  assert.match(skill, /sandbox denies a write[\s\S]*full command/i);
});
