// Autonomía del planner tras Gate 1 (planner-autonomo, D-01 a D-04). A1: sin `escalada` el plan usa `auto`; `pedir`
// explícito o un valor desconocido o vacío siguen pidiendo. Las frases son literales: si cambian, cambia esta comprobación.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { diagnostico, pasoTresTexto } from "../../tools/run/escalera.mjs";
import { politicaDelPlan } from "../../tools/run/plan.mjs";

const PLAN = "---\nstatus: approved\n---\n# x\n";

describe("A1: sin escalada, la escalera es auto", () => {
  test("un plan sin campo escalada tiene política auto", () => {
    assert.equal(politicaDelPlan(PLAN).escalada, "auto");
  });

  test("escalada auto explícita sigue siendo auto", () => {
    assert.equal(politicaDelPlan("---\nescalada: auto\n---\n").escalada, "auto");
  });

  test("escalada pedir explícita sigue siendo pedir", () => {
    assert.equal(politicaDelPlan("---\nescalada: pedir\n---\n").escalada, "pedir");
  });

  test("un valor desconocido o vacío da pedir", () => {
    assert.equal(politicaDelPlan("---\nescalada: otro\n---\n").escalada, "pedir");
    assert.equal(politicaDelPlan("---\nescalada:\n---\n").escalada, "pedir");
  });

  test("el paso 3 sin escalada dice que el planner aplica una opción sin preguntar", () => {
    const { escalada } = politicaDelPlan(PLAN);
    assert.ok(pasoTresTexto(escalada, "claude").startsWith("paso 3 (auto: el planner aplica una opción sin preguntar): "));
  });

  test("el paso 3 con escalada pedir conserva la pregunta a la persona", () => {
    assert.ok(pasoTresTexto("pedir", "claude").startsWith("paso 3 (la persona aprueba --paso 3 o elige una): "));
  });

  test("diagnósticos plan y decision: el planner resuelve y pregunta solo por riesgo de daño", () => {
    for (const clase of ["plan", "decision"]) {
      const linea = diagnostico({ clase, senal: "x" });
      assert.ok(linea.startsWith(`Diagnóstico: clase=${clase}; señal=x; qué hacer=`), clase);
      assert.ok(linea.includes("el planner"), clase);
      assert.ok(linea.includes("riesgo de daño"), clase);
      assert.ok(linea.includes("atascos.md"), clase);
      assert.ok(!linea.includes("con la persona"), clase);
    }
  });
});

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url), "utf8");
const ATASCOS = leer("core/references/planner/atascos.md");
const PAUSED = leer("core/references/planner/paused-and-interrupted.md");
const PLANNER = leer("core/agents/planner.md");

describe("A2: la regla 4 de atascos.md y la escalera coherente con ella", () => {
  test("atascos.md tiene la regla 4 con la lista cerrada de daño", () => {
    for (const frase of [
      "4. After Gate 1, with `escalada` absent or `auto`, resolve builder blockers yourself; do not ask. `escalada: pedir` keeps asking.",
      "(a) delete or migrate data, or change a schema",
      "(b) touch access, identity, security, secrets or money",
      "(c) break an API contract or change what was asked",
      "(d) remove or weaken a test, or close with `verify` failing",
      "(e) need what only the person can do",
      "If unsure, ask.",
    ]) assert.ok(ATASCOS.includes(frase), frase);
  });

  test("atascos.md registra la decisión autónoma, un rescate por ticket y la lista al cierre", () => {
    for (const frase of [
      "Record a `D-NN` row whose reason starts `autónoma:`",
      "One rescue per ticket. If it fails: `partial` with one recommendation.",
      "Never set aside `runs.jsonl` to gain runs.",
      "At Gate 2 list those rows under `Decidí sin preguntarte:`.",
      "The rule 4 rescue is one additional launch.",
    ]) assert.ok(ATASCOS.includes(frase), frase);
  });

  test("paused-and-interrupted.md: el default auto incluye 3c y pedir conserva el sí", () => {
    assert.ok(PAUSED.includes("`auto` (default) applies one option without asking, including 3c once"));
    assert.ok(PAUSED.includes("`pedir` asks the person to approve one option and require the person's explicit yes every time for 3c"));
    assert.ok(PAUSED.includes("a message of at most 8 lines with 2–3 closed options, one recommended"));
  });

  test("paused-and-interrupted.md remite a la regla 4 en plan, decisión, entorno y pasos 2-4", () => {
    assert.ok(PAUSED.split("`atascos.md` rule 4").length - 1 >= 4);
  });

  test("planner.md resuelve los bloqueos del builder por la regla 4 sin preguntar", () => {
    assert.ok(PLANNER.includes("- Builder blockers after Gate 1: resolve them by `atascos.md` rule 4 without asking, unless `escalada: pedir`."));
  });
});

