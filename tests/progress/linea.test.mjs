// Pruebas de la línea de `kit estado` (P21; A1 y A2). Sin red ni CLIs reales.
// Claude, Codex y Pi: fixtures en tests/progress/fixtures/linea/; Codex y Pi se leen desde un HOME temporal
// con el cwd reescrito a la raíz temporal. Reloj fijo con KIT_PROGRESO_AHORA. Borra sus temporales aun si falla.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { construirLinea, leerPasos, planesActivos } from "../../observability/progress/linea.mjs";
import { leerEventos } from "../../memory/progress/eventos.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const KIT_STATUS = join(RAIZ, "scripts", "kit-status.mjs");
const KIT = join(RAIZ, "scripts", "kit.mjs");
const FIXTURES = join(RAIZ, "tests", "progress", "fixtures", "linea");
const LINEA = "P21-prueba · tramo 1 de 2 · paso sin dato · A# sin dato · hace 14 s · intentos sin dato";
const AHORA = "2026-01-01T10:00:20.000Z";

const temporales = [];
function base() {
  const dir = mkdtempSync(join(tmpdir(), "linea-"));
  temporales.push(dir);
  return dir;
}
after(() => {
  for (const dir of temporales) rmSync(dir, { recursive: true, force: true });
});

function leer(nombre) {
  return readFileSync(join(FIXTURES, nombre), "utf8");
}

// Proyecto temporal: changes/P21-prueba/plan.md con el plan de fixture y, opcionalmente, un progress.jsonl.
function proyecto({ progreso = null, estado = "in progress" } = {}) {
  const raiz = base();
  const dir = join(raiz, "changes", "P21-prueba");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "plan.md"), leer("plan.md").replace("status: in progress", `status: ${estado}`));
  if (progreso !== null) writeFileSync(join(dir, "progress.jsonl"), progreso);
  return { raiz, plan: join(dir, "plan.md"), dir };
}

function correr(args, { cwd, home, ahora = AHORA } = {}) {
  return spawnSyncSeguro(process.execPath, args, {
    cwd,
    encoding: "utf8",
    env: { PATH: process.env.PATH ?? "", HOME: home ?? cwd, KIT_PROGRESO_AHORA: ahora, KIT_ESTADO_PISO: "0" },
  });
}

const PLAN = "/x/P21-prueba/plan.md";
const planTexto = leer("plan.md");
const eventosClaude = leerEventos(join(FIXTURES, "claude.jsonl")).eventos;

test("A1 leerPasos separa tramos, Check y A# de cada paso", () => {
  const { pasos, tramos } = leerPasos(planTexto);
  assert.equal(tramos, 2);
  assert.equal(pasos.length, 4);
  assert.equal(pasos[1].cmd, "node dos.mjs");
  assert.deepEqual(pasos[1].as, ["A1", "A2"]);
  assert.equal(pasos[3].tramo, 2);
});

