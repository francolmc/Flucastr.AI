#!/usr/bin/env node
// Arnés de kit run con builder, verificación y revisor simulados (A1, A2, A3, A5).
// Cada caso corre scripts/kit-run.mjs en un repo git temporal con ejecutables falsos.
// Los falsos anotan cada invocación en un registro JSON-lines; el caso lo lee y compara.
// Sin red, sin CLIs reales, sin escribir fuera de un temporal que se borra al salir.

import assert from "node:assert/strict";
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { fileURLToPath } from "node:url";
import { promptRevisor } from "../../tools/run/prompts.mjs";
import { ESQUEMA_VEREDICTO } from "../../tools/run/verdict.mjs";
import { ejecutarPuerta, filasCheck, herramientasFaltantes, textoParaBuilder, textoParaRevisor } from "../../tools/run/puerta.mjs";

const KIT = fileURLToPath(new URL("../../scripts/kit-run.mjs", import.meta.url));
const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const KIT_RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const PLAN = `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: 1
---
# Prueba de kit run

## Scope
- \`creado.txt\`
- \`segundo.txt\`
Scope ampliable para registros del cambio: \`changes/prueba/decisions.md\`, \`changes/prueba/notes.md\`, \`changes/prueba/progress.jsonl\`, \`changes/prueba/progress-resumen.md\`, \`changes/prueba/runs.jsonl\`

## Steps
### Segment 1 — Story: prueba
Acceptance:
- A1: creado.txt existe; check with \`node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"\`; expect exit 0.
TODO:
- [x] crear creado.txt. Check: \`node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"\`; expect exit 0.

## Verification
\`./verify\`

## Evidence
A1:
$ node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"
exit 0
`;
const PLAN_CONTINUA = PLAN.replace("segment: 1\n", "segment: 1\ncontinuity: continuous\n")
  .replace("- [x] crear creado.txt", "- [ ] crear primero.txt\n- [ ] crear segundo.txt");
// Con `escalada: pedir` explícito (D-04): sin el campo, el default es auto y el paso 3 lo aplica el planner.
const PLAN_PEDIR = PLAN.replace("status: approved", "status: approved\nescalada: pedir");
// Una línea de runs.jsonl de kit run para el tramo 1 (la forma que escribe kit run).
const registroTarea = (campos) => JSON.stringify({ plan: PLAN_REL, tramo: 1, resultado: "devuelto", clase: "tarea", fecha: new Date().toISOString(), ...campos }) + "\n";
// Escalera agotada: dos relanzamientos y una falla de tarea; el único paso que queda es el 3, con aprobación.
const sembrarAgotada = (raiz) => writeFileSync(join(raiz, "changes/prueba/runs.jsonl"), registroTarea({ relanzamientos: 2, paso: 2 }));
const conPasoTres = (raiz) => ["--root", raiz, "--paso", "3"];

const CABECERA = `#!${process.execPath}\n`;
const REGISTRO = `
import { appendFileSync, readFileSync } from "node:fs";
const args = process.argv.slice(2);
const entrada = (() => { try { return readFileSync(0, "utf8"); } catch { return ""; } })();
export function anotar(rol, extra = {}) {
  appendFileSync(process.env.KR_LOG, JSON.stringify({ rol, args, entrada, ...extra }) + "\\n");
}
`;
const FALSOS = {
  // Builder: crea creado.txt en la raíz del repo y devuelve DONE.
  "builder.mjs": `${CABECERA}${REGISTRO}
import { writeFileSync } from "node:fs";
import { join } from "node:path";
// Como execute-plan (paso 1): solo arranca con status approved; lo pasa a in progress al empezar.
const planPath = join(process.cwd(), "changes/prueba/plan.md");
const estado = readFileSync(planPath, "utf8").match(/^status: (.*)$/m)[1];
anotar("builder", { estado });
if (estado !== "approved") {
  console.log("PAUSED: plan=changes/prueba/plan.md; segment=1; motivo=ambiguous; hecho=0/1; siguiente=arrancar con el plan aprobado; no_intentado=el plan llegó con status " + estado);
  process.exit(0);
}
// Como execute-plan: al terminar con verify pasado deja status done (kit-close espera done con DONE).
writeFileSync(planPath, readFileSync(planPath, "utf8").replace(/^status: .*$/m, "status: done"));
// FAKE_BUILDER_SIN_ARCHIVO=1: nunca crea creado.txt; FAKE_BUILDER_SIN_ARCHIVO_HASTA=n: no lo crea en las n primeras corridas.
const corridas = readFileSync(process.env.KR_LOG, "utf8").split("\\n").filter(l => l.includes('"rol":"builder"')).length;
const sinArchivo = process.env.FAKE_BUILDER_SIN_ARCHIVO === "1" || corridas <= Number(process.env.FAKE_BUILDER_SIN_ARCHIVO_HASTA || 0);
if (!sinArchivo) writeFileSync(join(process.cwd(), "creado.txt"), "hecho\\n");
if (process.env.FAKE_BUILDER_FUERA === "1") writeFileSync(join(process.cwd(), "extra.txt"), "fuera de Scope\\n");
if (process.env.FAKE_BUILDER_JSON === "1") {
  console.log("\\n" + JSON.stringify({ ticket: "changes/prueba/plan.md", status: "blocked", reason: "OUT_OF_SCOPE", note: "excedió Scope" }));
  process.exit(0);
}
if (readFileSync(planPath, "utf8").includes("continuity: continuous")) {
  let plan = readFileSync(planPath, "utf8").replace("- [ ] crear primero.txt", "- [x] crear primero.txt")
    .replace("- [ ] crear segundo.txt", "- [x] crear segundo.txt")
    .replace("segment: 1", "segment: 2");
  writeFileSync(planPath, plan);
  writeFileSync(join(process.cwd(), "segundo.txt"), "hecho\\n");
  console.log("DONE: plan=changes/prueba/plan.md; segment=2; verify=pasa");
  process.exit(0);
}
console.log("DONE: plan=changes/prueba/plan.md; segment=1; verify=pasa");
`,
  // Builder con progreso falso (casos D1–D5): escribe eventos en changes/prueba/progress.jsonl según FAKE_PEGADO_ESCENARIO
  // (progreso: avance continuo; sondeos: sleep 1 repetidos sin avance; verify: ./verify en curso sin escribir) durante
  // FAKE_PEGADO_SEGUNDOS, y luego deja DONE como builder.mjs. Si lo corta kit run, muere antes de llegar al final.
  "builder-pegado.mjs": `${CABECERA}${REGISTRO}
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const planPath = join(process.cwd(), "changes/prueba/plan.md");
const progresoPath = join(process.cwd(), "changes/prueba/progress.jsonl");
const estado = readFileSync(planPath, "utf8").match(/^status: (.*)$/m)[1];
anotar("builder", { estado });
const emitir = (tipo, campos) => appendFileSync(progresoPath, JSON.stringify({ t: new Date().toISOString(), seg: null, tipo, o: "automatico", ...campos }) + "\\n");
const dormir = (ms) => new Promise(resolver => setTimeout(resolver, ms));
const escenario = process.env.FAKE_PEGADO_ESCENARIO || "progreso";
const hasta = Date.now() + Number(process.env.FAKE_PEGADO_SEGUNDOS || 4) * 1000;
if (escenario === "progreso") {
  emitir("paso_iniciado", {});
  for (let n = 1; Date.now() < hasta; n++) {
    emitir("archivo_editado", { archivo: "trabajo" + n + ".txt" });
    await dormir(100);
  }
} else if (escenario === "sondeos") {
  for (let n = 1; Date.now() < hasta; n++) {
    emitir("comando_iniciado", { id: String(n), cmd: "sleep 1" });
    await dormir(100);
    emitir("comando_terminado", { id: String(n), exit: 0 });
    await dormir(50);
  }
} else if (escenario === "verify") {
  emitir("comando_iniciado", { id: "v", cmd: "./verify" });
  await dormir(Math.max(0, hasta - Date.now()));
  emitir("comando_terminado", { id: "v", exit: 0 });
}
writeFileSync(planPath, readFileSync(planPath, "utf8").replace(/^status: .*$/m, "status: done"));
writeFileSync(join(process.cwd(), "creado.txt"), "hecho\\n");
console.log("DONE: plan=changes/prueba/plan.md; segment=1; verify=pasa");
`,
  // Builder que muere por el sandbox (R06c): sale 1 con EPERM en stderr y sin línea de retorno.
  "builder-sandbox.mjs": `${CABECERA}${REGISTRO}
anotar("builder");
process.stderr.write("EPERM: operation not permitted, mkdir '/proc/prueba'\\n");
process.exit(1);
`,
  // Verificación: falla si FAKE_VERIFY_FALLA=1; con FAKE_VERIFY_SANDBOX=1 la rechaza el sandbox (R06c).
  "verify.mjs": `${CABECERA}${REGISTRO}
anotar("verify");
const n = readFileSync(process.env.KR_LOG, "utf8").split("\\n").filter(l => l.includes('"rol":"verify"')).length;
if (process.env.FAKE_VERIFY_SANDBOX === "1") { console.error("EACCES: permission denied, open '.bash_profile'"); process.exit(1); }
if (process.env.FAKE_VERIFY_FALLA === "1" || n <= Number(process.env.FAKE_VERIFY_FALLA_HASTA || 0)) { console.log("verify: fallo simulado"); process.exit(1); }
console.log("verify: ok");
`,
  // codex falso (en el PATH, sin KIT_RUN_BUILDER/REVIEWER): registra argumentos y el esquema del --output-schema.
  // Builder: crea creado.txt y devuelve DONE; con FAKE_CODEX_CUELGA=1 no termina (prueba el tope).
  // Revisor (con --output-schema): APPROVED.
  "codex": `${CABECERA}${REGISTRO}
import { readFileSync as leer, writeFileSync } from "node:fs";
import { join } from "node:path";
const rev = args.includes("--output-schema");
const esquema = rev ? JSON.parse(leer(args[args.indexOf("--output-schema") + 1], "utf8")) : null;
anotar(rev ? "reviewer" : "builder", { esquema: esquema ? Object.keys(esquema.properties) : null });
if (rev) {
  console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));
} else if (process.env.FAKE_CODEX_CUELGA === "1") {
  setTimeout(() => {}, 60000);
} else {
  // Como execute-plan: deja el plan en done antes de devolver DONE (la puerta lo exige con DONE).
  const planPath = join(process.cwd(), "changes/prueba/plan.md");
  writeFileSync(planPath, leer(planPath, "utf8").replace(/^status: .*$/m, "status: done"));
  writeFileSync(join(process.cwd(), "creado.txt"), "hecho\\n");
  console.log("DONE: plan=changes/prueba/plan.md; segment=1; verify=pasa");
}
`,
  // Revisor: en read-only no escribe (el sandbox rechaza la escritura); con FAKE_REVIEWER_ESCRIBE_SIEMPRE=1 escribe
  // igual (sandbox roto). Devuelve RETURNED las primeras FAKE_DEVUELVE_HASTA veces, luego FAKE_VEREDICTO o APPROVED.
  "revisor.mjs": `${CABECERA}${REGISTRO}
import { writeFileSync, readFileSync as leer } from "node:fs";
import { join } from "node:path";
const lectura = args.includes("read-only");
const previas = leer(process.env.KR_LOG, "utf8").split("\\n").filter(l => l.includes('"rol":"reviewer"')).length;
const escribe = !lectura || process.env.FAKE_REVIEWER_ESCRIBE_SIEMPRE === "1";
if (escribe) writeFileSync(join(process.cwd(), "revisor.txt"), "escrito por el revisor\\n");
anotar("reviewer", { escribio: escribe });
const n = previas + 1;
if (process.env.FAKE_VEREDICTO) { console.log(process.env.FAKE_VEREDICTO); process.exit(0); }
if (n <= Number(process.env.FAKE_DEVUELVE_HASTA || 0)) {
  console.log(JSON.stringify({ veredicto: "RETURNED", defectos: [{ archivo: "creado.txt", linea: 1, criterio: "A1", descripcion: "falta el contenido esperado" }], menores: [] }));
} else {
  console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));
}
`,
};

