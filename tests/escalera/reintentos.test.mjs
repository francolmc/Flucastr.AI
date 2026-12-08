// Reintentos por ticket (R08, D-01 a D-03, D-05): dos corridas del builder en total, handoff con diff y política del plan.
// Funciones puras: no lanzan procesos ni leen el repo más que el texto del plan que se les pasa.

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { decidir, historial, MAX_RELANZAMIENTOS, opcionesPasoTres } from "../../tools/run/escalera.mjs";
import { handoff, MAX_LINEAS_DIFF } from "../../tools/run/handoff.mjs";
import { politicaDelPlan } from "../../tools/run/plan.mjs";

describe("A1: dos corridas del builder y sin tercera", () => {
  test("MAX_RELANZAMIENTOS es 1 (dos corridas en total)", () => {
    assert.equal(MAX_RELANZAMIENTOS, 1);
  });

  test("primera falla de tarea relanza con handoff (paso 1)", () => {
    assert.deepEqual(decidir({ clase: "tarea", usados: 0, fallasTarea: 0 }), { accion: "relanzar", paso: 1 });
  });

  test("dos fallas de tarea devuelven, nunca relanzan una tercera vez", () => {
    const registros = [
      JSON.stringify({ plan: "p", tramo: 1, resultado: "FAIL", clase: "tarea", paso: 0, relanzamientos: 0 }),
      JSON.stringify({ plan: "p", tramo: 1, resultado: "FAIL", clase: "tarea", paso: 1, relanzamientos: 1 }),
    ];
    const h = historial(registros, "p", 1);
    const d = decidir({ clase: "tarea", usados: h.usados, fallasTarea: h.fallasTarea });
    assert.equal(d.accion, "devolver");
    assert.equal(d.agotada, true);
    assert.notEqual(d.accion, "relanzar");
  });

  test("ninguna clase de tarea pide consejo", () => {
    for (const fallas of [0, 1, 2, 3]) {
      assert.notEqual(decidir({ clase: "tarea", usados: 0, fallasTarea: fallas, consejo: false }).accion, "consejo");
    }
  });

  test("infra tiene el mismo cupo: un relanzamiento y luego se devuelve", () => {
    assert.equal(decidir({ clase: "infra", usados: 0 }).accion, "relanzar");
    assert.equal(decidir({ clase: "infra", usados: 1 }).accion, "devolver");
  });
});

describe("A2: el paso 3 no ofrece modelo superior en Pi", () => {
  test("opcionesPasoTres con Pi no tiene modelo_superior", () => {
    const opciones = opcionesPasoTres({ herramienta: "pi" });
    assert.equal(opciones.some((o) => o.clave === "modelo_superior"), false);
    assert.equal(opciones.length, 2);
  });

  test("opcionesPasoTres con Claude Code o Codex sí ofrece modelo_superior", () => {
    for (const herramienta of ["claude", "codex"]) {
      assert.equal(opcionesPasoTres({ herramienta }).some((o) => o.clave === "modelo_superior"), true);
    }
  });
});

describe("A6: handoff de 40 líneas de error y diff cortado a 300", () => {
  test("conserva las últimas 40 líneas del error, no las 10", () => {
    const error = Array.from({ length: 50 }, (_, i) => `linea ${i + 1}`).join("\n");
    const texto = handoff({ error });
    assert.ok(texto.includes("linea 11\n"));
    assert.ok(texto.includes("linea 50"));
    assert.ok(!texto.includes("linea 10\n"));
  });

  test("incluye el diff del intento anterior", () => {
    const texto = handoff({ diff: "+const a = 1;\n-const b = 2;" });
    assert.ok(texto.includes("Diff del intento anterior:\n+const a = 1;\n-const b = 2;"));
  });

  test("corta el diff a 300 líneas con aviso", () => {
    const diff = Array.from({ length: 320 }, (_, i) => `+l${i + 1}`).join("\n");
    const texto = handoff({ diff });
    assert.ok(texto.includes("+l300"));
    assert.ok(!texto.includes("+l301"));
    assert.ok(texto.includes(`diff cortado: ${320 - MAX_LINEAS_DIFF} líneas omitidas`));
  });
});

describe("A6: política del plan (escalada y tope_min)", () => {
  test("sin campos, escalada auto y tope_min 25 (D-04)", () => {
    assert.deepEqual(politicaDelPlan("---\nstatus: approved\n---\n# x\n"), { escalada: "auto", tope_min: 25 });
  });

  test("escalada pedir explícita sigue pidiendo", () => {
    assert.deepEqual(politicaDelPlan("---\nescalada: pedir\n---\n"), { escalada: "pedir", tope_min: 25 });
  });

  test("lee escalada auto y tope_min 40", () => {
    assert.deepEqual(politicaDelPlan("---\nescalada: auto\ntope_min: 40\n---\n"), { escalada: "auto", tope_min: 40 });
  });

  test("un valor de escalada desconocido vuelve a pedir", () => {
    assert.equal(politicaDelPlan("---\nescalada: otro\n---\n").escalada, "pedir");
  });
});