const PLANNING = leer("core/references/planner/planning.md");
const CONDUCT = leer("core/references/planner/conduct.md");
const WORKFLOW = leer("core/references/planner/workflow-detail.md");
const COMO = leer("docs/como-funciona.md");

describe("A3: las demás referencias citan la regla 4 y no exigen preguntar fuera de ella", () => {
  test("las cuatro rutas citan la regla 4 de atascos.md", () => {
    assert.ok(PLANNING.includes("`atascos.md` rule 4"), "planning.md");
    assert.ok(CONDUCT.includes("`atascos.md` rule 4"), "conduct.md");
    assert.ok(WORKFLOW.includes("`atascos.md` rule 4"), "workflow-detail.md");
    assert.ok(COMO.includes("regla 4 de `core/references/planner/atascos.md`"), "como-funciona.md");
  });

  test("ninguna ruta exige preguntar tras Gate 1 fuera de la regla 4", () => {
    assert.ok(!PLANNING.includes("or repeated `PAUSED`"), "planning.md");
    assert.ok(!CONDUCT.includes("a defect returned by the builder, or a product decision"), "conduct.md");
    assert.ok(!WORKFLOW.includes("Otherwise offer only `partial`"), "workflow-detail.md");
    assert.ok(!COMO.includes("`escalada: pedir` (por defecto) pregunta"), "como-funciona.md");
  });

  test("planning.md: un bloqueo del builder tras Gate 1 pregunta solo en la lista de daño", () => {
    assert.ok(PLANNING.includes("a builder blocker follows `atascos.md` rule 4: ask only for its damage list (a) to (e)"));
  });

  test("conduct.md: con por-prompt, un defecto devuelto sigue la regla 4 y no genera pregunta", () => {
    assert.ok(CONDUCT.includes("a defect returned by the builder follows that rule"));
  });

  test("workflow-detail.md: auto resuelve por la regla 4 y pedir conserva el sí de 3c", () => {
    assert.ok(WORKFLOW.includes("Under `auto`, a blocker is resolved by `atascos.md` rule 4"));
    assert.ok(WORKFLOW.includes("`escalada: pedir` asks the person's explicit yes first"));
  });

  test("como-funciona.md: el default es auto y clase plan no pide sí bajo auto", () => {
    assert.ok(COMO.includes("`escalada: auto` (por defecto)"));
    assert.ok(COMO.includes("bajo `auto`, el planner corrige por la regla 4"));
  });
});

const LAUNCH = leer("core/references/planner/launch.md");

describe("A4: volver a sellar tras la regla 4 no exige un sí fuera de la lista de daño", () => {
  test("launch.md, sección Seal, remite a la regla 4 y conserva el sí para pedir y la lista de daño", () => {
    for (const frase of [
      "`atascos.md` rule 4",
      "reseal without asking for a new yes",
      "`escalada: pedir` still requires the person's yes",
      "the damage list (a) to (e)",
    ]) assert.ok(LAUNCH.includes(frase), frase);
  });
});