const dir = mkdtempSync(join(tmpdir(), "kit-run-prueba-"));
const bin = join(dir, "bin");
mkdirSync(bin);
for (const [nombre, cuerpo] of Object.entries(FALSOS)) {
  const ruta = join(bin, nombre);
  writeFileSync(ruta, cuerpo);
  chmodSync(ruta, 0o755);
}
const exe = (n) => join(bin, n);

function git(raiz, ...a) {
  const r = spawnSyncSeguro("git", ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", ...a], { cwd: raiz, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout;
}

// Repo temporal con el plan commiteado. Corre kit-run con los falsos y devuelve la salida y el registro.
// codex: true no fija KIT_RUN_BUILDER ni KIT_RUN_REVIEWER; el script llama a `codex` del PATH (el falso).
// git: false deja el directorio sin repo (sin huellas). antes(raiz) corre tras el commit, antes de kit run.
function correr(nombre, { plan = PLAN, env = {}, codex = false, git: conGit = true, antes = null, kit = KIT, builder = "builder.mjs", opciones = raiz => ["--root", raiz] } = {}) {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), plan);
  if (conGit) {
    git(raiz, "init", "-q", "-b", "main");
    git(raiz, "add", "-A");
    git(raiz, "commit", "-q", "-m", "base");
  }
  if (antes) antes(raiz);
  const log = join(dir, `${nombre}.log`);
  writeFileSync(log, "");
  const entorno = {
    ...process.env,
    KIT_RUN_VERIFY: exe("verify.mjs"),
    KR_LOG: log,
    FAKE_VERIFY_FALLA: "0",
    FAKE_VERIFY_FALLA_HASTA: "0",
    FAKE_REVIEWER_ESCRIBE_SIEMPRE: "0",
    FAKE_DEVUELVE_HASTA: "0",
    FAKE_VEREDICTO: "",
    FAKE_CODEX_CUELGA: "0",
    FAKE_BUILDER_SIN_ARCHIVO: "0",
    FAKE_BUILDER_SIN_ARCHIVO_HASTA: "0",
    FAKE_BUILDER_FUERA: "0",
    ...env,
  };
  delete entorno.KIT_RUN_TOPE_MS;
  // Pegado y progreso: nada del entorno de quien corre la prueba; solo lo que pase el caso en env.
  for (const clave of Object.keys(entorno)) {
    if ((/^KIT_RUN_PEGADO/.test(clave) || clave === "KIT_PROGRESO") && !(clave in env)) delete entorno[clave];
  }
  if (!env.FLUCASTR_MODELOS) delete entorno.FLUCASTR_MODELOS;
  if (codex) {
    delete entorno.KIT_RUN_BUILDER;
    delete entorno.KIT_RUN_REVIEWER;
    entorno.PATH = `${bin}${delimiter}${process.env.PATH}`;
  } else {
    entorno.KIT_RUN_BUILDER = exe(builder);
    entorno.KIT_RUN_REVIEWER = exe("revisor.mjs");
  }
  if (env.KIT_RUN_TOPE_MS) entorno.KIT_RUN_TOPE_MS = env.KIT_RUN_TOPE_MS;
  const r = spawnSyncSeguro(process.execPath, [kit, PLAN_REL, ...opciones(raiz)], { encoding: "utf8", env: entorno });
  const registro = readFileSync(log, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
  const cuenta = (rol) => registro.filter(x => x.rol === rol).length;
  const estado = readFileSync(join(raiz, PLAN_REL), "utf8").match(/^status: (.*)$/m)[1];
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, registro, cuenta, estado, raiz, plan: readFileSync(join(raiz, PLAN_REL), "utf8") };
}

const casos = [];
function caso(nombre, fn) { casos.push({ nombre, fn }); }

function resultadoComparable(r) {
  const normalizar = valor => JSON.parse(JSON.stringify(valor).replaceAll(r.raiz, "<raiz>")
    .replace(/[^"\\ ]*\/kit-run-[^"\\ ]+\.json/g, "<esquema>"));
  return normalizar({ status: r.status, stdout: r.stdout, stderr: r.stderr, estado: r.estado, registro: r.registro });
}

caso("las opciones en inglés conservan el recorrido y las mezclas con mayúsculas no cambian nada", () => {
  const referencia = correr("opciones inglesas", { opciones: raiz => ["--tool", "codex", "--root", raiz] });
  assert.equal(referencia.status, 0, referencia.stderr);
  assert.equal(referencia.cuenta("builder"), 1);
  assert.equal(referencia.cuenta("reviewer"), 1);
  const repetida = correr("opciones inglesas repetidas", { opciones: raiz => ["--tool", "codex", "--root", raiz] });
  assert.deepEqual(resultadoComparable(repetida), resultadoComparable(referencia));
});

caso("las opciones en español que no existen se rechazan con código 2", () => {
  // --herramienta es la opción en español válida (R06b, alias --tool); lo que no existe sigue fuera.
  for (const opcion of ["--raiz", "--herramientas"]) {
    const r = spawnSyncSeguro(process.execPath, [KIT, PLAN_REL, opcion, "codex"], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 2, `${opcion} ya no debe aceptarse`);
    assert.match(r.stderr, /opción desconocida/);
  }
});

caso("las opciones en inglés conservan los errores con argumentos ausentes", () => {
  for (const opcion of ["--tool", "--root"]) {
    const r = spawnSyncSeguro(process.execPath, [KIT, PLAN_REL, opcion], { cwd: dir, encoding: "utf8" });
    assert.notEqual(r.status, 0);
  }
});

function comprobarPromptRevisor(prompt) {
  assert.ok(prompt.includes("Read only; do not write anything."));
  assert.ok(prompt.includes("Return ONLY JSON that conforms to this schema, with no surrounding text:"));
  assert.ok(prompt.includes("APPROVED") && prompt.includes("RETURNED") && prompt.includes("PAUSED"));
  comprobarUmbralR01(prompt);
}

// R01: RETURNED solo por cuatro causas graves (defectos); el resto va en menores con APPROVED. Cada hallazgo lleva archivo, línea, A# y comando.
function comprobarUmbralR01(prompt) {
  assert.ok(prompt.includes("Use veredicto APPROVED if the Aceptación requirements are met, with or without menores; RETURNED only for the four causes below; PAUSED if something missing cannot be decided."));
  assert.ok(prompt.includes("RETURNED is allowed only for these causes, each one a defecto: 1) a broken A# (a simulated flow where the criterion requires the real one, a missing error or negative case, or evidence whose commands or facts do not hold); 2) a Blockers item: commit, secrets, altered acceptance tests, or verify failing; 3) security; 4) Scope."));
  assert.ok(prompt.includes("Review every A# of the Aceptación in full and list every defecto in one response, without stopping at the first."));
  assert.ok(prompt.includes("Every other finding is a menor, and menores never justify RETURNED: use veredicto APPROVED with them."));
  assert.ok(prompt.includes("Each defecto and each menor is one item: archivo (file path), linea (integer line; 0 when no line applies), criterio (its A#), descripcion (what fails, then the command that shows it, or the plan's command for that A#)."));
}

caso("prompts productivo y de evaluación coinciden y detectan instrucciones ausentes", () => {
  const fuente = readFileSync(new URL("../luna-reviewer/measure.mjs", import.meta.url), "utf8");
  const esquema = fuente.match(/const ESQUEMA_VEREDICTO = (\{[\s\S]*?\n\});/);
  const funcion = fuente.match(/function promptRevisor\(planRel, diff\) \{([\s\S]*?)\n\}/);
  assert.ok(esquema && funcion, "la evaluación debe conservar su esquema y prompt comparables");
  const esquemaEvaluacion = Function(`return (${esquema[1]})`)();
  assert.deepEqual(esquemaEvaluacion, ESQUEMA_VEREDICTO);
  const evaluacion = Function("planRel", "diff", "ESQUEMA_VEREDICTO", funcion[1]);
  const diff = "diff --git a/ejemplo b/ejemplo\n+contenido real";
  const productivo = promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO);
  assert.equal(evaluacion(PLAN_REL, diff, esquemaEvaluacion), productivo);
  comprobarPromptRevisor(productivo);
  assert.throws(() => comprobarPromptRevisor(productivo.replace("Read only; do not write anything.", "")));
  assert.throws(() => comprobarUmbralR01(productivo.replace("a simulated flow where the criterion requires the real one", "")), "sin el caso de simulación el prompt no pasa");
  assert.throws(() => comprobarUmbralR01(productivo.replace("without stopping at the first.", "")), "sin el aviso de todos los defectos el prompt no pasa");
  assert.throws(() => comprobarUmbralR01(productivo.replace("with or without menores", "")), "sin menores el prompt no pasa");
});

