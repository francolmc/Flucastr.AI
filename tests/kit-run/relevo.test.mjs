// Relevo entre tramos (A1, A2): informe por tramo desde runs.jsonl, archivos del tramo y prompt del tramo siguiente.
// Pruebas puras de tools/run/relevo.mjs y una corrida real de kit-run con builder falso. Sin red ni CLIs reales;
// los temporales se borran al salir, también si una prueba falla.
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { anteponerInforme, archivosCambiados, construirRelevo, escribirRelevo, fotoDelArbol, notaDelRetorno } from "../../tools/run/relevo.mjs";

const KIT_RUNTIME = fileURLToPath(new URL("../../runtime/kit-run.mjs", import.meta.url));
const PLAN_REL = "changes/prueba/plan.md";
const CABECERA = `#!${process.execPath}\n`;

const PLAN_UNO = "---\nstatus: approved\nsegment: 1\n---\n# Plan\n\n### Segment 1 — Story: uno\n";
const PLAN_DOS = `${PLAN_UNO}\n### Segment 2 — Story: dos\n`;

// Intento de runs.jsonl con los campos que lee el relevo; cada prueba sobreescribe lo que necesita.
const intento = (extra) => ({ plan: PLAN_REL, tramo: 1, resultado: "DONE", nota: null, archivos: [], puerta_a: [], motivo_relanzamiento: null, senal: null, ...extra });

