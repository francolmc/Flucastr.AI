// Encadenado de tramos (A4, A5): con `encadenar: si`, kit run lanza un builder por tramo, un solo revisor y un verify
// al final; ante cualquier fallo se detiene sin avanzar y queda `segment: N`. Corrida real de kit-run con builder,
// verificación y revisor falsos (como tests/kit-run/relevo.test.mjs). Sin red ni CLIs reales; los temporales se
// borran al salir, también si una prueba falla.
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { sellarPlan } from "../../tools/run/preflight.mjs";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const CARPETA = "changes/encadenar";
const PLAN_REL = `${CARPETA}/plan.md`;
const CABECERA = `#!${process.execPath}\n`;
const dir = mkdtempSync(join(tmpdir(), "kit-run-encadenar-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);

const chequeo = (archivo) => `node -e "process.exit(require('fs').existsSync('${archivo}')?0:1)"`;
const ARCHIVOS = { 1: "a.txt", 2: "b.txt" };
const CHEQUEOS = { 1: chequeo("a.txt"), 2: chequeo("b.txt") };

// Builder falso: lee el tramo del plan, marca su paso, anota su evidencia (A# del tramo), crea su archivo y devuelve el JSON.
// Con RI_FALLA no hace nada: el builder dice DONE, la puerta lo rechaza.
const BUILDER = `${CABECERA}
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const prompt = readFileSync(0, "utf8");
const nivel = process.env.FLUCASTR_MODELOS ? "superior" : "normal";
appendFileSync(process.env.RI_LOG, JSON.stringify({ prompt, nivel }) + "\\n");
const planPath = join(process.cwd(), "${PLAN_REL}");
const archivos = ${JSON.stringify(ARCHIVOS)};
const chequeos = ${JSON.stringify(CHEQUEOS)};
let texto = readFileSync(planPath, "utf8");
const seg = texto.match(/^segment: (\\d+)$/m)[1];
if (!process.env.RI_FALLA) {
  texto = texto.replace(/^status: .*$/m, "status: done");
  texto = texto.replace("- [ ] crear " + archivos[seg] + ".", "- [x] crear " + archivos[seg] + ".");
  if (process.env.RI_TOCA && seg === "1") texto = texto.replace("- [ ] crear b.txt.", "- [ ] crear b.txt y otra cosa.");
  texto += "A" + seg + ":\\n$ " + chequeos[seg] + "\\nexit 0\\n";
  writeFileSync(planPath, texto);
  writeFileSync(join(process.cwd(), archivos[seg]), "hecho\\n");
}
console.log(JSON.stringify({ ticket: "${PLAN_REL}", status: "done", reason: null, note: "tramo " + seg + " listo" }));
`;
const VERIFICACION = `${CABECERA}import { appendFileSync } from "node:fs";
if (process.env.RV_LOG) appendFileSync(process.env.RV_LOG, "verify\\n");
console.log("verify: ok");
`;
const REVISOR = `${CABECERA}import { appendFileSync } from "node:fs";
if (process.env.RR_LOG) appendFileSync(process.env.RR_LOG, "revisor\\n");
console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));
`;
for (const [nombre, cuerpo] of Object.entries({ "builder.mjs": BUILDER, "verify.mjs": VERIFICACION, "revisor.mjs": REVISOR })) {
  writeFileSync(join(bin, nombre), cuerpo);
  chmodSync(join(bin, nombre), 0o755);
}

const verificacionDe = (archivo, id) => `Segment verification: \`${chequeo(archivo)}\` — level 1; exit 0; covers ${id}.`;

// Plan de dos tramos con `encadenar: si`. Opciones: segmento (valor de `segment:`), extra (líneas del frontmatter) y
// tramo2Verif (si el tramo 2 lleva su Segment verification).
const planKit = ({ segmento = 1, extra = "", tramo2Verif = true } = {}) => `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: ${segmento}
encadenar: si${extra}
cobertura: 1
---
# Prueba de encadenado

## Scope
- \`a.txt\`
- \`b.txt\`
Scope ampliable para registros del cambio: \`${CARPETA}/decisions.md\`, \`${CARPETA}/notes.md\`, \`${CARPETA}/progress.jsonl\`, \`${CARPETA}/progress-resumen.md\`, \`${CARPETA}/runs.jsonl\`

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 9 | A9 | pending | segment 9 |

## Steps
### Segment 1 — Story: primer tramo
Acceptance:
- A1: a.txt existe; check with \`${chequeo("a.txt")}\`; expect exit 0.
${verificacionDe("a.txt", "A1")}
TODO:
- [ ] crear a.txt. Check: \`${chequeo("a.txt")}\`; expect exit 0.

### Segment 2 — Story: segundo tramo
Acceptance:
- A2: b.txt existe; check with \`${chequeo("b.txt")}\`; expect exit 0.
${tramo2Verif ? verificacionDe("b.txt", "A2") : ""}
TODO:
- [ ] crear b.txt. Check: \`${chequeo("b.txt")}\`; expect exit 0.

## Verification
\`./verify\`

## Evidence
`;

let corridas = 0;
// Una corrida real de kit-run sobre una raíz nueva. `antes(raiz)` prepara el repo después de escribir el plan.
function correr(raiz, { segmento = 1, extra = "", tramo2Verif = true, falla = false, args = [], antes, sellado = false, toca = false } = {}) {
  const n = ++corridas;
  mkdirSync(join(raiz, CARPETA), { recursive: true });
  const planOriginal = planKit({ segmento, extra, tramo2Verif });
  writeFileSync(join(raiz, PLAN_REL), planOriginal);
  if (antes) antes(raiz);
  if (sellado) sellarPlan(join(raiz, PLAN_REL));
  const logs = { builder: join(dir, `builder-${n}.log`), revisor: join(dir, `revisor-${n}.log`), verify: join(dir, `verify-${n}.log`) };
  for (const l of Object.values(logs)) writeFileSync(l, "");
  const entorno = {
    ...process.env,
    KIT_PROGRESO: "0",
    KIT_RUN_BUILDER: join(bin, "builder.mjs"),
    KIT_RUN_REVIEWER: join(bin, "revisor.mjs"),
    KIT_RUN_VERIFY: join(bin, "verify.mjs"),
    RI_LOG: logs.builder,
    RR_LOG: logs.revisor,
    RV_LOG: logs.verify,
    RI_FALLA: falla ? "1" : "",
    RI_TOCA: toca ? "1" : "",
  };
  delete entorno.FLUCASTR_MODELOS;
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz, ...args], { encoding: "utf8", env: entorno, timeout: 120000 });
  const lineas = (f) => readFileSync(f, "utf8").split("\n").filter(Boolean);
  return {
    status: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    builders: lineas(logs.builder).map((l) => JSON.parse(l).prompt),
    niveles: lineas(logs.builder).map((l) => JSON.parse(l).nivel),
    revisiones: lineas(logs.revisor).length,
    verificaciones: lineas(logs.verify).length,
    plan: readFileSync(join(raiz, PLAN_REL), "utf8"),
    planOriginal,
  };
}