// A1: ciclo completo con simulados.
caso("A1 ciclo completo: done, builder una vez, revisor en solo lectura", () => {
  const r = correr("a1");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^DONE: plan=changes\/prueba\/plan\.md; segment=1; verify=pasa/);
  assert.equal(r.estado, "done");
  assert.ok(existsSync(join(r.raiz, "creado.txt")), "el builder debió crear creado.txt");
  assert.equal(r.cuenta("builder"), 1);
  assert.equal(r.cuenta("verify"), 1);
  assert.equal(r.cuenta("reviewer"), 1);
  const rev = r.registro.find(x => x.rol === "reviewer");
  assert.ok(rev.args.includes("read-only") && rev.args.includes("--output-schema"), `argumentos del revisor: ${rev.args}`);
  // A1: el prompt exacto antepone el contrato (core/agents/builder.md sin su cabecera) a la línea de ejecución.
  const contrato = readFileSync(new URL("../../core/agents/builder.md", import.meta.url), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
  // El prompt lleva, entre el contrato y la línea de ejecución, el procedimiento de execute-plan incrustado y la raíz del kit.
  const entradaBuilder = r.registro.find(x => x.rol === "builder").entrada;
  const cuerpoSkill = readFileSync(new URL("../../core/skills/execute-plan/SKILL.md", import.meta.url), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
  assert.ok(entradaBuilder.startsWith(`Builder contract:\n${contrato}\n\n---\n`), "el contrato va primero");
  assert.ok(entradaBuilder.endsWith(`\n\n---\nExecute plan ${PLAN_REL} (segment: 1) using the execute-plan skill. Respond with the return line.`), "la línea de ejecución va al final");
  assert.ok(entradaBuilder.includes(cuerpoSkill.split("\n")[0]), "el procedimiento de execute-plan va incrustado");
  assert.ok(entradaBuilder.includes("Kit root:"), "el prompt indica la raíz del kit");
  comprobarPromptRevisor(rev.entrada);
  assert.ok(rev.entrada.includes(JSON.stringify(ESQUEMA_VEREDICTO)) && rev.entrada.includes(`Review plan ${PLAN_REL}`));
  assert.ok(rev.entrada.includes("--- diff ---\n"));
  assert.match(r.stderr, /kit-run: verificación/);
  assert.match(r.plan, /- kit run: revisión APPROVED/);
});

// A2: tope de corridas (R08, D-01). Verify siempre falla: 2 corridas del builder, partial, sin consejo ni tercera.
caso("A2 verify que siempre falla: 2 corridas del builder, la segunda falla pausa con las opciones del paso 3 y partial", () => {
  const r = correr("a2", { plan: PLAN_PEDIR, env: { FAKE_VERIFY_FALLA: "1" } });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^PAUSED: plan=changes\/prueba\/plan\.md; segment=1; motivo=verify;/);
  assert.equal(r.cuenta("builder"), 2, "1 + 1 relanzamiento (paso 1); la segunda falla pausa sin tercera corrida");
  assert.equal(r.cuenta("verify"), 2);
  assert.match(r.plan, /paso 3 \(la persona aprueba --paso 3 o elige una\)/);
  assert.doesNotMatch(r.plan + r.stdout, /Consejo/);
  assert.equal(r.cuenta("reviewer"), 0, "sin verify verde no hay revisión");
  assert.equal(r.estado, "partial");
  const prompts = r.registro.filter(x => x.rol === "builder").map(x => x.entrada);
  assert.ok(!prompts[0].includes("Verification failed"));
  for (const prompt of prompts.slice(1)) assert.ok(prompt.includes("Verification failed (exit 1). Output:\nverify: fallo simulado"));
  // A1 también al relanzar: cada prompt lleva el contrato delante.
  for (const prompt of prompts) assert.ok(prompt.startsWith("Builder contract:\n# Builder\n"), "el relanzamiento también lleva el contrato");
});

// Continuidad: el builder cierra todos los tramos y kit run revisa solo al final.
caso("A7 continuidad completa: dos tramos antes de una verificación y revisión final", () => {
  const r = correr("a7", { plan: PLAN_CONTINUA });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.estado, "done");
  assert.match(r.plan, /segment: 2/);
  assert.match(r.plan, /- \[x\] crear primero\.txt/);
  assert.match(r.plan, /- \[x\] crear segundo\.txt/);
  assert.equal(r.cuenta("builder"), 1);
  assert.equal(r.cuenta("verify"), 1);
  assert.equal(r.cuenta("reviewer"), 1);
});

caso("A8 continuidad: segunda falla idéntica detiene relanzamientos y deja nota", () => {
  const r = correr("a8", { plan: PLAN_CONTINUA, env: { FAKE_VERIFY_FALLA: "1" } });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /motivo=verify/);
  assert.match(r.plan, /PAUSED \(verify\): la verificación repitió la misma causa/);
  assert.equal(r.cuenta("builder"), 2);
  assert.equal(r.cuenta("verify"), 2);
  assert.equal(r.cuenta("reviewer"), 0);
  assert.equal(r.estado, "partial");
});

caso("M1 mutación sensible: quitar la parada por causa repetida es rechazado", () => {
  const mutado = join(fileURLToPath(new URL("../../runtime/", import.meta.url)), ".kit-run-sin-parada.mjs");
  const original = readFileSync(KIT_RUNTIME, "utf8");
  const guardia = "if (continuidad && fallosVerificacion.has(causa)) {";
  assert.ok(original.includes(guardia), "la mutación debe encontrar la guarda de continuidad");
  writeFileSync(mutado, original.replace(guardia, "if (false && continuidad && fallosVerificacion.has(causa)) {"));
  try {
    const r = correr("m1", { plan: PLAN_CONTINUA, env: { FAKE_VERIFY_FALLA: "1" }, kit: mutado });
    // Con la guarda quitada, la segunda falla idéntica no se detiene por causa repetida: pasa al aviso de consejo.
    assert.equal(r.cuenta("builder"), 2);
    assert.equal(r.cuenta("verify"), 2);
    assert.doesNotMatch(r.plan, /PAUSED \(verify\): la verificación repitió la misma causa/);
    assert.throws(() => {
      assert.match(r.plan, /PAUSED \(verify\): la verificación repitió la misma causa/, "contrato A8: segunda causa idéntica debe detener");
    }, /segunda causa idéntica debe detener/);
  } finally {
    rmSync(mutado, { force: true });
  }
});