test("A3 comando exitoso sin eventos de paso no infiere paso ni A# y conserva privacidad", () => {
  const eventos = leerEventos(join(FIXTURES, "claude.jsonl")).eventos;
  const linea = construirLinea({ plan: PLAN, texto: planTexto, eventos, ahora: Date.parse(AHORA) });
  assert.match(linea, / · paso sin dato · A# sin dato · /);
  assert.equal(linea.includes("node uno.mjs"), false);
  assert.equal(linea.includes("/x/P21-prueba/plan.md"), false);
});

test("A3 un paso explícito del tramo activo se muestra como declaración, no verificación", () => {
  const linea = construirLinea({
    plan: PLAN,
    texto: planTexto,
    eventos: [{ tipo: "paso_iniciado", seg: 1, id: "1.2", o: "builder", texto: "Segundo paso", t: "2026-01-01T10:00:06.000Z" }],
    ahora: Date.parse(AHORA),
  });
  assert.match(linea, / · paso 2 de 3 · A1, A2 · declarado · /);
});

test("A3 kit estado lee el paso real declarado en tramo-3.md tras kit-nota", () => {
  const raiz = base();
  const dir = join(raiz, "changes", "P21-prueba");
  mkdirSync(dir, { recursive: true });
  const plan = join(dir, "plan.md");
  writeFileSync(plan, "---\nstatus: in progress\nsegment: 3\n---\n# Cambio\n### Segment 3 — Story: ejecución\nDetalle en tramo-3.md.\n");
  writeFileSync(join(dir, "tramo-3.md"), "# Segment 3 — ejecución\n- [ ] 3.1 Ejecutar paso (A3); Check: `node test.mjs`\n");

  const nota = correr([join(RAIZ, "scripts", "kit-nota.mjs"), "changes/P21-prueba/plan.md", "start", "3.1"], { cwd: raiz });
  assert.equal(nota.status, 0, nota.stderr);
  const estado = correr([KIT, "estado", "changes/P21-prueba/plan.md"], { cwd: raiz });
  assert.equal(estado.status, 0, estado.stderr);
  assert.match(estado.stdout, /tramo 3 · total sin dato · paso 1 de 1 · A3 · declarado/);
});

test("A4 kit estado no inventa total con huecos ni cuando falta el tramo activo", () => {
  const texto = `---\nstatus: in progress\nsegment: 3\n---\n# Cambio\n### Segment 1 — Story: uno\n- [ ] 1.1 Paso uno (A1); Check: \`node test.mjs\`\n### Segment 3 — Story: tres\n- [ ] 3.1 Paso tres (A3); Check: \`node test.mjs\`\n`;
  const linea = construirLinea({ plan: PLAN, texto, ahora: Date.parse(AHORA) });
  assert.match(linea, /tramo 3 · total sin dato/);

  const activoAusente = texto.replace("segment: 3", "segment: 2");
  const sinActivo = construirLinea({ plan: PLAN, texto: activoAusente, ahora: Date.parse(AHORA) });
  assert.match(sinActivo, /tramo 2 · total sin dato/);
});

test("A3 ignora ID inexistente o de otro tramo", () => {
  for (const evento of [
    { tipo: "paso_iniciado", seg: 1, id: "1.9", o: "builder", texto: "inexistente", t: "2026-01-01T10:00:06.000Z" },
    { tipo: "paso_iniciado", seg: 2, id: "2.1", o: "builder", texto: "otro tramo", t: "2026-01-01T10:00:06.000Z" },
  ]) {
    const linea = construirLinea({ plan: PLAN, texto: planTexto, eventos: [evento], ahora: Date.parse(AHORA) });
    assert.match(linea, / · paso sin dato · A# sin dato · /);
  }
});

test("A1 con Claude (hook): tramo, paso, A#, actividad e intentos en una línea", () => {
  const linea = construirLinea({
    plan: PLAN,
    texto: planTexto,
    eventos: eventosClaude,
    ahora: Date.parse(AHORA),
  });
  assert.equal(linea, LINEA);
  assert.equal(linea.includes("\n"), false);
});

test("A1 con intentos de state.json: «intentos 1 de 2»", () => {
  const linea = construirLinea({
    plan: PLAN,
    texto: planTexto,
    eventos: eventosClaude,
    state: { tramos: { "1": { intentos: 1 } } },
    ahora: Date.parse(AHORA),
  });
  assert.match(linea, / · intentos 1 de 2$/);
});

test("A1 verify en curso se muestra con su tiempo; un comando que solo contiene «verify-niveles» no cuenta (D-06)", () => {
  const verify = leerEventos(join(FIXTURES, "verify-en-curso.jsonl")).eventos;
  const linea = construirLinea({ plan: PLAN, texto: planTexto, eventos: verify, ahora: Date.parse("2026-01-01T10:03:00.000Z") });
  assert.match(linea, / · verify corriendo desde hace 3 min$/);

  const otro = [{ ...verify[0], cmd: "node --test tests/verify-niveles/" }];
  const sin = construirLinea({ plan: PLAN, texto: planTexto, eventos: otro, ahora: Date.parse("2026-01-01T10:03:00.000Z") });
  assert.equal(sin.includes("verify corriendo"), false);
});

test("A2 hasta 120 s sin comando en curso dice «hace …»; más de 120 s dice «sin actividad desde hace …»", () => {
  const sinActividad = leerEventos(join(FIXTURES, "sin-actividad.jsonl")).eventos;
  const dentro = construirLinea({ plan: PLAN, texto: planTexto, eventos: sinActividad, ahora: Date.parse("2026-01-01T10:02:04.000Z") });
  assert.match(dentro, / · hace 2 min · /);
  const fuera = construirLinea({ plan: PLAN, texto: planTexto, eventos: sinActividad, ahora: Date.parse("2026-01-01T10:04:04.000Z") });
  assert.match(fuera, / · sin actividad desde hace 4 min · /);
});

test("A1 sin eventos ni state: «sin eventos» e «intentos sin dato», nunca cero inventado (D-04)", () => {
  const linea = construirLinea({ plan: PLAN, texto: planTexto, eventos: [], ahora: Date.parse(AHORA) });
  assert.match(linea, / · sin eventos · intentos sin dato$/);
});

test("A1 kit-status --linea con progreso de Claude escribe la línea y changes/<plan>/estado.txt (A2)", () => {
  const p = proyecto({ progreso: leer("claude.jsonl") });
  const r = correr([KIT_STATUS, p.plan, "--linea"], { cwd: p.raiz });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `${LINEA}\n`);
  assert.equal(readFileSync(join(p.dir, "estado.txt"), "utf8"), `${LINEA}\n`);
});

// Codex y Pi: los lectores sellan cada evento con la hora de captura (evento() usa now), no con la de la sesión.
// La línea es correcta salvo el tiempo «hace N s», que aquí se compara como N cualquiera (D-08; pendientes.md).
const sinTiempo = (texto) => texto.replace(/hace \d+ s/, "hace N s");
const LINEA_SIN_TIEMPO = LINEA.replace("hace 14 s", "hace N s");

test("A1 kit-status --linea con Codex: captura la sesión del HOME temporal y da la misma línea (salvo el tiempo, D-08)", () => {
  const p = proyecto();
  const home = base();
  mkdirSync(join(home, ".codex", "sessions"), { recursive: true });
  writeFileSync(join(home, ".codex", "sessions", "rollout-prueba.jsonl"), leer("codex-rollout.jsonl").replaceAll("__RAIZ__", p.raiz));
  const r = correr([KIT_STATUS, p.plan, "--linea"], { cwd: p.raiz, home });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(sinTiempo(r.stdout), `${LINEA_SIN_TIEMPO}\n`);
});

test("A1 kit-status --linea con Pi: captura la sesión del HOME temporal y da la misma línea (salvo el tiempo, D-08)", () => {
  const p = proyecto();
  const home = base();
  mkdirSync(join(home, ".pi", "agent", "sessions"), { recursive: true });
  writeFileSync(join(home, ".pi", "agent", "sessions", "sesion.jsonl"), leer("pi-session.jsonl").replaceAll("__RAIZ__", p.raiz));
  const r = correr([KIT_STATUS, p.plan, "--linea"], { cwd: p.raiz, home });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(sinTiempo(r.stdout), `${LINEA_SIN_TIEMPO}\n`);
});

test("A2 kit-status --linea con progreso sin actividad: «sin actividad desde hace 4 min» en la línea y en estado.txt", () => {
  const p = proyecto({ progreso: leer("sin-actividad.jsonl") });
  const r = correr([KIT_STATUS, p.plan, "--linea"], { cwd: p.raiz, ahora: "2026-01-01T10:04:04.000Z" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, / · sin actividad desde hace 4 min · /);
  assert.equal(readFileSync(join(p.dir, "estado.txt"), "utf8"), r.stdout);
});

test("kit estado sin plan: toma el único approved o in progress; con dos activos o ninguno sale 2", () => {
  const uno = proyecto({ progreso: leer("claude.jsonl") });
  const hecho = join(uno.raiz, "changes", "viejo");
  mkdirSync(hecho, { recursive: true });
  writeFileSync(join(hecho, "plan.md"), leer("plan.md").replace("status: in progress", "status: done"));
  const r = correr([KIT, "estado"], { cwd: uno.raiz });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `${LINEA}\n`);

  const dos = join(uno.raiz, "changes", "otro");
  mkdirSync(dos, { recursive: true });
  writeFileSync(join(dos, "plan.md"), leer("plan.md").replace("status: in progress", "status: approved"));
  assert.equal(planesActivos(uno.raiz).length, 2);
  const varios = correr([KIT, "estado"], { cwd: uno.raiz });
  assert.equal(varios.status, 2);
  assert.match(varios.stderr, /varios planes activos/);

  const ninguno = base();
  const vacio = correr([KIT, "estado"], { cwd: ninguno });
  assert.equal(vacio.status, 2);
  assert.match(vacio.stderr, /no hay ningún plan/);
});

test("kit estado --help sale 0 y muestra el uso", () => {
  const r = correr([KIT, "estado", "--help"], { cwd: RAIZ });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /--linea/);
});

test("sin KIT_ESTADO_PISO, estado.txt se escribe con el piso por defecto de 30 s (D-05)", () => {
  const p = proyecto({ progreso: leer("claude.jsonl") });
  const r = spawnSyncSeguro(process.execPath, [KIT_STATUS, p.plan, "--linea"], {
    cwd: p.raiz,
    encoding: "utf8",
    env: { PATH: process.env.PATH ?? "", HOME: p.raiz, KIT_PROGRESO_AHORA: AHORA },
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(existsSync(join(p.dir, "estado.txt")), true);
  assert.equal(readFileSync(join(p.dir, "estado.txt"), "utf8"), `${LINEA}\n`);
});
