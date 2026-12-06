import assert from "node:assert/strict";
import { appendFileSync, chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { after, test } from "node:test";

const RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const KIT = fileURLToPath(new URL("../../", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const PAUSA = `PAUSED: plan=${PLAN_REL}; segment=1; motivo=ambiguous; hecho=1/1; siguiente=revisar; no_intentado=fallo`;
const PLAN = `---\nstatus: approved\nbranch: feature/prueba\nbase: main\nrepos: [.]\nexecutor: builder\nsegment: 1\n---\n# Integración sin reintentos\n\n## Scope\n- \`creado.txt\`\n\n## Steps\n### Segment 1 — Story: prueba\nAcceptance:\n- A1: creado.txt existe; check with \`node -e \"process.exit(require('fs').existsSync('creado.txt')?0:1)\"\`; expect exit 0.\nTODO:\n- [x] crear creado.txt. Check: \`node -e \"process.exit(require('fs').existsSync('creado.txt')?0:1)\"\`; expect exit 0.\n\n## Evidence\nA1:\n$ node -e "process.exit(require('fs').existsSync('creado.txt')?0:1)"\nexit 0\n\n## Verification\n\`./verify\`\n`;
const dir = mkdtempSync(join(tmpdir(), "kit-run-sin-reintentos-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);
const log = join(dir, "calls.jsonl");
writeFileSync(log, "");
const fake = (name, body) => {
  const path = join(bin, name);
  writeFileSync(path, `#!${process.execPath}\n${body}\n`);
  chmodSync(path, 0o755);
};
fake("builder", `import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
appendFileSync(process.env.CALLS, JSON.stringify({role:"builder"})+"\\n");
const mode=process.env.BUILDER_MODE||"done";
if(mode==="error") process.exit(1);
if(mode==="invalid") { console.log("no retorno"); process.exit(0); }
writeFileSync("creado.txt","ok\\n");
const p="changes/prueba/plan.md"; writeFileSync(p,readFileSync(p,"utf8").replace(/^status: .*$/m,"status: done"));
console.log(mode==="paused"?${JSON.stringify(PAUSA)}:"DONE: plan=${PLAN_REL}; segment=1; verify=pasa");`);
fake("reviewer", `import { appendFileSync } from "node:fs";
appendFileSync(process.env.CALLS, JSON.stringify({role:"reviewer"})+"\\n");
if(process.env.REVIEWER_MODE==="infra") { console.error("infra simulada"); process.exit(1); }
console.log(JSON.stringify(process.env.REVIEWER_MODE==="returned"?{veredicto:"RETURNED",defectos:[{archivo:"creado.txt",linea:1,criterio:"A1",descripcion:"defecto"}],menores:[]}:{veredicto:"APPROVED",defectos:[],menores:[]}));`);
fake("verify", `import { appendFileSync, existsSync, writeFileSync } from "node:fs";
appendFileSync(process.env.CALLS, JSON.stringify({role:"verify"})+"\\n");
const marker=process.env.CALLS+".first-verify";
if(process.env.VERIFY_MODE==="fail" || (process.env.VERIFY_MODE==="once" && !existsSync(marker))) { writeFileSync(marker,"failed\\n"); process.exit(1); }
console.log("verify ok");`);

function git(root, ...args) {
  const r = spawnSyncSeguro("git", args, { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}
function invoke(name, { option = "--sin-reintentos", builder = "done", reviewer = "approved", verify = "ok", exhausted = false, doorRed = false } = {}) {
  const root = join(dir, name);
  mkdirSync(join(root, "changes/prueba"), { recursive: true });
  const plan = doorRed ? PLAN.replaceAll("existsSync('creado.txt')?0:1", "existsSync('creado.txt')?1:1") : PLAN;
  writeFileSync(join(root, PLAN_REL), plan);
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "baseline");
  if (exhausted) writeFileSync(join(root, "changes/prueba/runs.jsonl"), JSON.stringify({plan:PLAN_REL,tramo:1,resultado:"devuelto",clase:"tarea",relanzamientos:2,paso:2})+"\n");
  const callsBefore = readFileSync(log, "utf8").split("\n").filter(Boolean).length;
  const env = { ...process.env, PATH:`${bin}${delimiter}${process.env.PATH}`, CALLS:log, KIT_RUN_VERIFY:join(bin,"verify"), KIT_RUN_BUILDER:join(bin,"builder"), KIT_RUN_REVIEWER:join(bin,"reviewer"), KIT_PROGRESO:"0", KIT_RUN_PEGADO:"0", BUILDER_MODE:builder, REVIEWER_MODE:reviewer, VERIFY_MODE:verify };
  for (const key of ["KIT_RUN_TOPE_MS","KIT_RUN_INACTIVIDAD_MS"]) delete env[key];
  const args = [RUNTIME, PLAN_REL, "--root", root];
  if (option) args.push(option);
  const result = spawnSyncSeguro(process.execPath, args, { encoding:"utf8", env, timeout:30000 });
  const calls = readFileSync(log,"utf8").split("\n").filter(Boolean).slice(callsBefore).map(line=>JSON.parse(line));
  return { ...result, calls, root };
}
const count = (r, role) => r.calls.filter(c=>c.role===role).length;

for (const option of ["--sin-reintentos", "--no-retries"]) {
  test(`${option}: cada vía problemática pausa tras un único builder/revisor`, () => {
    for (const [mode, overrides, expectedBuilder, expectedReviewer] of [
      ["error", {builder:"error"}, 1, 0],
      ["retorno inválido", {builder:"invalid"}, 1, 0],
      ["verify rojo", {verify:"fail"}, 1, 0],
      ["puerta roja", {doorRed:true}, 1, 0],
      ["revisor devuelve", {reviewer:"returned"}, 1, 1],
      ["infra del revisor", {reviewer:"infra"}, 1, 1],
    ]) {
      const r=invoke(`${option}-${mode}`, {option,...overrides});
      assert.equal(r.status,1,`${mode}: ${r.stdout}${r.stderr}`);
      if (mode === "retorno inválido") assert.match(r.stdout,/^INVALIDO:/,mode);
      else assert.match(r.stdout,/^PAUSED:/,mode);
      assert.equal(count(r,"builder"),expectedBuilder,mode);
      assert.equal(count(r,"reviewer"),expectedReviewer,mode);
    }
  });
  test(`${option}: camino feliz un builder y un revisor`, () => {
    const r=invoke(`${option}-feliz`,{option});
    assert.equal(r.status,0,r.stdout+r.stderr);
    assert.match(r.stdout,/^DONE:/);
    assert.equal(count(r,"builder"),1);
    assert.equal(count(r,"reviewer"),1);
  });
  test(`${option}: no permite omitir la protección de escalera agotada`, () => {
    const r=invoke(`${option}-agotada`,{option,exhausted:true});
    assert.equal(r.status,2,r.stdout+r.stderr);
    assert.match(r.stderr,/la escalera de .* está agotada/);
    assert.equal(count(r,"builder"),0);
  });
}

test("aliases incompatibles con --paso 3 se rechazan antes del plan o hijos", () => {
  for (const opcion of ["--sin-reintentos", "--no-retries"]) {
    const r=spawnSyncSeguro(process.execPath,[RUNTIME,"no-existe/plan.md",opcion,"--paso","3"],{encoding:"utf8"});
    assert.equal(r.status,2,r.stderr);
    assert.match(r.stderr,/no se combina con --paso 3/);
    assert.doesNotMatch(r.stdout,/DONE:|PAUSED:/);
  }
});

test("una invocación nueva sin opción usa el camino normal y es independiente", () => {
  const r=invoke("modo-normal",{option:null});
  assert.equal(r.status,0,r.stdout+r.stderr);
  assert.equal(count(r,"builder"),1);
  assert.equal(count(r,"reviewer"),1);
});