function raizNueva(nombre) {
  const raiz = join(dir, nombre);
  mkdirSync(raiz);
  spawnSyncSeguro("git", ["init", "-q"], { cwd: raiz, encoding: "utf8" });
  return raiz;
}

describe("encadenar: si lanza un builder por tramo (A4)", () => {
  test("la cadena feliz: dos builders, un revisor y un verify al final; DONE con segment=2", () => {
    const r = correr(raizNueva("feliz"));
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.equal(r.stdout, "DONE: plan=changes/encadenar/plan.md; segment=2; verify=pasa\n");
    assert.equal(r.builders.length, 2);
    assert.equal(r.revisiones, 1);
    assert.equal(r.verificaciones, 1);
    // El builder del tramo 2 recibe el informe del tramo 1 delante de su prompt (relevo, A2).
    assert.match(r.builders[1], /Tramo 1: done/);
    assert.match(r.plan, /^segment: 2$/m);
    assert.match(r.plan, /^status: done$/m);
  });
});

describe("encadenar: si se detiene sin avanzar (A5)", () => {
  test("si el tramo 1 no pasa la puerta, no arranca el 2 y queda segment: 1 con status partial", () => {
    const r = correr(raizNueva("falla-tramo-1"), { falla: true, args: ["--sin-reintentos"] });
    assert.equal(r.status, 1, r.stderr + r.stdout);
    assert.match(r.stdout, /^PAUSED: /);
    assert.equal(r.builders.length, 1);
    assert.equal(r.revisiones, 0);
    assert.equal(r.verificaciones, 0);
    assert.match(r.plan, /^segment: 1$/m);
    assert.match(r.plan, /^status: partial$/m);
  });

  const requisitos = [
    { nombre: "tramo 2 sin Segment verification", opciones: { tramo2Verif: false } },
    { nombre: "continuity: continuous", opciones: { extra: "\ncontinuity: continuous" } },
    { nombre: "carpeta tickets/ junto al plan", opciones: { antes: (raiz) => { mkdirSync(join(raiz, CARPETA, "tickets"), { recursive: true }); writeFileSync(join(raiz, CARPETA, "tickets", "ticket-1.md"), "# Ticket\n"); } } },
    { nombre: "sin segment:", opciones: { segmento: "" } },
  ];
  for (const { nombre, opciones } of requisitos) {
    test(`sin requisito del encadenado (${nombre}): sale con 2 y no toca el plan`, () => {
      const r = correr(raizNueva(`requisito-${nombre.replace(/\W+/g, "-")}`), opciones);
      assert.equal(r.status, 2, r.stderr + r.stdout);
      assert.equal(r.builders.length, 0);
      // Sin tocar el plan: ni status, ni segment, ni sello.
      assert.equal(r.plan, r.planOriginal);
    });
  }

  test("reanudar desde segment: 2 corre solo el tramo 2 y termina en DONE", () => {
    const r = correr(raizNueva("reanudar"), {
      segmento: 2,
      antes: (raiz) => {
        // El tramo 1 ya está hecho: su casilla marcada, su evidencia y su archivo.
        const ruta = join(raiz, PLAN_REL);
        const texto = readFileSync(ruta, "utf8").replace("- [ ] crear a.txt.", "- [x] crear a.txt.");
        writeFileSync(ruta, `${texto}A1:\n$ ${CHEQUEOS[1]}\nexit 0\n`);
        writeFileSync(join(raiz, "a.txt"), "hecho\n");
      },
    });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.equal(r.builders.length, 1);
    assert.equal(r.stdout, "DONE: plan=changes/encadenar/plan.md; segment=2; verify=pasa\n");
  });
});