describe("estados, nota y archivos del relevo (A1)", () => {
  test("estados DONE, PAUSED, INTERRUMPIDO e INVALIDO; el último intento del tramo manda", () => {
    const runs = [
      intento({ tramo: 1, resultado: "devuelto" }),
      intento({ tramo: 1, resultado: "DONE", nota: "tramo uno listo; D-01 aplicado", terminacion: { resultado: "DONE" } }),
      intento({ tramo: 2, resultado: "PAUSED", nota: "falta un dato; D-02", terminacion: { resultado: "PAUSED", motivo: "access" } }),
      intento({ tramo: 3, resultado: "PAUSED", terminacion: { resultado: "INTERRUMPIDO", motivo: "access" } }),
      intento({ tramo: 4, resultado: "PAUSED", terminacion: { resultado: "INVALIDO", motivo: "access" } }),
      intento({ tramo: 5, resultado: "DONE", terminacion: { resultado: "DONE" } }),
      intento({ tramo: 5, resultado: "PAUSED", terminacion: { resultado: "PAUSED", motivo: "verify" } }),
    ];
    const texto = construirRelevo(runs, PLAN_UNO);
    assert.match(texto, /^Tramo 1: done$/m);
    assert.match(texto, /^Entregado: tramo uno listo; D-01 aplicado$/m);
    assert.match(texto, /^Decisiones: D-01$/m);
    assert.match(texto, /^Tramo 2: blocked$/m);
    assert.match(texto, /^Entregado: falta un dato; D-02$/m);
    assert.match(texto, /^Decisiones: D-02$/m);
    assert.match(texto, /^Tramo 3: interrumpido$/m);
    assert.match(texto, /^Tramo 4: invalido$/m);
    assert.match(texto, /^Tramo 5: blocked$/m);
  });

  test("archivos: editado otra vez, borrado y nuevo se listan; sin tocar y sin commit no (A1)", () => {
    // a.js ya estaba modificado y se editó otra vez; c.js se borró; d.js es nuevo; b.js no se tocó (mismo contenido).
    const antes = new Map([["a.js", "h1"], ["b.js", "h2"], ["c.js", "h3"]]);
    const despues = new Map([["a.js", "h9"], ["b.js", "h2"], ["c.js", null], ["d.js", "h4"]]);
    assert.deepEqual(archivosCambiados(antes, despues), ["a.js", "c.js", "d.js"]);
  });

  test("archivos: más de 10 se listan 10 y «y N más» (A1)", () => {
    const archivos = Array.from({ length: 12 }, (_, i) => `f${String(i + 1).padStart(2, "0")}.js`);
    const texto = construirRelevo([intento({ tramo: 1, resultado: "DONE", archivos, terminacion: { resultado: "DONE" } })], PLAN_UNO);
    assert.match(texto, /^Archivos: f01\.js, f02\.js, .*, f10\.js y 2 más$/m);
    assert.doesNotMatch(texto, /f11\.js/);
  });

  test("nota: JSON de una línea da la nota (máx. 300); formato antiguo sin nota (A1)", () => {
    const json = JSON.stringify({ ticket: PLAN_REL, status: "done", reason: null, note: "x".repeat(400) });
    assert.equal(notaDelRetorno(`${json}\n`).length, 300);
    assert.equal(notaDelRetorno("DONE: plan=changes/prueba/plan.md; verify=pasa\n"), null);
    assert.equal(notaDelRetorno(""), null);
    const sinNota = construirRelevo([intento({ tramo: 1, resultado: "DONE", terminacion: { resultado: "DONE" } })], PLAN_UNO);
    assert.match(sinNota, /^Entregado: sin nota$/m);
  });

  test("siguiente: tramo N+1 si el plan lo tiene, ninguno si no, y el motivo en una pausa (A1)", () => {
    const hecho = [intento({ tramo: 1, resultado: "DONE", terminacion: { resultado: "DONE" } })];
    assert.match(construirRelevo(hecho, PLAN_DOS), /^Siguiente: tramo 2$/m);
    assert.match(construirRelevo(hecho, PLAN_UNO), /^Siguiente: ninguno$/m);
    const pausa = [intento({ tramo: 1, resultado: "PAUSED", terminacion: { resultado: "PAUSED", motivo: "verify" } })];
    assert.match(construirRelevo(pausa, PLAN_DOS), /^Siguiente: verify$/m);
  });

  test("runs.jsonl con una línea corrupta: el informe sale igual (A1)", () => {
    const dir = mkdtempSync(join(tmpdir(), "relevo-corrupto-"));
    try {
      const plan = join(dir, "plan.md");
      writeFileSync(plan, PLAN_UNO);
      const buena = JSON.stringify(intento({ tramo: 1, resultado: "DONE", terminacion: { resultado: "DONE" } }));
      writeFileSync(join(dir, "runs.jsonl"), `${buena}\n{"plan": "changes/x/pl\n`);
      escribirRelevo(plan, PLAN_UNO);
      assert.match(readFileSync(join(dir, "relevo.md"), "utf8"), /^Tramo 1: done$/m);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("fotoDelArbol: lista lo nuevo y no lista changes/ (A1)", () => {
    const repo = mkdtempSync(join(tmpdir(), "relevo-foto-"));
    try {
      spawnSyncSeguro("git", ["init", "-q"], { cwd: repo, encoding: "utf8" });
      writeFileSync(join(repo, "nuevo.txt"), "x\n");
      mkdirSync(join(repo, "changes"));
      writeFileSync(join(repo, "changes", "plan.md"), "y\n");
      const foto = fotoDelArbol(repo);
      assert.ok(foto.has("nuevo.txt"));
      assert.equal(foto.has("changes/plan.md"), false);
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

describe("prompt del tramo siguiente (A2)", () => {
  test("sin informe el prompt no cambia; con informe va delante del contrato", () => {
    assert.equal(anteponerInforme("PROMPT", ""), "PROMPT");
    assert.equal(anteponerInforme("PROMPT", null), "PROMPT");
    assert.match(anteponerInforme("PROMPT", "Tramo 1: done"), /Tramo 1: done[\s\S]*PROMPT$/);
  });
});

// Corrida real de kit-run: builder, verificación y revisor falsos (como tests/kit-run/retorno-invalido.test.mjs).
const dir = mkdtempSync(join(tmpdir(), "kit-run-relevo-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const bin = join(dir, "bin");
mkdirSync(bin);

// Builder falso: anota el prompt, crea RI_ARCHIVO, marca el plan done y devuelve el JSON con RI_NOTA.
const BUILDER = `${CABECERA}
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const prompt = readFileSync(0, "utf8");
appendFileSync(process.env.RI_LOG, JSON.stringify({ prompt }) + "\\n");
const planPath = join(process.cwd(), "${PLAN_REL}");
// Marca su paso y anota su evidencia, como haría el builder real; el puerta vuelve a correr el comando.
let texto = readFileSync(planPath, "utf8").replace(/^status: .*$/m, "status: done");
texto = texto.replace("- [ ] crear " + process.env.RI_ARCHIVO + ".", "- [x] crear " + process.env.RI_ARCHIVO + ".");
texto += process.env.RI_ID + ":\\n$ " + process.env.RI_CHEQUEO + "\\nexit 0\\n";
writeFileSync(planPath, texto);
writeFileSync(join(process.cwd(), process.env.RI_ARCHIVO), "hecho\\n");
console.log(JSON.stringify({ ticket: "${PLAN_REL}", status: "done", reason: null, note: process.env.RI_NOTA }));
`;
const VERIFICACION = `${CABECERA}console.log("verify: ok");\n`;
const REVISOR = `${CABECERA}console.log(JSON.stringify({ veredicto: "APPROVED", defectos: [], menores: [] }));\n`;
for (const [nombre, cuerpo] of Object.entries({ "builder.mjs": BUILDER, "verify.mjs": VERIFICACION, "revisor.mjs": REVISOR })) {
  writeFileSync(join(bin, nombre), cuerpo);
  chmodSync(join(bin, nombre), 0o755);
}

// Plan de dos tramos; cada uno crea su archivo y su criterio A# lo comprueba.
const chequeo = archivo => `node -e "process.exit(require('fs').existsSync('${archivo}')?0:1)"`;
const planKit = segmento => `---
status: approved
branch: feature/prueba
base: main
repos: [.]
executor: builder
segment: ${segmento}
---
# Prueba de relevo

## Scope
- \`a.txt\`
- \`b.txt\`
Scope ampliable para registros del cambio: \`changes/prueba/decisions.md\`, \`changes/prueba/notes.md\`, \`changes/prueba/progress.jsonl\`, \`changes/prueba/progress-resumen.md\`, \`changes/prueba/runs.jsonl\`

## Steps
### Segment 1 — Story: primer tramo
Acceptance:
- A1: a.txt existe; check with \`${chequeo("a.txt")}\`; expect exit 0.
TODO:
- [ ] crear a.txt. Check: \`${chequeo("a.txt")}\`; expect exit 0.

### Segment 2 — Story: segundo tramo
Acceptance:
- A1: b.txt existe; check with \`${chequeo("b.txt")}\`; expect exit 0.
TODO:
- [ ] crear b.txt. Check: \`${chequeo("b.txt")}\`; expect exit 0.

## Verification
\`./verify\`

## Evidence
`;

function correr(raiz, { segmento, archivo, nota, nombre }) {
  mkdirSync(join(raiz, "changes/prueba"), { recursive: true });
  // Con tickets/ junto al plan la puerta exige solo el ticket del tramo (A1 de cada uno), como en una corrida real.
  mkdirSync(join(raiz, "changes/prueba/tickets"), { recursive: true });
  writeFileSync(join(raiz, `changes/prueba/tickets/ticket-${segmento}.md`), `# Ticket\n\n## Acceptance\n- \`${chequeo(archivo)}\`; expect exit 0.\n`);
  writeFileSync(join(raiz, PLAN_REL), planKit(segmento));
  const log = join(dir, `${nombre}.log`);
  writeFileSync(log, "");
  const entorno = {
    ...process.env,
    KIT_PROGRESO: "0",
    KIT_RUN_BUILDER: join(bin, "builder.mjs"),
    KIT_RUN_REVIEWER: join(bin, "revisor.mjs"),
    KIT_RUN_VERIFY: join(bin, "verify.mjs"),
    RI_LOG: log,
    RI_ARCHIVO: archivo,
    RI_NOTA: nota,
    RI_ID: "A1",
    RI_CHEQUEO: chequeo(archivo),
  };
  delete entorno.FLUCASTR_MODELOS;
  const r = spawnSyncSeguro(process.execPath, [KIT_RUNTIME, PLAN_REL, "--root", raiz], { encoding: "utf8", env: entorno, timeout: 120000 });
  const prompts = readFileSync(log, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l).prompt);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, prompts };
}

describe("kit run con dos tramos (A1, A2)", () => {
  test("el tramo 1 deja relevo.md y registra nota y archivos; el tramo 2 recibe ese informe", () => {
    const raiz = join(dir, "cadena");
    mkdirSync(raiz);
    spawnSyncSeguro("git", ["init", "-q"], { cwd: raiz, encoding: "utf8" });

    const uno = correr(raiz, { segmento: 1, archivo: "a.txt", nota: "tramo uno listo; D-01 aplicado", nombre: "uno" });
    assert.equal(uno.status, 0, uno.stderr + uno.stdout);
    assert.equal(uno.stdout, "DONE: plan=changes/prueba/plan.md; segment=1; verify=pasa\n");
    const registro = readFileSync(join(raiz, "changes/prueba/runs.jsonl"), "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
    assert.equal(registro.at(-1).nota, "tramo uno listo; D-01 aplicado");
    assert.deepEqual(registro.at(-1).archivos, ["a.txt"]);
    const informe = readFileSync(join(raiz, "changes/prueba/relevo.md"), "utf8");
    assert.match(informe, /^Tramo 1: done$/m);
    assert.match(informe, /^Archivos: a\.txt$/m);
    assert.match(informe, /^Siguiente: tramo 2$/m);
    assert.doesNotMatch(uno.prompts[0], /Tramo 1: done/);

    const dos = correr(raiz, { segmento: 2, archivo: "b.txt", nota: "tramo dos listo; D-02", nombre: "dos" });
    assert.equal(dos.status, 0, dos.stderr + dos.stdout);
    assert.match(dos.prompts[0], /Tramo 1: done/);
    assert.equal(existsSync(join(raiz, "b.txt")), true);
  });
});