// A3: revisor de solo lectura.
caso("A3a revisor que intenta escribir con sandbox read-only: la escritura se rechaza y aprueba", () => {
  const r = correr("a3a", { env: { FAKE_REVIEWER_ESCRIBE_SIEMPRE: "0" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rev = r.registro.find(x => x.rol === "reviewer");
  assert.equal(rev.escribio, false, "con read-only el revisor no escribe");
  assert.equal(existsSync(join(r.raiz, "revisor.txt")), false);
  assert.equal(r.estado, "done");
});
caso("A3b revisor que escribe aunque el sandbox sea read-only: el árbol cambió, partial", () => {
  const r = correr("a3b", { env: { FAKE_REVIEWER_ESCRIBE_SIEMPRE: "1" } });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /motivo=access/);
  assert.match(r.stdout, /modificó el árbol/);
  assert.equal(r.estado, "partial");
});
caso("A3c RETURNED una vez: vuelve al builder con los defectos y aprueba", () => {
  const r = correr("a3c", { env: { FAKE_DEVUELVE_HASTA: "1" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.cuenta("builder"), 2);
  assert.equal(r.cuenta("reviewer"), 2);
  const correccion = r.registro.filter(x => x.rol === "builder")[1].entrada;
  assert.ok(correccion.includes("The review returned these defects:\n" + JSON.stringify([{ archivo: "creado.txt", linea: 1, criterio: "A1", descripcion: "falta el contenido esperado" }], null, 2)));
  assert.equal(r.estado, "done");
});
caso("A3d RETURNED siempre: la segunda devolución agota la escalera, partial sin más corridas", () => {
  const r = correr("a3d", { env: { FAKE_DEVUELVE_HASTA: "99" } });
  assert.equal(r.status, 1);
  assert.equal(r.cuenta("builder"), 2);
  assert.equal(r.cuenta("reviewer"), 2);
  assert.equal(r.estado, "partial");
});

// A8: varios defectos del revisor llegan completos al builder; cada uno lleva archivo, línea, A# y comando en descripcion.
caso("A8 varios defectos: la corrección del builder lleva todos, con archivo, línea, A# y comando", () => {
  const defectos = [
    { archivo: "changes/prueba/tramo-1.md", linea: 0, criterio: "A1", descripcion: "sin evidencia; comando: `node --test tests/a.test.mjs`" },
    { archivo: "tests/a.test.mjs", linea: 12, criterio: "A2", descripcion: "el caso de error no se prueba; comando: `node --test tests/a.test.mjs`" },
    { archivo: "tools/run/prompts.mjs", linea: 40, criterio: "A3 (D-18)", descripcion: "prueba simulada en lugar del flujo real; comando: `node tests/kit-run/run.mjs`" },
  ];
  const r = correr("a8-varios", { env: { FAKE_VEREDICTO: JSON.stringify({ veredicto: "RETURNED", defectos, menores: [] }) } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.cuenta("builder"), 2);
  assert.equal(r.cuenta("reviewer"), 2);
  const correccion = r.registro.filter(x => x.rol === "builder")[1].entrada;
  assert.ok(correccion.includes("The review returned these defects:\n" + JSON.stringify(defectos, null, 2)), "los tres defectos llegan completos");
  assert.equal(r.estado, "partial");
});

// A5: sensibilidad. Veredicto inválido nunca aprueba.
caso("A5a revisor que devuelve texto no JSON: partial sin aprobar", () => {
  const r = correr("a5a", { env: { FAKE_VEREDICTO: "no es json" } });
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stdout, /DONE/);
  assert.match(r.stdout, /PAUSED/);
  assert.equal(r.estado, "partial");
});
caso("A5b APPROVED con defectos: viola el esquema, partial", () => {
  const malo = JSON.stringify({ veredicto: "APPROVED", defectos: [{ archivo: "a", linea: 1, criterio: "c", descripcion: "d" }], menores: [] });
  const r = correr("a5b", { env: { FAKE_VEREDICTO: malo } });
  assert.equal(r.status, 1);
  assert.equal(r.estado, "partial");
});
caso("A5c veredicto con clave extra: viola el esquema, partial", () => {
  const malo = JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [], nota: "extra" });
  const r = correr("a5c", { env: { FAKE_VEREDICTO: malo } });
  assert.equal(r.status, 1);
  assert.equal(r.estado, "partial");
});
const MENOR = { archivo: "changes/prueba/notes.md", linea: 0, criterio: "A1", descripcion: "nombre poco claro; comando: `node --test tests/kit-run/run.mjs`" };
// R01 A1: APPROVED con menores aprueba sin relanzar al builder y anota los menores en Notes.
caso("R01 A1 APPROVED con menores: DONE sin relanzar y la nota lleva menores=", () => {
  const r = correr("r01-menores", { env: { FAKE_VEREDICTO: JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [MENOR] }) } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^DONE: plan=changes\/prueba\/plan\.md; segment=1; verify=pasa/);
  assert.equal(r.cuenta("builder"), 1, "los menores no relanzan al builder");
  assert.equal(r.estado, "done");
  assert.match(r.plan, /menores=\[\{"archivo":"changes\/prueba\/notes\.md"/);
});
// R01 A1: RETURNED con solo menores no es un veredicto válido: partial, sin relanzar.
caso("R01 A1 RETURNED sin defectos (solo menores): viola el esquema, partial", () => {
  const r = correr("r01-solo-menores", { env: { FAKE_VEREDICTO: JSON.stringify({ veredicto: "RETURNED", defectos: [], menores: [MENOR] }) } });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^PAUSED: plan=changes\/prueba\/plan\.md; segment=1; motivo=verify;/);
  assert.equal(r.cuenta("builder"), 1);
  assert.equal(r.estado, "partial");
});
// R01 A2: RETURNED por A# roto vuelve al builder con sus defectos; los menores no se le entregan.
caso("R01 A2 RETURNED por A# roto: el builder recibe los defectos y no los menores", () => {
  const defectos = [{ archivo: "tramo-1.md", linea: 3, criterio: "A2", descripcion: "el caso de error no se prueba; comando: `node --test tests/kit-run/run.mjs`" }];
  const r = correr("r01-a2", { env: { FAKE_VEREDICTO: JSON.stringify({ veredicto: "RETURNED", defectos, menores: [MENOR] }) } });
  assert.equal(r.status, 1);
  assert.equal(r.cuenta("builder"), 2);
  const correccion = r.registro.filter(x => x.rol === "builder")[1].entrada;
  assert.ok(correccion.includes("The review returned these defects:\n" + JSON.stringify(defectos, null, 2)), "el defecto llega al builder");
  assert.ok(!correccion.includes("nombre poco claro"), "el menor no llega al builder");
  assert.equal(r.estado, "partial");
});

// C1 (mapeo codex, A4 en el arnés): builder con workspace-write y revisor con read-only y esquema, ambos con -m.
caso("C1 mapeo codex: builder en workspace-write, revisor en read-only con esquema, modelo del agente", () => {
  const r = correr("c1", { codex: true });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const con = r.registro.find(x => x.rol === "builder");
  const rev = r.registro.find(x => x.rol === "reviewer");
  assert.ok(con.args.includes("exec") && con.args.includes("workspace-write"), `builder: ${con.args}`);
  assert.ok(!con.args.includes("--output-schema"), "el builder no lleva esquema");
  assert.ok(rev.args.includes("read-only") && rev.args.includes("--output-schema"), `revisor: ${rev.args}`);
  assert.deepEqual(rev.esquema, ["veredicto", "defectos", "menores"]);
  for (const x of [con, rev]) {
    const i = x.args.indexOf("-m");
    assert.ok(i >= 0 && /\S/.test(x.args[i + 1] ?? ""), `falta -m modelo: ${x.args}`);
    assert.ok(x.args.some(a => a.startsWith("model_reasoning_effort=")), `falta el effort: ${x.args}`);
  }
  assert.equal(r.estado, "done");
});

// C2 (tope de tiempo externo): un builder que no termina se corta; el tope es infraestructura y se repite una vez (R08: dos corridas en total); al segundo corte pausa access.
caso("C2 tope de tiempo: el builder que no termina se repite una vez y al segundo corte pausa access", () => {
  const r = correr("c2", { codex: true, env: { FAKE_CODEX_CUELGA: "1", KIT_RUN_TOPE_MS: "500" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^PAUSED: plan=changes\/prueba\/plan\.md; segment=1; motivo=access;/);
  assert.match(r.stdout, /superó el tope de 500 ms/);
  assert.equal(r.cuenta("builder"), 2, "el tope es infra: 1 + 1 relanzamiento");
  const runs = leerRuns(r.raiz);
  assert.equal(runs.length, 2);
  for (const [i, x] of runs.entries()) {
    assert.equal(x.intento, i + 1);
    assert.ok(Number.isFinite(x.minutos) && x.minutos >= 0);
    assert.equal(x.reason, null);
    assert.ok(x.modelo && x.esfuerzo, "un corte conserva el perfil usado por el builder");
  }
  assert.equal(r.estado, "partial");
});

// A8 (R08, D-05): tope_min es el tiempo de builder del ticket. Gastado en runs.jsonl, kit run no lanza otra corrida.
caso("A8 tope_min gastado en runs.jsonl: PAUSED motivo=tope sin corrida del builder", () => {
  const plan = PLAN.replace("status: approved", "status: approved\ntope_min: 1");
  const r = correr("a8-tope", { plan, antes: (raiz) => writeFileSync(join(raiz, "changes/prueba/runs.jsonl"), registroTarea({ relanzamientos: 0, paso: 0, builder_ms: 60000 })) });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /motivo=tope/);
  assert.equal(r.cuenta("builder"), 0, "el ticket no tiene tiempo para otra corrida");
  assert.equal(r.estado, "partial");
});

// A8 (R08, D-04): el revisor pide pausa por decisión (design): no se relanza al builder.
caso("A8 revisor PAUSED por diseño: una sola corrida del builder, sin relanzar, partial", () => {
  const defectos = [{ archivo: "creado.txt", linea: 1, criterio: "A1", descripcion: "hace falta una decisión de diseño; comando: `node -e 0`" }];
  const r = correr("a8-design", { env: { FAKE_VEREDICTO: JSON.stringify({ veredicto: "PAUSED", defectos, menores: [] }) } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /motivo=design/);
  assert.equal(r.cuenta("builder"), 1, "design no se relanza");
  assert.equal(r.estado, "partial");
});

// A6: el builder falso ve «approved» al arrancar en las 3 corridas (verify falla siempre).
caso("A6 el builder ve approved al arrancar en las 2 corridas", () => {
  const r = correr("a6", { env: { FAKE_VERIFY_FALLA: "1" } });
  assert.equal(r.cuenta("builder"), 2, r.stdout);
  const estados = r.registro.filter(x => x.rol === "builder").map(x => x.estado);
  assert.deepEqual(estados, ["approved", "approved"], r.stdout);
});

// Uso: un plan que no está aprobado no se toca.
caso("uso: plan en curso se rechaza sin cambiarlo", () => {
  const r = correr("uso", { plan: PLAN.replace("status: approved", "status: in progress") });
  assert.equal(r.status, 2);
  assert.equal(r.estado, "in progress");
  assert.equal(r.cuenta("builder"), 0);
});

// Revisor configurable (kit_run.reviewer de models.json): V2 a V5. Cada models.json temporal es una copia del del repo.
const MODELOS_BASE = JSON.parse(readFileSync(fileURLToPath(new URL("../../models.json", import.meta.url)), "utf8"));
function modelosTemporal(nombre, mutar) {
  const c = structuredClone(MODELOS_BASE);
  mutar(c);
  const ruta = join(dir, nombre);
  writeFileSync(ruta, JSON.stringify(c, null, 2));
  return ruta;
}
// Modelo (-m) y esfuerzo (model_reasoning_effort) de una invocación del codex falso.
function modeloYEsfuerzo(args) {
  const m = args[args.indexOf("-m") + 1];
  const e = args.find(a => a.startsWith("model_reasoning_effort=")).split("=")[1].replace(/"/g, "");
  return { m, e };
}

// V2: con kit_run.reviewer en nivel bajo, el revisor va con Luna low y el builder no cambia.
caso("V2 revisor con nivel bajo: Luna low; el builder no cambia", () => {
  const ruta = modelosTemporal("v2.json", c => { c.kit_run.reviewer.level = "low"; });
  const r = correr("v2", { codex: true, env: { FLUCASTR_MODELOS: ruta } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rev = modeloYEsfuerzo(r.registro.find(x => x.rol === "reviewer").args);
  assert.deepEqual(rev, { m: "gpt-6-luna", e: "low" });
  const base = correr("v2base", { codex: true });
  const conBase = modeloYEsfuerzo(base.registro.find(x => x.rol === "builder").args);
  const con = modeloYEsfuerzo(r.registro.find(x => x.rol === "builder").args);
  assert.deepEqual(con, conBase);
});

// V3: sin kit_run, el revisor usa el modelo y el esfuerzo del planner (lo mismo que sin la clave en el repo).
caso("V3 sin kit_run el revisor usa el modelo y esfuerzo del planner", () => {
  const ruta = modelosTemporal("v3.json", c => { delete c.kit_run; });
  const r = correr("v3", { codex: true, env: { FLUCASTR_MODELOS: ruta } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const base = correr("v3base", { codex: true });
  const rev = modeloYEsfuerzo(r.registro.find(x => x.rol === "reviewer").args);
  const revBase = modeloYEsfuerzo(base.registro.find(x => x.rol === "reviewer").args);
  // El modelo del revisor sin kit_run es el del planner, igual que con kit_run; el esfuerzo es el del planner (models.json).
  assert.equal(rev.m, revBase.m);
  assert.equal(rev.e, MODELOS_BASE.agents.planner.effort);
});

// V4: un nivel inválido sale con exit 2 antes de tocar el plan ni lanzar al builder.
caso("V4 nivel inválido en kit_run.reviewer: exit 2 y plan intacto", () => {
  const ruta = modelosTemporal("v4.json", c => { c.kit_run.reviewer.level = "inexistente"; });
  const r = correr("v4", { codex: true, env: { FLUCASTR_MODELOS: ruta } });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /inexistente/);
  assert.equal(r.cuenta("builder"), 0);
  assert.equal(r.plan, PLAN);
});

// V5: la nota del plan lleva revisor=<modelo>:<esfuerzo> del revisor que corrió.
caso("V5 la nota del plan lleva revisor=<modelo>:<esfuerzo>", () => {
  const r = correr("v5", { codex: true });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rev = modeloYEsfuerzo(r.registro.find(x => x.rol === "reviewer").args);
  assert.ok(r.plan.includes(`- kit run: revisión APPROVED`), r.plan);
  assert.ok(r.plan.includes(`revisor=${rev.m}:${rev.e}`), r.plan);
});

// Registro de intentos (changes/prueba/runs.jsonl): una línea por intento; solo el intento final tiene terminacion.
const CAMPOS_REGISTRO = ["ruta", "plan", "tramo", "fecha", "herramienta", "comando", "builder_modelo", "builder_log", "builder_cola", "builder_ms", "verify_ms", "puerta", "puerta_ms", "puerta_a", "revisor_ms", "resultado", "motivo_relanzamiento", "relanzamientos", "huella_inicio", "huella_fin", "clase", "causa", "comando_pendiente", "paso", "resuelto_por", "senal", "terminacion", "minutos", "modelo", "esfuerzo", "reason", "nota", "archivos", "intento"];
function leerRuns(raiz) {
  const ruta = join(raiz, "changes/prueba/runs.jsonl");
  return existsSync(ruta) ? readFileSync(ruta, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)) : null;
}

// R1: una corrida aprobada deja 1 línea con los campos del intento y su fecha de término.
caso("R1 registro: una corrida aprobada deja 1 línea con término y duraciones enteras ≥ 0", () => {
  const r = correr("r1");
  assert.equal(r.status, 0, r.stderr);
  const runs = leerRuns(r.raiz);
  assert.equal(runs.length, 1, `líneas: ${runs?.length}`);
  const x = runs[0];
  assert.deepEqual(Object.keys(x).sort(), [...CAMPOS_REGISTRO].sort());
  assert.equal(x.ruta, "completa");
  assert.equal(x.plan, PLAN_REL);
  assert.equal(x.tramo, 1);
  assert.match(x.fecha, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(x.herramienta, "codex");
  assert.match(x.builder_modelo, /^[^:\s]+:[^:\s]+$/);
  assert.equal(x.modelo, x.builder_modelo.split(":")[0]);
  assert.equal(x.esfuerzo, x.builder_modelo.split(":")[1]);
  assert.ok(Number.isFinite(x.minutos) && x.minutos >= 0);
  assert.equal(x.reason, null);
  assert.equal(x.intento, x.relanzamientos + 1);
  for (const k of ["builder_ms", "verify_ms", "revisor_ms", "puerta_ms"]) assert.ok(Number.isInteger(x[k]) && x[k] >= 0, `${k}=${x[k]}`);
  assert.equal(x.puerta, "pasa");
  assert.equal(x.resultado, "DONE");
  assert.equal(x.motivo_relanzamiento, null);
  assert.equal(x.relanzamientos, 0);
  assert.equal(x.clase, null);
  assert.equal(x.paso, 0);
  assert.equal(x.resuelto_por, 0);
  assert.deepEqual(x.terminacion, { fecha: x.terminacion.fecha, resultado: "DONE", hecho: "1/1" });
  assert.match(x.terminacion.fecha, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(typeof x.huella_inicio, "string");
  assert.equal(typeof x.huella_fin, "string");
});

caso("R1 JSON del builder registra reason, y reason del revisor no lo reemplaza", () => {
  const r = correr("r1-json", { env: { FAKE_BUILDER_JSON: "1" } });
  assert.equal(r.status, 1, r.stderr);
  const x = leerRuns(r.raiz)[0];
  assert.equal(x.reason, "OUT_OF_SCOPE");
  assert.ok(Number.isFinite(x.minutos) && x.minutos >= 0);
  assert.equal(x.intento, 1);
});

// R2: verify rojo y luego verde: 2 líneas (devuelto/verify, DONE con relanzamientos 1).
caso("R2 verify rojo y luego verde: 2 líneas devuelto/verify y DONE con relanzamientos 1", () => {
  const r = correr("r2", { env: { FAKE_VERIFY_FALLA_HASTA: "1" } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^DONE:/);
  const runs = leerRuns(r.raiz);
  assert.equal(runs.length, 2, `líneas: ${runs?.length}`);
  assert.equal(runs[0].resultado, "devuelto");
  assert.equal(runs[0].terminacion, undefined, "un intento relanzado no se marca como final");
  assert.equal(runs[0].motivo_relanzamiento, "verify");
  assert.equal(runs[0].relanzamientos, 0);
  assert.equal(runs[1].resultado, "DONE");
  assert.equal(runs[1].terminacion.resultado, "DONE");
  assert.equal(runs[1].motivo_relanzamiento, null);
  assert.equal(runs[1].relanzamientos, 1);
});

// R3: el revisor devuelve una vez: la línea devuelta lleva motivo_relanzamiento revisor.
caso("R3 revisor RETURNED: la línea devuelta lleva motivo_relanzamiento revisor", () => {
  const r = correr("r3", { env: { FAKE_DEVUELVE_HASTA: "1" } });
  assert.equal(r.status, 0, r.stderr);
  const runs = leerRuns(r.raiz);
  assert.equal(runs.length, 2, `líneas: ${runs?.length}`);
  assert.equal(runs[0].resultado, "devuelto");
  assert.equal(runs[0].motivo_relanzamiento, "revisor");
  assert.equal(runs[1].resultado, "DONE");
  assert.equal(runs[1].relanzamientos, 1);
});

// R4: registro no escribible (directorio con ese nombre): mismo código y misma salida DONE, con aviso por stderr.
caso("R4 registro no escribible: mismo código y salida, con aviso por stderr", () => {
  const ref = correr("r4-ref");
  assert.equal(ref.status, 0, ref.stderr);
  const r = correr("r4", { antes: raiz => mkdirSync(join(raiz, "changes/prueba/runs.jsonl")) });
  assert.equal(r.status, ref.status, r.stderr);
  assert.equal(r.stdout, ref.stdout);
  assert.equal(r.estado, ref.estado);
  assert.match(r.stderr, /kit-run: no se pudo escribir el registro/);
});

// R5: huellas null sin git; cadenas distintas con git cuando el builder cambió archivos.
caso("R5 huellas: null sin git; cadenas distintas cuando el builder cambió archivos", () => {
  const sinGit = correr("r5-sin-git", { git: false });
  assert.equal(sinGit.status, 0, sinGit.stderr);
  const x = leerRuns(sinGit.raiz)[0];
  assert.equal(x.huella_inicio, null);
  assert.equal(x.huella_fin, null);
  const conGit = correr("r5-con-git");
  assert.equal(conGit.status, 0, conGit.stderr);
  const y = leerRuns(conGit.raiz)[0];
  assert.equal(typeof y.huella_inicio, "string");
  assert.equal(typeof y.huella_fin, "string");
  assert.notEqual(y.huella_inicio, y.huella_fin);
});

// Puerta mecánica (tools/run/puerta.mjs) con herramientas falsas inyectadas por dirHerramientas.
function herramientasFalsas(respuestas) {
  const d = mkdtempSync(join(tmpdir(), "kit-run-puerta-"));
  for (const [nombre, r] of Object.entries(respuestas)) {
    writeFileSync(join(d, nombre), `process.stdout.write(${JSON.stringify(r.stdout ?? "")});\nprocess.stderr.write(${JSON.stringify(r.stderr ?? "")});\nprocess.exit(${r.code ?? 0});\n`);
  }
  return d;
}
function conHerramientas(respuestas, fn) {
  const d = herramientasFalsas(respuestas);
  try {
    return fn(d);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
function puertaCon(respuestas) {
  return conHerramientas(respuestas, dirHerramientas => ejecutarPuerta({ planPath: PLAN_REL, raiz: tmpdir(), dirHerramientas }));
}
const OK = { code: 0, stdout: "", stderr: "" };
const SCOPE_OK = { code: 0, stdout: JSON.stringify({ filas: [{ nivel: "ok", elemento: "src/a.js", mensaje: "dentro de Scope" }] }), stderr: "" };
const CLOSE_OK = { code: 0, stdout: JSON.stringify({ filas: [] }), stderr: "" };

caso("puerta-faltante: sin una herramienta es no verificable y no bloquea", () => {
  conHerramientas({ "kit-check.mjs": OK }, dirHerramientas => {
    const p = ejecutarPuerta({ planPath: PLAN_REL, raiz: tmpdir(), dirHerramientas });
    assert.equal(p.estado, "no_verificable");
    assert.equal(p.bloquea, false);
    assert.deepEqual(p.noAutomatizables, ["faltan: kit-scope.mjs, kit-close.mjs"]);
  });
  assert.deepEqual(herramientasFaltantes(), []);
});

caso("puerta real: el modo ticket pasa el tramo sin tocar el plan y el predeterminado lo rechaza", () => {
  const raiz = join(dir, "puerta-real");
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  const plan = [
    "---", "status: approved", "format: 2", "cobertura: 1", "base: main", "repos: [.]", "segment: 1", "type: code", "---",
    "# Prueba", "",
    "## Request", "1. Cerrar el primer tramo.", "",
    "## Coverage", "| item | scope | status | where |", "|---|---|---|---|",
    "| 1 | A1 | in segment | segment 1 |", "| 1 | A2 | pending | segments 2, 3 y 4 |", "",
    "## Scope", "- `a.txt`", "",
    "## Steps", "### Segment 1 — Story: actual", "Acceptance:", "- A1: responde; check with `node --version`; expect exit 0.",
    "TODO:", "- [ ] trabajo. Check: `node --version`", "",
    "## Evidence", "A1:", "$ node --version", "exit 0", "",
  ].join("\n");
  writeFileSync(join(raiz, PLAN_REL), plan);
  writeFileSync(join(raiz, "changes/prueba/state.json"), JSON.stringify({ version: 1, tramos: {}, next: 1 }));
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");

  const ticket = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1, modoTicket: true });
  assert.equal(ticket.codigos["kit-close.mjs"], 0, ticket.lista.join("\n"));
  assert.equal(ticket.bloquea, false, ticket.lista.join("\n"));
  assert.equal(readFileSync(join(raiz, PLAN_REL), "utf8"), plan);

  const normal = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1 });
  assert.equal(normal.codigos["kit-close.mjs"], 1);
  assert.equal(normal.bloquea, true);
});

caso("puerta ticket real en el primer intento: sin state.json ni casillas marcadas, basta la evidencia del ticket", () => {
  const raiz = join(dir, "puerta-ticket-primer-intento");
  mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  const plan = [
    "---", "status: approved", "format: 2", "cobertura: 1", "base: main", "repos: [.]", "segment: 1", "type: code", "---",
    "# Prueba", "",
    "## Request", "1. Cerrar el primer tramo sin marcar casillas.", "",
    "## Scope", "- `a.txt`", "",
    "## Steps", "### Segment 1 — Story: actual", "Acceptance:", "- A1: responde; check with `node --version`; expect exit 0.",
    "TODO:", "- [ ] trabajo. Check: `node --version`", "",
  ].join("\n");
  const evidencia = (linea) => writeFileSync(join(raiz, "changes/prueba/tickets/evidencia-1.md"), `${linea}\n$ node --version\nexit 0\n`);
  writeFileSync(join(raiz, PLAN_REL), plan);
  evidencia("A1:");
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");

  const ok = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1, modoTicket: true });
  assert.equal(ok.codigos["kit-close.mjs"], 0, ok.lista.join("\n"));
  assert.equal(ok.bloquea, false, ok.lista.join("\n"));
  assert.equal(readFileSync(join(raiz, PLAN_REL), "utf8"), plan, "la puerta no escribe en el plan");
  assert.equal(existsSync(join(raiz, "changes/prueba/state.json")), false, "la puerta no crea state.json");

  evidencia("A2:");
  const sinA1 = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1, modoTicket: true });
  assert.equal(sinA1.codigos["kit-close.mjs"], 1);
  assert.equal(sinA1.bloquea, true);
  assert.ok(sinA1.lista.some(l => /A1 sin corrida/.test(l)), sinA1.lista.join("\n"));
});

caso("puerta ticket real: la evidencia del ticket no hereda el bloque abierto del plan", () => {
  const raiz = join(dir, "puerta-ticket-sin-herencia");
  mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  const plan = [
    "---", "status: approved", "format: 2", "cobertura: 1", "base: main", "repos: [.]", "segment: 1", "type: code", "---",
    "# Prueba", "",
    "## Steps", "### Segment 1 — Story: actual", "Acceptance:", "- A1: responde; check with `node --version`; expect exit 0.",
    "TODO:", "- [ ] trabajo. Check: `node --version`", "",
    "## Evidence", "$ node otro.mjs", "exit 0", "## Notes", "- Sin novedades.", "",
  ].join("\n");
  writeFileSync(join(raiz, PLAN_REL), plan);
  writeFileSync(join(raiz, "changes/prueba/tickets/evidencia-1.md"), "A1: pendiente, no se corrió.\n");
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");

  const inf = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1, modoTicket: true });
  assert.equal(inf.codigos["kit-close.mjs"], 1, inf.lista.join("\n"));
  assert.equal(inf.bloquea, true, inf.lista.join("\n"));
  assert.ok(inf.lista.some(l => /A1 sin corrida/.test(l)), inf.lista.join("\n"));
});

// A9: el criterio A2 declara su comando; la evidencia del ticket no lleva etiqueta y solo cuenta el comando exacto con exit 0.
caso("puerta ticket real: criterio A2 con check with se reconoce por su comando, sin etiqueta", () => {
  const raiz = join(dir, "puerta-ticket-a9");
  mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  const plan = [
    "---", "status: approved", "format: 2", "cobertura: 1", "base: main", "repos: [.]", "segment: 1", "type: code", "---",
    "# Prueba", "",
    "## Request", "1. Cerrar el primer tramo con un criterio distinto de A1.", "",
    "## Scope", "- `a.txt`", "",
    "## Steps", "### Segment 1 — Story: actual", "Acceptance:", "- A2: responde; check with `node --version`; expect exit 0.",
    "TODO:", "- [ ] trabajo. Check: `node --version`", "",
  ].join("\n");
  const evidencia = (texto) => writeFileSync(join(raiz, "changes/prueba/tickets/evidencia-1.md"), `${texto}\n`);
  writeFileSync(join(raiz, PLAN_REL), plan);
  evidencia("$ node --version\nexit 0");
  git(raiz, "init", "-q", "-b", "main");
  git(raiz, "add", "-A");
  git(raiz, "commit", "-q", "-m", "base");

  const ok = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1, modoTicket: true });
  assert.equal(ok.codigos["kit-close.mjs"], 0, ok.lista.join("\n"));
  assert.equal(ok.bloquea, false, ok.lista.join("\n"));

  for (const rechazada of ["$ node --version --otra\nexit 0", "A2:\n$ node -v\nexit 0", "$ node --version\nexit 1", "$ node --version"]) {
    evidencia(rechazada);
    const inf = ejecutarPuerta({ planPath: PLAN_REL, raiz, tramo: 1, modoTicket: true });
    assert.equal(inf.codigos["kit-close.mjs"], 1, `${rechazada}: ${inf.lista.join("\n")}`);
    assert.equal(inf.bloquea, true, rechazada);
    assert.ok(inf.lista.some(l => /A2 sin corrida/.test(l)), `${rechazada}: ${inf.lista.join("\n")}`);
  }
});

