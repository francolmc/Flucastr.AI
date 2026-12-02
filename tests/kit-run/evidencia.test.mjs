// Evidencia por A# de la puerta mecánica (R02, A4): ejecutarPuerta usa las herramientas reales del kit sobre un plan temporal
// y devuelve filasA con id, estado, comando, exit, cola y huella. Sin modelos ni red.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { ejecutarPuerta } from "../../tools/run/puerta.mjs";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const temporales = [];
after(() => {
  for (const dir of temporales) rmSync(dir, { recursive: true, force: true });
});

// Proyecto temporal con un plan de tres criterios: pasa, falla (exit 3 esperado 0) y cola larga de 50 líneas.
function proyectoConPlan(criterios) {
  const raiz = mkdtempSync(join(tmpdir(), "puerta-evidencia-"));
  temporales.push(raiz);
  // Repositorio git vacío: la huella del árbol (fingerprintTree) necesita git.
  spawnSyncSeguro("git", ["init", "-q"], { cwd: raiz, encoding: "utf8" });
  mkdirSync(join(raiz, "changes", "prueba"), { recursive: true });
  const plan = join(raiz, "changes", "prueba", "plan.md");
  writeFileSync(plan, `---
status: in progress
repos: [.]
type: code
---
# Plan de prueba de evidencia

## Steps

### Segment 1 — Story: evidencia por criterio

Acceptance:
${criterios.join("\n")}
`);
  return { raiz, plan: join("changes", "prueba", "plan.md") };
}

const PASA = "- A1: el proceso sale 0; check with `node -e \"process.exit(0)\"`; expect exit 0.";
const FALLA = "- A2: sale 3 pero se espera 0; check with `node -e \"process.exit(3)\"`; expect exit 0.";
const CUARENTA = "- A3: imprime 50 líneas; check with `node -e \"for (let i = 1; i <= 50; i++) console.log('linea ' + i)\"`; expect exit 0.";

test("A4: la puerta verde registra por A# id, comando, exit, cola ≤40 líneas y huella", () => {
  const { raiz, plan } = proyectoConPlan([PASA, CUARENTA]);
  const p = ejecutarPuerta({ planPath: plan, raiz });
  const a1 = p.filasA.find(f => f.id === "A1");
  const a3 = p.filasA.find(f => f.id === "A3");
  assert.equal(a1.estado, "pasa");
  assert.equal(a1.comando, 'node -e "process.exit(0)"');
  assert.equal(a1.exit, 0);
  assert.equal(typeof a1.cola, "string");
  assert.match(a1.huella, /^[0-9a-f]{64}$/);
  assert.equal(a3.exit, 0);
  assert.ok(a3.cola.split("\n").length <= 40, "la cola no pasa de 40 líneas");
  assert.equal(a3.cola.split("\n").at(-1), "linea 50");
  assert.equal(a1.huella, a3.huella, "la huella es la del árbol al cierre de la puerta");
});

test("A4: la puerta roja lleva en la lista el comando y el exit del A# en rojo (A1)", () => {
  const { raiz, plan } = proyectoConPlan([PASA, FALLA]);
  const p = ejecutarPuerta({ planPath: plan, raiz });
  assert.equal(p.bloquea, true);
  const a2 = p.filasA.find(f => f.id === "A2");
  assert.equal(a2.estado, "falla");
  assert.equal(a2.exit, 3);
  const linea = p.lista.find(l => l.startsWith("A2:"));
  assert.ok(linea, "A2 aparece en la lista");
  assert.match(linea, /\(comando: node -e "process\.exit\(3\)"; exit 3\)$/);
});

test("A4: sin el plan de criterios la puerta no inventa filas por A#", () => {
  const raiz = mkdtempSync(join(tmpdir(), "puerta-evidencia-vacia-"));
  temporales.push(raiz);
  mkdirSync(join(raiz, "changes", "prueba"), { recursive: true });
  writeFileSync(join(raiz, "changes", "prueba", "plan.md"), "---\nstatus: in progress\nrepos: [.]\ntype: code\n---\n# Sin criterios\n");
  const p = ejecutarPuerta({ planPath: join("changes", "prueba", "plan.md"), raiz });
  assert.deepEqual(p.filasA, []);
});
