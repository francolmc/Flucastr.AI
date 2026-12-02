// R07 (A2, D-03): exit 0 sin línea de retorno válida relanza al builder con la señal retorno_invalido (clase tarea)
// y, con el cupo gastado, queda INVALIDO. Un relanzamiento que devuelve DONE completa el plan. Sin red ni CLIs reales;
// el temporal se borra al salir, también si una prueba falla.
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const CABECERA = `#!${process.execPath}\n`;
const PLAN = `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: 1
---
# Prueba de retorno inválido

## Scope
- \`creado.txt\`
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

// Builder falso: anota cada prompt. La primera corrida devuelve texto sin línea de retorno; la segunda crea el archivo y DONE.
const BUILDER = `${CABECERA}
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.RI_LOG, JSON.stringify({ prompt }) + "\\n");
const corridas = readFileSync(process.env.RI_LOG, "utf8").split("\\n").filter(Boolean).length;
const sinRetorno = process.env.RI_MODO === "siempre" || (process.env.RI_MODO === "primera" && corridas === 1);
if (sinRetorno) {
  console.log("hecho, sin la línea de retorno");
  process.exit(0);
}
const planPath = join(process.cwd(), "${PLAN_REL}");
writeFileSync(planPath, readFileSync(planPath, "utf8").replace(/^status: .*$/m, "status: done"));
writeFileSync(join(process.cwd(), "creado.txt"), "hecho\\n");
console.log("DONE: plan=${PLAN_REL}; segment=1; verify=pasa");
`;
const VERIFICACION = `${CABECERA}console.log("verify: ok");\n`;
const REVISOR = `${CABECERA}console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));\n`;

const dir = mkdtempSync(join(tmpdir(), "kit-run-retorno-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);
for (const [nombre, cuerpo] of Object.entries({ "builder.mjs": BUILDER, "verify.mjs": VERIFICACION, "revisor.mjs": REVISOR })) {
  writeFileSync(join(bin, nombre), cuerpo);
  chmodSync(join(bin, nombre), 0o755);
}

// modo «siempre»: el builder falso no devuelve línea de retorno en ninguna corrida (cupo agotado);
// «primera»: solo en la primera; «ninguno»: no aplica.
function correr(nombre, modo = "ninguno") {
  const raiz = join(dir, nombre);
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  writeFileSync(join(raiz, PLAN_REL), PLAN);
  const log = join(dir, `${nombre}.log`);
  writeFileSync(log, "");
  const entorno = {
    ...process.env,
    KIT_PROGRESO: "0",
    KIT_RUN_BUILDER: join(bin, "builder.mjs"),
    KIT_RUN_REVIEWER: join(bin, "revisor.mjs"),
    KIT_RUN_VERIFY: join(bin, "verify.mjs"),
    RI_LOG: log,
    RI_MODO: modo,
  };
  delete entorno.FLUCASTR_MODELOS;
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz], { encoding: "utf8", env: entorno, timeout: 120000 });
  const prompts = readFileSync(log, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l).prompt);
  const registro = readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, prompts, registro, plan: readFileSync(join(raiz, PLAN_REL), "utf8") };
}

describe("retorno sin línea válida (A2, D-03)", () => {
  test("relanza con la señal retorno_invalido y, con el cupo gastado, queda INVALIDO", () => {
    const r = correr("agotado", "siempre");
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, /^INVALIDO: plan=changes\/prueba\/plan\.md; segment=1; detalle=retorno_invalido; log=changes\/prueba\/builder-1-3\.log\n$/);
    assert.equal(r.prompts.length, 3, "dos relanzamientos y la corrida inicial");
    assert.equal(r.registro.length, 3);
    for (const x of r.registro.slice(0, 2)) {
      assert.equal(x.senal, "retorno_invalido");
      assert.equal(x.clase, "tarea");
      assert.equal(x.motivo_relanzamiento, "retorno_invalido");
      assert.equal(x.resultado, "devuelto");
    }
    const ultimo = r.registro[2];
    assert.equal(ultimo.terminacion.resultado, "INVALIDO");
    assert.equal(ultimo.clase, "tarea");
    assert.equal(ultimo.senal, "retorno_invalido");
    assert.match(r.plan, /^status: partial$/m);
  });

  test("el relanzamiento recibe el motivo exacto y, si devuelve DONE, el plan termina", () => {
    const r = correr("relanza", "primera");
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.equal(r.prompts.length, 2);
    assert.match(r.prompts[1], /devolvió «hecho, sin la línea de retorno»/);
    assert.equal(r.registro[0].senal, "retorno_invalido");
    assert.equal(r.registro.at(-1).terminacion.resultado, "DONE");
    assert.match(r.plan, /^status: done$/m);
  });
});