caso("puerta conserva modo predeterminado y solo propaga modo ticket explícito", () => {
  const dirHerramientas = herramientasFalsas({
    "kit-check.mjs": { code: 0, stdout: JSON.stringify({ filas: [] }), stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": { code: 0, stdout: JSON.stringify({ filas: [] }), stderr: "" },
  });
  const argsPath = join(dirHerramientas, "args.json");
  writeFileSync(join(dirHerramientas, "kit-close.mjs"), `import { writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(argsPath)}, JSON.stringify(process.argv.slice(2))); process.stdout.write(${JSON.stringify(JSON.stringify({ filas: [] }))});`);
  try {
    const p = ejecutarPuerta({ planPath: PLAN_REL, raiz: tmpdir(), tramo: 2, dirHerramientas });
    assert.equal(p.estado, "pasa");
    let closeArgs = JSON.parse(readFileSync(argsPath, "utf8"));
    assert.deepEqual(closeArgs, [PLAN_REL, "--resultado", "DONE", "--segment", "2", "--modo-puerta-tramo", "--json"]);
    const ticket = ejecutarPuerta({ planPath: PLAN_REL, raiz: tmpdir(), tramo: 2, modoTicket: true, dirHerramientas });
    assert.equal(ticket.estado, "pasa");
    closeArgs = JSON.parse(readFileSync(argsPath, "utf8"));
    assert.deepEqual(closeArgs, [PLAN_REL, "--resultado", "DONE", "--segment", "2", "--modo-puerta-ticket", "--json"]);
  } finally {
    rmSync(dirHerramientas, { recursive: true, force: true });
  }
});

caso("puerta con ticket sin tramo usa segment 1 y el modo ticket (D-15)", () => {
  const dirHerramientas = herramientasFalsas({
    "kit-check.mjs": { code: 0, stdout: JSON.stringify({ filas: [] }), stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": { code: 0, stdout: JSON.stringify({ filas: [] }), stderr: "" },
  });
  const argsPath = join(dirHerramientas, "args.json");
  writeFileSync(join(dirHerramientas, "kit-close.mjs"), `import { writeFileSync } from "node:fs"; writeFileSync(${JSON.stringify(argsPath)}, JSON.stringify(process.argv.slice(2))); process.stdout.write(${JSON.stringify(JSON.stringify({ filas: [] }))});`);
  try {
    const ticket = ejecutarPuerta({ planPath: PLAN_REL, raiz: tmpdir(), modoTicket: true, dirHerramientas });
    assert.equal(ticket.estado, "pasa");
    assert.deepEqual(JSON.parse(readFileSync(argsPath, "utf8")), [PLAN_REL, "--resultado", "DONE", "--segment", "1", "--modo-puerta-ticket", "--json"]);
    ejecutarPuerta({ planPath: PLAN_REL, raiz: tmpdir(), dirHerramientas });
    assert.deepEqual(JSON.parse(readFileSync(argsPath, "utf8")), [PLAN_REL, "--resultado", "DONE", "--json"]);
  } finally {
    rmSync(dirHerramientas, { recursive: true, force: true });
  }
});

caso("puerta-verde: las tres herramientas pasan sin lista", () => {
  const p = puertaCon({
    "kit-check.mjs": { code: 0, stdout: JSON.stringify({ filas: [{ id: "A1", estado: "pasa", comando: "npm test", exit: 0, cola: "12 pruebas", motivo: null }] }), stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": CLOSE_OK,
  });
  assert.equal(p.estado, "pasa");
  assert.equal(p.bloquea, false);
  assert.equal(p.motivo, null);
  assert.deepEqual(p.lista, []);
  assert.deepEqual(p.codigos, { "kit-check.mjs": 0, "kit-scope.mjs": 0, "kit-close.mjs": 0 });
});

caso("puerta-roja: falla de Scope y de verificación con lista exacta y motivo scope", () => {
  const p = puertaCon({
    "kit-check.mjs": { code: 1, stdout: JSON.stringify({ filas: [{ id: "A1", estado: "falla", comando: "npm test", exit: 1, cola: "boom", motivo: "exit 1, se esperaba 0" }] }), stderr: "" },
    "kit-scope.mjs": { code: 1, stdout: JSON.stringify({ filas: [{ nivel: "error", elemento: "src/x.js", mensaje: "fuera de Scope" }] }), stderr: "" },
    "kit-close.mjs": CLOSE_OK,
  });
  assert.equal(p.estado, "falla");
  assert.equal(p.bloquea, true);
  assert.equal(p.motivo, "scope");
  assert.deepEqual(p.lista, ["A1: exit 1, se esperaba 0; boom (comando: npm test; exit 1)", "fuera de alcance: src/x.js"]);
  const texto = textoParaBuilder(p);
  assert.match(texto, /^La puerta mecánica \(kit-check, kit-scope, kit-close\) no pasó\./);
  assert.match(texto, /^- A1: exit 1, se esperaba 0; boom \(comando: npm test; exit 1\)$/m);
  assert.match(texto, /^- fuera de alcance: src\/x\.js$/m);
});

caso("puerta-roja-verify: solo kit-check falla y el motivo es verify", () => {
  const p = puertaCon({
    "kit-check.mjs": { code: 1, stdout: JSON.stringify({ filas: [{ id: "A3", estado: "falla", comando: "npm test", exit: 1, cola: "", motivo: "motivo: x" }] }), stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": CLOSE_OK,
  });
  assert.equal(p.bloquea, true);
  assert.equal(p.motivo, "verify");
  assert.deepEqual(p.lista, ["A3: motivo: x (comando: npm test; exit 1)"]);
});

caso("puerta-no-verificable: bloqueado no bloquea y va al revisor como no automatizable", () => {
  const p = puertaCon({
    "kit-check.mjs": { code: 3, stdout: JSON.stringify({ filas: [{ id: "A2", estado: "bloqueado", comando: "npm test", exit: null, cola: "", motivo: "sin cola" }] }), stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": CLOSE_OK,
  });
  assert.equal(p.estado, "no_verificable");
  assert.equal(p.bloquea, false);
  assert.deepEqual(p.lista, []);
  assert.deepEqual(p.noAutomatizables, ["A2: bloqueado"]);
  const texto = textoParaRevisor(p);
  assert.match(texto, /^Puerta mecánica: no_verificable\./);
  assert.match(texto, /^No automatizable \(revísalo tú\):$/m);
  assert.match(texto, /^- A2: bloqueado$/m);
  assert.match(texto, /Enfócate en diseño, riesgos y lo no automatizable\.$/);
});

caso("puerta-sin-detalle: salida 1 sin filas bloquea y lo dice", () => {
  const p = puertaCon({
    "kit-check.mjs": { code: 1, stdout: "", stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": CLOSE_OK,
  });
  assert.equal(p.bloquea, true);
  assert.equal(p.motivo, "verify");
  assert.deepEqual(p.lista, ["kit-check.mjs: salió con 1 sin detalle"]);
});

caso("puerta-salida-2: uso o plan mal formado no bloquea y se nombra", () => {
  const p = puertaCon({
    "kit-check.mjs": SCOPE_OK,
    "kit-scope.mjs": { code: 2, stdout: "", stderr: "kit-scope: falta el plan\n" },
    "kit-close.mjs": CLOSE_OK,
  });
  assert.equal(p.bloquea, false);
  assert.equal(p.estado, "no_verificable");
  assert.deepEqual(p.noAutomatizables, ["kit-scope.mjs: salió con 2 (kit-scope: falta el plan)"]);
});

caso("A5 promptRevisor con el resultado de la puerta lo incluye; sin él no cambia", () => {
  const p = puertaCon({
    "kit-check.mjs": { code: 3, stdout: JSON.stringify({ filas: [{ id: "A2", estado: "bloqueado", comando: "npm test", exit: null, cola: "", motivo: "sin cola" }] }), stderr: "" },
    "kit-scope.mjs": SCOPE_OK,
    "kit-close.mjs": CLOSE_OK,
  });
  const diff = "diff de prueba";
  const sin = promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO);
  const con = promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO, textoParaRevisor(p));
  assert.equal(sin, promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO, undefined));
  assert.ok(con.includes(textoParaRevisor(p)));
  assert.ok(con.indexOf("Puerta mecánica:") < con.indexOf("--- diff ---"));
  assert.ok(!sin.includes("Puerta mecánica:"));
});

// A6: la línea de decisiones solo aparece con el argumento o con decisions.md junto al plan.
const LINEA_DECISIONES = 'Decisions: changes/prueba/decisions.md. Read it; do not reopen active rows; a diff that contradicts one is a defect; cite its ID in criterio, e.g. "A# (D-NN)".';
caso("A6 promptRevisor con decisiones: la línea va tras el veredicto; sin ella es idéntico", () => {
  const diff = "diff de prueba";
  const sin = promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO);
  assert.equal(sin, promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO, undefined, undefined));
  const con = promptRevisor(PLAN_REL, diff, ESQUEMA_VEREDICTO, undefined, "changes/prueba/decisions.md");
  assert.ok(con.includes(LINEA_DECISIONES));
  assert.ok(con.indexOf("Use veredicto APPROVED") < con.indexOf(LINEA_DECISIONES));
  assert.ok(con.indexOf(LINEA_DECISIONES) < con.indexOf("--- diff ---"));
  assert.equal(con.replace(`${LINEA_DECISIONES}\n`, ""), sin);
  assert.ok(!sin.includes("Decisions:"));
});

caso("A6 kit run pasa decisions.md al revisor solo si el archivo existe", () => {
  const con = correr("a6-con", { antes: raiz => writeFileSync(join(raiz, "changes/prueba/decisions.md"), "# Decisiones\n") });
  assert.equal(con.status, 0, con.stderr);
  assert.ok(con.registro.find(x => x.rol === "reviewer").entrada.includes(LINEA_DECISIONES));
  const sin = correr("a6-sin");
  assert.equal(sin.status, 0, sin.stderr);
  assert.ok(!sin.registro.find(x => x.rol === "reviewer").entrada.includes("Decisions:"));
});

caso("filasCheck: el detalle va tras el último separador", () => {
  assert.deepEqual(filasCheck("A1 | falla | npm run x | a | b\nnada\n"), [{ id: "A1", estado: "falla", detalle: "b" }]);
});

// Puerta mecánica dentro de kit run: herramientas reales de scripts/ sobre el repo temporal.
caso("puerta-preflight: sin una herramienta de la puerta el kit sale con 2 antes de tocar el plan", () => {
  const copia = join(dir, "kit-sin-kit-close");
  mkdirSync(copia);
  cpSync(join(KIT_RAIZ, "scripts"), join(copia, "scripts"), { recursive: true });
  cpSync(join(KIT_RAIZ, "runtime"), join(copia, "runtime"), { recursive: true });
  cpSync(join(KIT_RAIZ, "tools"), join(copia, "tools"), { recursive: true });
  cpSync(join(KIT_RAIZ, "memory"), join(copia, "memory"), { recursive: true });
  cpSync(join(KIT_RAIZ, "observability"), join(copia, "observability"), { recursive: true });
  cpSync(join(KIT_RAIZ, "adapters"), join(copia, "adapters"), { recursive: true });
  cpSync(join(KIT_RAIZ, "guardrails"), join(copia, "guardrails"), { recursive: true });
  cpSync(join(KIT_RAIZ, "models.json"), join(copia, "models.json"));
  rmSync(join(copia, "runtime", "kit-close.mjs"));
  const r = correr("puerta-preflight", { kit: join(copia, "scripts", "kit-run.mjs") });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /faltan herramientas de la puerta mecánica en runtime\/: kit-close\.mjs/);
  assert.equal(r.cuenta("builder"), 0);
  assert.equal(r.estado, "approved");
});