describe("encadenar: el sello se verifica antes de cada tramo siguiente (A5)", () => {
  test("si el plan cambia tras el tramo 1, el tramo 2 no arranca: PAUSED, exit 1, partial y segment: 2", () => {
    const raiz = raizNueva("sello-cambiado");
    const r = correr(raiz, { sellado: true, toca: true });
    assert.equal(r.status, 1, r.stderr + r.stdout);
    assert.match(r.stdout, /^PAUSED: /);
    assert.equal(r.builders.length, 1);
    assert.equal(r.revisiones, 0);
    assert.equal(r.verificaciones, 0);
    assert.match(r.plan, /^status: partial$/m);
    assert.match(r.plan, /^segment: 2$/m);
  });
});

describe("encadenar: --paso 3 vale solo para el tramo pedido (paso 0 en el siguiente)", () => {
  test("con la escalera agotada en el tramo 1, el tramo 1 usa el nivel superior y el tramo 2 el normal con paso 0", () => {
    const raiz = raizNueva("paso-tres");
    const r = correr(raiz, {
      args: ["--paso", "3"],
      antes: (dirRaiz) => {
        const registro = { plan: PLAN_REL, tramo: 1, resultado: "PAUSED", clase: "tarea", relanzamientos: 1, paso: 2, fecha: "2026-12-01T00:00:00.000Z" };
        writeFileSync(join(dirRaiz, CARPETA, "runs.jsonl"), `${JSON.stringify(registro)}\n`);
      },
    });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.equal(r.stdout, "DONE: plan=changes/encadenar/plan.md; segment=2; verify=pasa\n");
    assert.deepEqual(r.niveles, ["superior", "normal"]);
    const intentos = readFileSync(join(raiz, CARPETA, "runs.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.resultado === "DONE");
    assert.equal(intentos.find((x) => x.tramo === 1)?.paso, 3);
    assert.equal(intentos.find((x) => x.tramo === 2)?.paso, 0);
  });
});
