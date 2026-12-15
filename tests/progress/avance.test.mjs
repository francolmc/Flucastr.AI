// Avance en vivo (A1, A2): kit-nota start/done y escribirEstado regeneran avance.md. Temporales en tmpdir, borrados al salir.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { escribirEstado } from "../../tools/run/estado.mjs";

const KIT_NOTA = fileURLToPath(new URL("../../scripts/kit-nota.mjs", import.meta.url));

const PLAN = `---
status: in progress
segment: 1
avance: 1
---
# Prueba de avance

### Segment 1 — Story: uno

- [ ] 1.1 Escribir la prueba (A1, A2). Check: \`node --test x.test.mjs\`; expect fallo.
- [ ] Crear el módulo (A1). Check: \`node --check y.mjs\`; expect exit 0.

### Segment 2 — Story: dos

- [ ] 2.1 Otra cosa (A3). Check: \`node z.mjs\`; expect exit 0.
`;

function conDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), "avance-test-"));
  try {
    writeFileSync(join(dir, "plan.md"), PLAN);
    return fn(dir, join(dir, "plan.md"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const nota = (dir, ...args) => spawnSyncSeguro(process.execPath, [KIT_NOTA, "plan.md", ...args], { cwd: dir, encoding: "utf8" });
const leerAvance = (dir) => readFileSync(join(dir, "avance.md"), "utf8");
const eventos = (dir) => (existsSync(join(dir, "progress.jsonl"))
  ? readFileSync(join(dir, "progress.jsonl"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l))
  : []);
const escribirRuns = (dir, lineas) => writeFileSync(join(dir, "runs.jsonl"), lineas.map((l) => JSON.stringify(l)).join("\n") + "\n");

// A1: start/done anexan eventos del builder, regeneran avance.md y rechazan números inexistentes
test("A1 kit-nota start 1.1 anexa paso_iniciado del builder y regenera avance.md", () => conDir((dir) => {
  const r = nota(dir, "start", "1.1");
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  const e = eventos(dir).find((x) => x.tipo === "paso_iniciado");
  assert.ok(e, "falta paso_iniciado");
  assert.equal(e.o, "builder");
  assert.equal(e.id, "1.1");
  assert.equal(e.seg, 1);
  const av = leerAvance(dir);
  assert.match(av, /generado, no editar/i);
  assert.match(av, /\[>\] 1\.1 Escribir la prueba/);
  assert.doesNotMatch(av, /Check:/);
}));

test("A1 kit-nota done 1.1 marca el paso como declarado y el tramo sin estado queda en curso", () => conDir((dir) => {
  assert.equal(nota(dir, "start", "1.1").status, 0);
  assert.equal(nota(dir, "done", "1.1").status, 0);
  const av = leerAvance(dir);
  assert.match(av, /\[x\] 1\.1 Escribir la prueba.*declarado/);
  assert.match(av, /Tramo 1 de 2 — uno · en curso/);
  assert.doesNotMatch(av, /Tramo 1 de 2 — uno · pendiente/);
  assert.doesNotMatch(av, /verificado/);
}));

test("A1 un paso sin número escrito usa N.posición", () => conDir((dir) => {
  const r = nota(dir, "start", "1.2");
  assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
  assert.match(leerAvance(dir), /\[>\] 1\.2 Crear el módulo/);
}));

test("A1 un número inexistente sale 2 sin escribir ni tocar el plan", () => conDir((dir, plan) => {
  const r = nota(dir, "done", "9.9");
  assert.equal(r.status, 2);
  assert.equal(existsSync(join(dir, "progress.jsonl")), false);
  assert.equal(readFileSync(plan, "utf8"), PLAN);
}));

test("A1 start y done no cambian el texto del plan", () => conDir((dir, plan) => {
  nota(dir, "start", "1.1");
  nota(dir, "done", "1.1");
  assert.equal(readFileSync(plan, "utf8"), PLAN);
}));

// A2: escribirEstado regenera avance.md con el estado de cada tramo
test("A2 escribirEstado regenera avance.md y distingue hecho registrado", () => conDir((dir, plan) => {
  escribirRuns(dir, [{ plan: "plan.md", tramo: 1, resultado: "DONE", intentos: 1, motivo_relanzamiento: null, puerta_a: [{ id: "A1", estado: "pasa" }] }]);
  escribirEstado(plan, PLAN);
  const av = leerAvance(dir);
  assert.match(av, /Tramo 1 de 2 — uno · hecho \(registrado\)/);
  assert.match(av, /Tramo 2 de 2 — dos · pendiente/);
}));

test("A5 terminación DONE sin cierre se ve pendiente de revisión, no como actividad", () => conDir((dir, plan) => {
  escribirRuns(dir, [{ plan: "plan.md", tramo: 1, terminacion: { resultado: "DONE" }, intentos: 1, puerta_a: null }]);
  escribirEstado(plan, PLAN);
  const av = leerAvance(dir);
  assert.match(av, /Tramo 1 de 2 — uno · pendiente de revisión/);
  assert.doesNotMatch(av, /Tramo 1 de 2 — uno · en curso/);
}));

test("A4 avance ignora segment en el cuerpo cuando no aparece en el frontmatter", () => conDir((dir, plan) => {
  const texto = PLAN.replace("segment: 1\n", "").replace("### Segment 1", "```yaml\nsegment: 3\n```\n### Segment 1");
  escribirEstado(plan, texto);
  assert.match(leerAvance(dir), /Tramo 1 de 2 — uno/);
  assert.match(leerAvance(dir), /Tramo 2 de 2 — dos/);
}));

test("A4 avance no infiere el total si el tramo activo falta tras secciones consecutivas", () => conDir((dir, plan) => {
  const activoAusente = PLAN.replace("segment: 1", "segment: 3");
  escribirEstado(plan, activoAusente);
  assert.match(leerAvance(dir), /Tramo 1 · total sin dato — uno/);
  assert.match(leerAvance(dir), /Tramo 2 · total sin dato — dos/);
}));

test("A4 avance muestra total solo con tramos consecutivos desde uno que incluyen el activo", () => conDir((dir, plan) => {
  const incompleto = PLAN.replace("segment: 1", "segment: 3").replace("Segment 2", "Segment 3");
  escribirEstado(plan, incompleto);
  assert.match(leerAvance(dir), /Tramo 1 · total sin dato — uno/);
  assert.match(leerAvance(dir), /Tramo 3 · total sin dato — dos/);

  const consecutivo = PLAN.replace("segment: 1", "segment: 2");
  escribirEstado(plan, consecutivo);
  assert.match(leerAvance(dir), /Tramo 1 de 2 — uno/);
  assert.match(leerAvance(dir), /Tramo 2 de 2 — dos/);
}));

test("A2 pausado y devuelto se muestran con su nombre", () => conDir((dir, plan) => {
  escribirRuns(dir, [
    { plan: "plan.md", tramo: 1, resultado: "PAUSED", intentos: 1, motivo_relanzamiento: null, puerta_a: [] },
    { plan: "plan.md", tramo: 2, resultado: "devuelto", intentos: 1, motivo_relanzamiento: null, puerta_a: [] },
  ]);
  escribirEstado(plan, PLAN);
  const av = leerAvance(dir);
  assert.match(av, /Tramo 1 de 2 — uno · pausado/);
  assert.match(av, /Tramo 2 de 2 — dos · devuelto/);
}));

test("A2 un fallo al escribir avance.md no lanza", () => conDir((dir, plan) => {
  mkdirSync(join(dir, "avance.md"));
  assert.doesNotThrow(() => escribirEstado(plan, PLAN));
}));

test("A2 ignora eventos de paso que no son del builder", () => conDir((dir, plan) => {
  const ev = { t: new Date().toISOString(), seg: 1, tipo: "casilla_marcada", o: "inferido", id: "1.1", texto: "x" };
  writeFileSync(join(dir, "progress.jsonl"), JSON.stringify(ev) + "\n");
  escribirEstado(plan, PLAN);
  assert.match(leerAvance(dir), /\[ \] 1\.1 Escribir la prueba/);
}));

test("A2 muestra el último bloqueo posterior al último paso", () => conDir((dir) => {
  assert.equal(nota(dir, "start", "1.1").status, 0);
  assert.equal(nota(dir, "blocked", "falta la ruta del módulo").status, 0);
  assert.match(leerAvance(dir), /Último bloqueo: falta la ruta del módulo/);
}));