caso("puerta-verde-revisor: con la puerta en verde el revisor recibe su resultado", () => {
  const r = correr("puerta-verde-revisor");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.cuenta("builder"), 1);
  assert.equal(r.cuenta("reviewer"), 1);
  const rev = r.registro.find(x => x.rol === "reviewer");
  assert.match(rev.entrada, /Puerta mecánica: pasa\./);
  assert.equal(r.estado, "done");
});

caso("puerta-roja-relanza: A# en rojo no llega al revisor y el builder recibe la lista exacta y el resumen", () => {
  const r = correr("puerta-roja-relanza", { env: { FAKE_BUILDER_SIN_ARCHIVO_HASTA: "1" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const builders = r.registro.filter(x => x.rol === "builder");
  assert.equal(builders.length, 2);
  assert.equal(r.cuenta("reviewer"), 1);
  const posicionSegundo = r.registro.indexOf(builders[1]);
  const posicionRevisor = r.registro.findIndex(x => x.rol === "reviewer");
  assert.ok(posicionRevisor > posicionSegundo, "el revisor solo se llama tras la segunda corrida verde");
  assert.match(builders[1].entrada, /La puerta mecánica \(kit-check, kit-scope, kit-close\) no pasó\./);
  assert.match(builders[1].entrada, /^- A1: /m);
  assert.match(builders[1].entrada, /Progress summary:/);
  const runs = leerRuns(r.raiz);
  assert.equal(runs[0].puerta, "falla");
  assert.equal(runs[0].resultado, "devuelto");
  assert.equal(runs[0].motivo_relanzamiento, "puerta");
  assert.equal(runs.at(-1).puerta, "pasa");
});

caso("puerta-fuera-de-alcance: un archivo fuera de Scope bloquea sin revisor y la segunda falla agota la escalera con motivo scope", () => {
  const r = correr("puerta-fuera-de-alcance", { env: { FAKE_BUILDER_FUERA: "1" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /motivo=scope/);
  assert.equal(r.cuenta("builder"), 2);
  assert.equal(r.cuenta("reviewer"), 0);
  assert.equal(r.estado, "partial");
});

caso("puerta-tercer-fallo: la segunda corrida con la puerta en rojo agota la escalera con exit 1 y sin revisor", () => {
  const r = correr("puerta-tercer-fallo", { env: { FAKE_BUILDER_SIN_ARCHIVO: "1" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /motivo=verify/);
  assert.equal(r.cuenta("builder"), 2);
  assert.equal(r.cuenta("reviewer"), 0);
  assert.equal(r.estado, "partial");
});

caso("runs-report-puerta: el informe acepta el motivo puerta y los campos nuevos", () => {
  const r = correr("runs-report-puerta", { env: { FAKE_BUILDER_SIN_ARCHIVO_HASTA: "1" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rep = spawnSyncSeguro(process.execPath, [join(KIT_RAIZ, "scripts", "runs-report.mjs"), "--raiz", r.raiz], { encoding: "utf8" });
  assert.equal(rep.status, 0, rep.stdout + rep.stderr);
});

// Builder pegado (changes/kit-run-pegado, segmento 3). Umbrales cortos solo para pruebas: arranque 1 s, mínimo de
// repetición 1 s, sin avance 2 s, 4 sondeos, intervalo 200 ms. El builder falso (builder-pegado.mjs) escribe su
// propia señal en changes/prueba/progress.jsonl.
const PEGADO_RAPIDO = {
  KIT_RUN_PEGADO_ARRANQUE_MS: "1000",
  KIT_RUN_PEGADO_MIN_REP_MS: "1000",
  KIT_RUN_PEGADO_SIN_AVANCE_MS: "2000",
  KIT_RUN_PEGADO_SONDEOS: "4",
  KIT_RUN_PEGADO_INTERVALO_MS: "200",
};
function leerProgreso(raiz) {
  const ruta = join(raiz, "changes/prueba/progress.jsonl");
  return existsSync(ruta) ? readFileSync(ruta, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
}
const bloqueosPegado = (raiz) => leerProgreso(raiz).filter(e => e.tipo === "bloqueo" && /pegado/.test(e.texto ?? ""));
const casillas = (texto) => texto.split("\n").filter(l => /^- \[[ x]\]/.test(l));

// D1 (A9): progreso normal no corta, aunque el modo sea cortar.
caso("D1 progreso normal: con avance cada 100 ms no hay corte aunque el modo sea cortar", () => {
  const r = correr("d1", { builder: "builder-pegado.mjs", env: { ...PEGADO_RAPIDO, KIT_RUN_PEGADO: "cortar", FAKE_PEGADO_ESCENARIO: "progreso", FAKE_PEGADO_SEGUNDOS: "4" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^DONE: /);
  assert.equal(r.cuenta("builder"), 1, "un solo intento: no hay corte ni relanzamiento");
  assert.equal(bloqueosPegado(r.raiz).length, 0, "ningún bloqueo por pegado");
  assert.equal(leerRuns(r.raiz).at(-1).pegado, undefined);
});

// D2 (A10): builder en bucle de sondeos sin cambios con cortar: PAUSED motivo=access, partial, sin relanzar,
// nota «kit run: builder pegado», casillas iguales antes y después.
caso("D2 cortar: bucle de sondeos sin avance deja PAUSED motivo=access, partial, nota y casillas intactas", () => {
  const plan = PLAN_CONTINUA;
  const r = correr("d2", { plan, builder: "builder-pegado.mjs", env: { ...PEGADO_RAPIDO, KIT_RUN_PEGADO: "cortar", FAKE_PEGADO_ESCENARIO: "sondeos", FAKE_PEGADO_SEGUNDOS: "20" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^PAUSED: plan=changes\/prueba\/plan\.md; segment=1; motivo=access;/);
  assert.match(r.stdout, /builder pegado \(sondeos\)/);
  assert.equal(r.cuenta("builder"), 1, "el corte no relanza");
  assert.equal(r.estado, "partial");
  // R03: «hecho» sale de state.json (un solo «### Segment»), no del conteo de casillas.
  assert.match(r.plan, /^- kit run: builder pegado \(sondeos\); hecho=0\/1; falta=crear primero\.txt; causa=/m);
  assert.equal(JSON.parse(readFileSync(join(r.raiz, "changes/prueba/state.json"), "utf8")).tramos["1"].estado, "pausado");
  assert.deepEqual(casillas(r.plan), casillas(plan), "las casillas no cambian");
  assert.equal(existsSync(join(r.raiz, "creado.txt")), false, "el builder se cortó antes de terminar");
  assert.ok(bloqueosPegado(r.raiz).some(e => e.texto === "pegado: sondeos"), "el corte queda en progress.jsonl");
});

// D3 (A11): observar no corta; registra el patrón en runs.jsonl y un bloqueo «pegado (observado)».
caso("D3 observar: el bucle de sondeos no corta y queda registrado en runs.jsonl y progress.jsonl", () => {
  const r = correr("d3", { builder: "builder-pegado.mjs", env: { ...PEGADO_RAPIDO, KIT_RUN_PEGADO: "observar", FAKE_PEGADO_ESCENARIO: "sondeos", FAKE_PEGADO_SEGUNDOS: "4" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^DONE: /);
  assert.equal(r.cuenta("builder"), 1, "observar no relanza ni corta");
  const pegado = leerRuns(r.raiz).at(-1).pegado;
  assert.ok(pegado, "runs.jsonl registra el pegado");
  assert.equal(pegado.modo, "observar");
  assert.equal(pegado.patron, "sondeos");
  assert.ok(bloqueosPegado(r.raiz).some(e => e.texto === "pegado (observado): sondeos"), "bloqueo observado en progress.jsonl");
});

// D4 (A12): un comando declarado largo (./verify) en curso sin escribir no se corta, aunque pase el umbral.
caso("D4 comando declarado largo: ./verify en curso sin escribir no se corta", () => {
  const r = correr("d4", { builder: "builder-pegado.mjs", env: { ...PEGADO_RAPIDO, KIT_RUN_PEGADO: "cortar", FAKE_PEGADO_ESCENARIO: "verify", FAKE_PEGADO_SEGUNDOS: "5" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^DONE: /);
  assert.equal(r.cuenta("builder"), 1);
  assert.equal(bloqueosPegado(r.raiz).length, 0, "la espera legítima no deja bloqueo");
});

// D5 (A13): KIT_RUN_PEGADO=0 no evalúa nada: aun con el bucle de sondeos no hay registro ni bloqueo.
caso("D5 KIT_RUN_PEGADO=0: no se evalúa nada aunque haya bucle de sondeos", () => {
  const r = correr("d5", { builder: "builder-pegado.mjs", env: { ...PEGADO_RAPIDO, KIT_RUN_PEGADO: "0", FAKE_PEGADO_ESCENARIO: "sondeos", FAKE_PEGADO_SEGUNDOS: "4" } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^DONE: /);
  assert.equal(leerRuns(r.raiz).at(-1).pegado, undefined, "sin campo pegado en runs.jsonl");
  assert.equal(bloqueosPegado(r.raiz).length, 0, "sin bloqueo por pegado");
});

// M2: quitar la compuerta de la puerta hace que la roja no relance; puerta-roja-relanza debe fallar.
caso("M2 mutación sensible: sin la compuerta de la puerta la roja-relanza falla", () => {
  const mutado = join(KIT_RAIZ, "runtime", ".kit-run-sin-puerta.mjs");
  const original = readFileSync(KIT_RUNTIME, "utf8");
  const guardia = "if (puerta.bloquea) {";
  assert.equal(original.split(guardia).length - 1, 1, "la mutación debe encontrar una sola guarda de la puerta");
  writeFileSync(mutado, original.replace(guardia, "if (false && puerta.bloquea) {"));
  try {
    const r = correr("m2", { env: { FAKE_BUILDER_SIN_ARCHIVO_HASTA: "1" }, kit: mutado });
    assert.throws(() => {
      assert.equal(r.cuenta("builder"), 2, "contrato puerta-roja-relanza: la puerta roja relanza al builder");
    }, /la puerta roja relanza al builder/);
  } finally {
    rmSync(mutado, { force: true });
  }
});

// A7 (R08, D-03): el paso 3 no pide diagnóstico; con la escalera agotada corre el builder una vez y cierra DONE. Con Pi no hay paso 3.
caso("A7 con Pi, --paso 3 se rechaza sin correr el builder (sin modelo superior)", () => {
  const r = correr("a7-pi", { antes: sembrarAgotada, opciones: (raiz) => [...conPasoTres(raiz), "--herramienta", "pi"] });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /--paso 3 no vale con Pi/);
  assert.equal(r.cuenta("builder"), 0, "el builder no corre");
  assert.equal(r.estado, "approved");
});

caso("A7 --paso 3 sin diagnóstico de capacidad corre el builder una vez y cierra DONE", () => {
  const r = correr("a7-acepta", { antes: sembrarAgotada, opciones: conPasoTres });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^DONE: plan=changes\/prueba\/plan\.md; segment=1; verify=pasa/);
  assert.equal(r.cuenta("builder"), 1, "el paso 3 corre el builder una sola vez");
  assert.equal(r.estado, "done");
});

caso("A7 la escalera agotada ofrece el paso 3 y no pide diagnóstico", () => {
  const r = correr("a7-sin-propuesta", { plan: PLAN_PEDIR, antes: sembrarAgotada });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stderr, /la escalera de changes\/prueba\/plan\.md está agotada/);
  assert.match(r.stderr, /paso 3 \(la persona aprueba --paso 3 o elige una\)/);
  assert.doesNotMatch(r.stdout + r.stderr, /Diagnóstico de capacidad/);
  assert.equal(r.cuenta("builder"), 0);
  assert.equal(r.estado, "approved");
});

caso("A7 la segunda corrida que agota la escalera propone el paso 3 en la nota del plan", () => {
  const r = correr("a7-corrida", { plan: PLAN_PEDIR, env: { FAKE_VERIFY_FALLA: "1" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.plan, /escalera agotada/);
  assert.match(r.plan, /la persona aprueba --paso 3 o elige una/);
  assert.doesNotMatch(r.stdout + r.plan, /Diagnóstico de capacidad/);
  assert.equal(r.cuenta("builder"), 2, "la segunda falla agota la escalera sin tercera corrida");
});

// R06c: un fallo del sandbox no se relanza; queda como causa fuera_sandbox y pendiente de la persona en state.json.
caso("R06c verify rechazado por el sandbox: 1 intento, 0 relanzamientos, causa fuera_sandbox y pendiente", () => {
  const r = correr("r06c-verify", { env: { FAKE_VERIFY_SANDBOX: "1" } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.cuenta("builder"), 1, "sin relanzamiento");
  assert.equal(r.cuenta("verify"), 1);
  const runs = leerRuns(r.raiz);
  assert.equal(runs.length, 1, `líneas: ${runs?.length}`);
  assert.equal(runs[0].causa, "fuera_sandbox");
  assert.equal(runs[0].comando_pendiente, "./verify");
  const estado = JSON.parse(readFileSync(join(r.raiz, "changes/prueba/state.json"), "utf8"));
  assert.deepEqual(estado.pendiente_persona, { comando: "./verify", causa: "fuera_sandbox" });
  assert.match(readFileSync(join(r.raiz, "changes/prueba/handoff.md"), "utf8"), /Pendiente de la persona: \.\/verify \(causa fuera_sandbox\)/);
});

caso("R06c builder muerto por EPERM del sandbox: 1 intento, 0 relanzamientos, causa fuera_sandbox", () => {
  const r = correr("r06c-builder", { builder: "builder-sandbox.mjs" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.cuenta("builder"), 1, "sin relanzamiento");
  const runs = leerRuns(r.raiz);
  assert.equal(runs.length, 1, `líneas: ${runs?.length}`);
  assert.equal(runs[0].causa, "fuera_sandbox");
  assert.equal(runs[0].resultado, "PAUSED");
  assert.ok(Number.isFinite(runs[0].minutos) && runs[0].minutos >= 0);
  assert.ok(runs[0].modelo && runs[0].esfuerzo);
  assert.equal(runs[0].reason, null);
  assert.equal(runs[0].intento, 1);
  const estado = JSON.parse(readFileSync(join(r.raiz, "changes/prueba/state.json"), "utf8"));
  assert.equal(estado.pendiente_persona.causa, "fuera_sandbox");
});

let fallos = 0;
try {
  for (const c of casos) {
    try {
      c.fn();
      console.log(`ok ${c.nombre}`);
    } catch (e) {
      fallos++;
      console.error(`FALLO ${c.nombre}\n${e.message}`);
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (fallos) {
  console.error(`kit-run: ${fallos} caso(s) fallaron`);
  process.exit(1);
}
console.log(`kit-run: ${casos.length} casos pasaron`);
