#!/usr/bin/env node
// Pruebas de kit-close (A1–A5): casillas, evidencia por paso, A# con corrida, status y «no escribe».
// Fixtures de plan en un directorio temporal bajo $TMPDIR; nada se escribe en el repo.
// Uso: node tests/kit-close/run.mjs
import { after, describe, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSyncSeguro, execFileSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { revisarCierre } from "../../tools/check/cierre.mjs";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CLI = resolve(RAIZ, "scripts", "kit-close.mjs");
const temporales = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "kit-close-"));
after(() => rmSync(temporales, { recursive: true, force: true }));

const PASOS_COMPLETOS = [
  "- [x] Crear `tools/a.mjs`. Check: `node --test tests/a.test.mjs`; expect exit 0 (A1).",
  "- [x] Crear `tools/b.mjs`. Check: `node tests/b.mjs`; expect exit 0 (A2).",
];
const CRITERIOS = "- A1: la cosa A funciona.\n- A2: la cosa B funciona.";
const EVIDENCIA_COMPLETA = [
  "Paso 1 (A1):",
  "$ node --test tests/a.test.mjs",
  "ℹ pass 3",
  "exit 0",
  "",
  "Paso 2 (A2):",
  "$ node tests/b.mjs",
  "exit 0",
].join("\n");

// Plan de prueba. `evidencia: null` omite la sección Evidence; `notas` vacío deja Notes sin contenido.
function plan({
  status = "done",
  segment,
  pasos = PASOS_COMPLETOS,
  criterios = CRITERIOS,
  evidencia = EVIDENCIA_COMPLETA,
  notas = "- Sin novedades.",
} = {}) {
  const fm = [
    "---",
    `status: ${status}`,
    "branch: feature/prueba",
    "base: main",
    "repos: [.]",
    "executor: builder",
    ...(segment !== undefined ? [`segment: ${segment}`] : []),
    "type: code",
    "---",
  ].join("\n");
  const partes = [
    `${fm}\n# Plan de prueba\n`,
    "## Goal\nPrueba.\n",
    `## Steps\n${pasos.join("\n")}\n`,
    `## Acceptance\n${criterios}\n`,
  ];
  if (evidencia !== null) partes.push(`## Evidence\n${evidencia}\n`);
  partes.push(`## Notes\n${notas}\n`);
  return partes.join("\n");
}

let contador = 0;
// Escribe plan.md (y tramos si se pasan) en un directorio nuevo y devuelve la ruta del plan.
function escribirPlan(texto, tramos = {}) {
  const dir = join(temporales, `caso-${contador++}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "plan.md"), texto);
  for (const [n, t] of Object.entries(tramos)) writeFileSync(join(dir, `tramo-${n}.md`), t);
  return join(dir, "plan.md");
}

function cli(planPath, args = []) {
  const r = spawnSyncSeguro(process.execPath, [CLI, planPath, ...args], { encoding: "utf8" });
  return { codigo: r.status, salida: r.stdout, error: r.stderr };
}

function hay(informe, nivel, re) {
  return informe.filas.some(f => f.nivel === nivel && (re.test(f.mensaje) || re.test(f.elemento ?? "")));
}

// Conteo de pendientes que da el awk canónico sobre plan.md y los tramos indicados.
function awkPendientes(planPath, tramosPaths) {
  const salida = execFileSyncSeguro("awk", ['/^- \\[ \\]/ {n++} END {print n+0}', planPath, ...tramosPaths], {
    encoding: "utf8",
  });
  return Number(salida.trim());
}

describe("A1: casillas pendientes", () => {
  test("pendientes dan error con el conteo", () => {
    const texto = plan({
      status: "in progress",
      pasos: [...PASOS_COMPLETOS, "- [ ] Pendiente uno. Check: `node x.mjs`", "- [ ] Pendiente dos."],
    });
    const inf = revisarCierre(texto, [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /2 casillas pendientes/));
    assert.equal(inf.codigo, 1);
  });

  test("el conteo coincide con el awk canónico sobre el mismo fixture en disco", () => {
    const texto = plan({
      status: "partial",
      pasos: [...PASOS_COMPLETOS, "- [ ] Pendiente uno.", "- [ ] Pendiente dos.", "- [ ] Pendiente tres."],
    });
    const tramo1 = "## Steps\n- [ ] Tramo uno pendiente. Check: `node tests/t.mjs`\n";
    const tramo2 = "## Steps\n- [ ] Tramo dos pendiente. Check: `node tests/t.mjs`\n";
    const planPath = escribirPlan(texto, { 1: tramo1, 2: tramo2 });
    const dir = dirname(planPath);
    const archivos = readdirSync(dir).filter(f => /^tramo-\d+\.md$/.test(f)).map(f => join(dir, f));
    const esperado = awkPendientes(planPath, archivos);
    assert.equal(esperado, 5);

    const r = cli(planPath, ["--resultado", "PAUSED", "--json"]);
    const informe = JSON.parse(r.salida);
    const fila = informe.filas.find(f => f.nivel === "error" && f.elemento === "casillas");
    assert.ok(fila, "debe haber una fila de casillas");
    assert.equal(Number(fila.mensaje.match(/^(\d+) casillas/)[1]), esperado);
  });

  test("con segment, solo cuentan los tramos N ≤ segment", () => {
    const texto = plan({ status: "in progress", segment: 1, pasos: [...PASOS_COMPLETOS, "- [ ] En el plan."] });
    const tramos = [
      { n: 1, texto: "## Steps\n- [ ] Del tramo 1.\n" },
      { n: 2, texto: "## Steps\n- [ ] Del tramo 2, fuera de segment.\n" },
    ];
    const inf = revisarCierre(texto, tramos, { resultado: "DONE" });
    assert.ok(hay(inf, "error", /2 casillas pendientes/));
  });
});

describe("A2: paso marcado con evidencia", () => {
  test("paso [x] sin $ <cmd> en Evidence da error con el paso", () => {
    const texto = plan({
      pasos: [...PASOS_COMPLETOS, "- [x] Paso sin evidencia. Check: `node tests/c.mjs`; expect exit 0 (A1)."],
    });
    const inf = revisarCierre(texto, [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /paso marcado sin evidencia: `node tests\/c\.mjs`/));
    assert.equal(inf.codigo, 1);
  });

  test("formato antiguo «evidencia:» sin $ no cuenta como evidencia", () => {
    const antigua = [
      "Paso 1 (A1):",
      "evidencia: node --test tests/a.test.mjs pasa",
      "Paso 2 (A2):",
      "evidencia: node tests/b.mjs pasa",
    ].join("\n");
    const inf = revisarCierre(plan({ evidencia: antigua }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /paso marcado sin evidencia/));
    assert.equal(inf.codigo, 1);
  });

  test("$ <cmd> sin exit N da error", () => {
    const sinExit = EVIDENCIA_COMPLETA.replace("exit 0\n\nPaso 2", "\nPaso 2");
    const inf = revisarCierre(plan({ evidencia: sinExit }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /sin exit N/));
  });

  test("exit distinto de 0 es aviso, no error", () => {
    const conExit1 = EVIDENCIA_COMPLETA.replace("$ node tests/b.mjs\nexit 0", "$ node tests/b.mjs\nexit 1");
    const inf = revisarCierre(plan({ evidencia: conExit1 }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "aviso", /exit 1/));
    assert.ok(!hay(inf, "error", /paso/));
  });

  test("una corrida posterior sin exit N no oculta la anterior con exit 0", () => {
    const evidencia = [
      "Paso 1 (A1):",
      "$ node --test tests/a.test.mjs",
      "exit 0",
      "",
      "Paso 2 (A2):",
      "$ node tests/b.mjs",
      "exit 0",
      "",
      "Paso 1 (A1), nueva corrida:",
      "$ node --test tests/a.test.mjs; echo \"x exit $?\"",
      "ℹ pass 3",
    ].join("\n");
    const inf = revisarCierre(plan({ evidencia }), [], { resultado: "DONE" });
    assert.ok(!hay(inf, "error", /sin exit N/));
    assert.ok(hay(inf, "ok", /paso: Crear `tools\/a\.mjs`/));
    assert.equal(inf.codigo, 0);
  });

  test("sensibilidad: si ninguna corrida del comando tiene exit N, da error", () => {
    const evidencia = [
      "Paso 1 (A1):",
      "$ node --test tests/a.test.mjs; echo \"x exit $?\"",
      "ℹ pass 3",
      "",
      "Paso 2 (A2):",
      "$ node tests/b.mjs",
      "exit 0",
    ].join("\n");
    const inf = revisarCierre(plan({ evidencia }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /paso sin exit N tras `\$ node --test tests\/a\.test\.mjs`/));
    assert.equal(inf.codigo, 1);
  });
});

describe("A3: criterios A# con corrida", () => {
  test("A# sin corrida da error con el A#", () => {
    const texto = plan({ criterios: `${CRITERIOS}\n- A3: la cosa C funciona.` });
    const inf = revisarCierre(texto, [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /A3 sin corrida/));
    assert.equal(inf.codigo, 1);
  });

  test("un rango «A1–A3» con exit cubre A3", () => {
    const evidencia = [
      "Paso 1 (A1–A3):",
      "$ node --test tests/a.test.mjs",
      "exit 0",
      "",
      "Paso 2 (A2):",
      "$ node tests/b.mjs",
      "exit 0",
    ].join("\n");
    const texto = plan({ criterios: `${CRITERIOS}\n- A3: la cosa C funciona.`, evidencia });
    const inf = revisarCierre(texto, [], { resultado: "DONE" });
    assert.ok(!hay(inf, "error", /A3/));
  });
});

describe("A4: status frente al resultado del builder", () => {
  test("DONE con status in progress da error", () => {
    const inf = revisarCierre(plan({ status: "in progress" }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /el builder devolvió DONE/));
    assert.equal(inf.codigo, 1);
  });

  test("modo puerta ticket acepta DONE con status approved sin cambiar el plan", () => {
    const texto = plan({ status: "approved", pasos: [] });
    const estado = { version: 1, tramos: { 1: { estado: "hecho", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: null };
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.ok(hay(inf, "ok", /approved válido para DONE en modo puerta ticket/));
    assert.equal(inf.codigo, 0);
    assert.match(texto, /^---\nstatus: approved\n/m, "la validación no simula ni persiste done");
  });

  test("sin modo puerta ticket, DONE con status approved sigue dando error", () => {
    const inf = revisarCierre(plan({ status: "approved" }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /el builder devolvió DONE/));
    assert.equal(inf.codigo, 1);
  });

  test("modo puerta ticket undefined por defecto y false conservan el cierre original", () => {
    for (const opciones of [{ resultado: "DONE" }, { resultado: "DONE", modoPuertaTicket: undefined }, { resultado: "DONE", modoPuertaTicket: false }]) {
      const inf = revisarCierre(plan({ status: "approved" }), [], opciones);
      assert.ok(hay(inf, "error", /el builder devolvió DONE/));
      assert.equal(inf.codigo, 1);
    }
  });

  test("modo puerta ticket rechaza valores truthy y falsy no booleanos", () => {
    for (const modoPuertaTicket of ["ticket", 1, [], {}, "", 0, null]) {
      assert.throws(
        () => revisarCierre(plan({ status: "approved" }), [], { resultado: "DONE", modoPuertaTicket }),
        /modoPuertaTicket debe ser booleano/,
        `modo inválido ${String(modoPuertaTicket)}`,
      );
    }
  });

  test("modo puerta ticket no acepta estados previos distintos de approved o done", () => {
    for (const status of ["draft", "in progress", "partial", "cerrado"]) {
      const inf = revisarCierre(plan({ status }), [], { resultado: "DONE", modoPuertaTicket: true });
      assert.equal(inf.codigo, 1, `status ${status} no debe cerrar`);
      assert.ok(hay(inf, "error", /el builder devolvió DONE|status no reconocido/));
    }
  });

  test("PAUSED no se acepta como DONE en modo puerta ticket", () => {
    const inf = revisarCierre(plan({ status: "approved" }), [], { resultado: "PAUSED", modoPuertaTicket: true });
    assert.equal(inf.codigo, 1);
    assert.ok(hay(inf, "error", /el builder devolvió PAUSED/));
  });

  test("PAUSED con status done da error", () => {
    const inf = revisarCierre(plan({ status: "done" }), [], { resultado: "PAUSED" });
    assert.ok(hay(inf, "error", /el builder devolvió PAUSED/));
    assert.equal(inf.codigo, 1);
  });

  test("status draft o approved con casillas marcadas da error", () => {
    const inf = revisarCierre(plan({ status: "approved" }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /approved con 2 casillas marcadas/));
  });

  test("status no reconocido da error", () => {
    const inf = revisarCierre(plan({ status: "cerrado" }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /status no reconocido/));
  });

  test("sin resultado da no_verificable en la coherencia y exit 3", () => {
    const inf = revisarCierre(plan({ status: "done" }));
    assert.ok(hay(inf, "no_verificable", /coherencia no verificable/));
    assert.equal(inf.codigo, 3);
  });

  test("PAUSED con status partial y nota de reanudación es coherente", () => {
    const texto = plan({
      status: "partial",
      pasos: [PASOS_COMPLETOS[0], "- [ ] Paso dos pendiente. Check: `node tests/b.mjs`"],
      notas: "- Blocked: falta la fixture b. Reanudar en el paso 2.",
    });
    const inf = revisarCierre(texto, [], { resultado: "PAUSED" });
    assert.ok(hay(inf, "ok", /PAUSED con nota de reanudación/));
    assert.ok(!hay(inf, "error", /status/));
  });

  test("PAUSED sin nota en Notes da error", () => {
    const texto = plan({ status: "partial", notas: "" });
    const inf = revisarCierre(texto, [], { resultado: "PAUSED" });
    assert.ok(hay(inf, "error", /sin nota de reanudación/));
  });
});

describe("A5: plan completo y no escribe", () => {
  test("plan completo con DONE da exit 0 y sin errores", () => {
    const inf = revisarCierre(plan(), [], { resultado: "DONE" });
    assert.equal(inf.resumen.error, 0);
    assert.equal(inf.codigo, 0);
  });

  test("CLI sobre el plan completo sale con 0 y no escribe nada", () => {
    const planPath = escribirPlan(plan());
    const dir = dirname(planPath);
    const antes = createHash("sha256").update(readFileSync(planPath)).digest("hex");
    const listaAntes = readdirSync(dir).sort().join(",");

    const r = cli(planPath, ["--resultado", "DONE"]);
    assert.equal(r.codigo, 0, r.error);
    assert.match(r.salida, /codigo: 0/);

    const despues = createHash("sha256").update(readFileSync(planPath)).digest("hex");
    assert.equal(despues, antes, "el plan debe quedar byte a byte igual");
    assert.equal(readdirSync(dir).sort().join(","), listaAntes);
  });

  test("sensibilidad: un [x] sin evidencia en el caso completo pasa a error", () => {
    const mutado = plan({
      pasos: [...PASOS_COMPLETOS, "- [x] Paso marcado sin evidencia. Check: `node tests/d.mjs`; expect exit 0 (A2)."],
    });
    const inf = revisarCierre(mutado, [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /paso marcado sin evidencia: `node tests\/d\.mjs`/));
    assert.equal(inf.codigo, 1);
  });
});

describe("casos de no verificable", () => {
  test("plan sin Evidence parseable da no_verificable y exit 3", () => {
    const inf = revisarCierre(plan({ evidencia: null }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "no_verificable", /sin sección Evidence/));
    assert.equal(inf.codigo, 3);
  });

  test("plan sin casillas da no_verificable y exit 3", () => {
    const inf = revisarCierre(plan({ pasos: [] }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "no_verificable", /sin casillas/));
    assert.equal(inf.codigo, 3);
  });
});

describe("formato: etiqueta antes de $ y plan v1 sin status:", () => {
  test("«etiqueta: $ cmd» cuenta como evidencia con exit 0", () => {
    const evidencia = [
      "Paso 1 (A1):",
      "solo-lee: $ node --test tests/a.test.mjs",
      "exit 0",
      "",
      "Paso 2 (A2):",
      "solo-lee: $ node tests/b.mjs",
      "exit 0",
    ].join("\n");
    const inf = revisarCierre(plan({ evidencia }), [], { resultado: "DONE" });
    const pasosOk = inf.filas.filter(f => f.nivel === "ok" && f.elemento.startsWith("paso:"));
    assert.equal(pasosOk.length, 2);
    assert.ok(!hay(inf, "error", /paso marcado sin evidencia/));
    assert.equal(inf.codigo, 0);
  });

  test("sensibilidad: la etiqueta no oculta un comando distinto al del Check", () => {
    const evidencia = [
      "Paso 1 (A1):",
      "solo-lee: $ node otra-cosa.mjs",
      "exit 0",
      "",
      "Paso 2 (A2):",
      "solo-lee: $ node tests/b.mjs",
      "exit 0",
    ].join("\n");
    const inf = revisarCierre(plan({ evidencia }), [], { resultado: "DONE" });
    assert.ok(hay(inf, "error", /paso marcado sin evidencia: `node --test tests\/a\.test\.mjs`/));
    assert.equal(inf.codigo, 1);
  });

  test("plan v1 sin status: da no_verificable global y exit 3", () => {
    const v1 = plan().replace("status: done\n", "");
    const inf = revisarCierre(v1, [], { resultado: "DONE" });
    assert.equal(inf.filas.length, 1);
    assert.equal(inf.filas[0].nivel, "no_verificable");
    assert.equal(inf.codigo, 3);
    const r = cli(escribirPlan(v1), ["--resultado", "DONE"]);
    assert.equal(r.codigo, 3);
  });

  test("sensibilidad: el mismo plan con status: done no se trata como v1", () => {
    const inf = revisarCierre(plan(), [], { resultado: "DONE" });
    assert.ok(!hay(inf, "no_verificable", /formato v1/));
  });
});

describe("DONE marca solo el segmento indicado", () => {
  test("A1 continuación: plan sin tramos marca todos los TODO de Steps sin --segment", () => {
    const texto = plan({
      status: "done",
      pasos: ["TODO:", "- [ ] paso uno. Check: `node tests/uno.mjs`", "- [ ] paso dos. Check: `node tests/dos.mjs`"],
      criterios: "- A1: [ ] criterio Acceptance intacto.",
      notas: "- [ ] decisión intacta.",
    });
    const planPath = escribirPlan(texto);
    const esperado = texto.replaceAll("- [ ] paso", "- [x] paso");
    cli(planPath, ["--resultado", "DONE"]);
    assert.equal(readFileSync(planPath, "utf8"), esperado);
  });

  test("A2 continuación: solo cambian las dos líneas TODO con y sin tramos", () => {
    for (const segmentado of [true, false]) {
      const pasos = [
        ...(segmentado ? ["### Segment 1 — Story: primera"] : []),
        "Acceptance:", "- [ ] criterio del tramo.",
        "TODO:", "- [ ] paso 1.", "- [ ] paso 2.",
        "Segment verification:",
        ...(segmentado ? ["### Segment 2 — Story: segunda", "TODO:", "- [ ] paso 3."] : []),
      ];
      const texto = plan({ status: "done", segment: segmentado ? 1 : undefined, pasos, criterios: "- [ ] criterio global." })
        .replace("## Acceptance", "## Decisions\n- [ ] decisión.\n\n## Acceptance");
      const planPath = escribirPlan(texto);
      cli(planPath, ["--resultado", "DONE", ...(segmentado ? ["--segment", "1"] : [])]);
      const antes = texto.split("\n");
      const despues = readFileSync(planPath, "utf8").split("\n");
      const diff = antes.flatMap((linea, i) => linea === despues[i] ? [] : [{ antes: linea, despues: despues[i] }]);
      assert.deepEqual(diff, [
        { antes: "- [ ] paso 1.", despues: "- [x] paso 1." },
        { antes: "- [ ] paso 2.", despues: "- [x] paso 2." },
      ]);
      for (const linea of ["- [ ] criterio del tramo.", "- [ ] decisión.", "- [ ] criterio global."]) assert.ok(despues.includes(linea));
    }
  });

  const segmentos = [
    "### Segment 1 — Story: primero",
    "TODO:",
    "- [ ] uno. Check: `node tests/a.mjs`",
    "- [ ] dos. Check: `node tests/b.mjs`",
    "- [ ] tres. Check: `node tests/c.mjs`",
    "### Segment 2 — Story: segundo",
    "TODO:",
    "- [ ] cuatro. Check: `node tests/d.mjs`",
    "- [ ] cinco. Check: `node tests/e.mjs`",
    "- [ ] seis. Check: `node tests/f.mjs`",
  ];

  test("DONE de segmento 1 marca solo sus tres TODO; plan completo e idempotencia", () => {
    const texto = plan({
      status: "done",
      segment: 1,
      pasos: segmentos,
      criterios: "- A1: [ ] criterio Acceptance intacto.",
      notas: "- Sin novedades.",
    }).replace("## Acceptance", "## Decisions\n- [ ] decisión ya registrada; intacta.\n\n## Acceptance");
    const planPath = escribirPlan(texto);
    const esperado = texto.replace("- [ ] uno", "- [x] uno").replace("- [ ] dos", "- [x] dos").replace("- [ ] tres", "- [x] tres");
    const primera = cli(planPath, ["--resultado", "DONE", "--segment", "1"]);
    assert.equal(readFileSync(planPath, "utf8"), esperado);
    assert.ok(esperado.includes("## Acceptance\n- A1: [ ] criterio Acceptance intacto."));
    assert.ok(esperado.includes("## Decisions\n- [ ] decisión ya registrada; intacta."));
    const despuesPrimera = readFileSync(planPath, "utf8");
    cli(planPath, ["--resultado", "DONE", "--segment", "1"]);
    assert.equal(readFileSync(planPath, "utf8"), despuesPrimera);
    assert.match(primera.salida, /DONE/);
  });

  test("sin --segment, DONE no modifica el plan", () => {
    const planPath = escribirPlan(plan({ status: "done", segment: 1, pasos: segmentos }));
    const antes = createHash("sha256").update(readFileSync(planPath)).digest("hex");
    cli(planPath, ["--resultado", "DONE"]);
    assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), antes);
  });

  test("PAUSED no modifica el plan", () => {
    const planPath = escribirPlan(plan({ status: "partial", segment: 1, pasos: segmentos, notas: "- Blocked: seguir luego." }));
    const antes = createHash("sha256").update(readFileSync(planPath)).digest("hex");
    cli(planPath, ["--resultado", "PAUSED", "--segment", "1"]);
    assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), antes);
  });

  test("INVALIDO, INTERRUMPIDO y resultados desconocidos salen sin modificar", () => {
    for (const resultado of ["INVALIDO", "INTERRUMPIDO", "QUIZA"]) {
      const planPath = escribirPlan(plan({ status: "done", segment: 1, pasos: segmentos }));
      const antes = createHash("sha256").update(readFileSync(planPath)).digest("hex");
      assert.equal(cli(planPath, ["--resultado", resultado, "--segment", "1"]).codigo, 2);
      assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), antes);
    }
  });

  test("marca solo el archivo tramo-N correspondiente si los pasos están fuera del plan", () => {
    const pasosTramo = "## Steps\nTODO:\n- [ ] uno\n- [ ] dos\n- [ ] tres\n";
    const planPath = escribirPlan(plan({ status: "done", segment: 1 }), { 1: pasosTramo, 2: pasosTramo });
    const antesPlan = readFileSync(planPath, "utf8");
    cli(planPath, ["--resultado", "DONE", "--segment", "1"]);
    assert.equal(readFileSync(planPath, "utf8"), antesPlan);
    assert.equal(readFileSync(join(dirname(planPath), "tramo-1.md"), "utf8"), pasosTramo.replaceAll("- [ ]", "- [x]"));
    assert.equal(readFileSync(join(dirname(planPath), "tramo-2.md"), "utf8"), pasosTramo);
  });

  test("plan sin encabezados de tramos marca solo TODO de Steps", () => {
    const texto = plan({
      status: "done",
      pasos: ["TODO:", "- [ ] paso único. Check: `node tests/unico.mjs`"],
      criterios: "- A1: [ ] criterio fuera de Steps.",
      notas: "- [ ] decisión fuera de Steps.",
    });
    const planPath = escribirPlan(texto);
    const esperado = texto.replace("- [ ] paso único", "- [x] paso único");
    cli(planPath, ["--resultado", "DONE", "--segment", "1"]);
    assert.equal(readFileSync(planPath, "utf8"), esperado);
  });

  test("plan segmentado sin --segment avisa y conserva todos sus bytes", () => {
    const texto = plan({ status: "done", segment: 1, pasos: segmentos });
    const planPath = escribirPlan(texto);
    const antes = createHash("sha256").update(texto).digest("hex");
    const r = cli(planPath, ["--resultado", "DONE"]);
    assert.match(r.salida, /plan segmentado; use --segment N/);
    assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), antes);
  });

  test("un segmento inexistente no degrada a marcar todos los segmentos", () => {
    const texto = plan({ status: "done", segment: 1, pasos: segmentos });
    const planPath = escribirPlan(texto);
    const antes = createHash("sha256").update(texto).digest("hex");
    cli(planPath, ["--resultado", "DONE", "--segment", "9"]);
    assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), antes);
  });
});

describe("CLI: uso y códigos de salida", () => {
  test("--help sale con 0", () => {
    const r = spawnSyncSeguro(process.execPath, [CLI, "--help"], { encoding: "utf8" });
    assert.equal(r.status, 0);
  });

  test("--modo-puerta-ticket exige DONE y --segment", () => {
    const planPath = escribirPlan(plan({ status: "approved", segment: 1 }));
    for (const args of [["--modo-puerta-ticket"], ["--resultado", "PAUSED", "--segment", "1", "--modo-puerta-ticket"], ["--resultado", "DONE", "--modo-puerta-ticket"]]) {
      const r = cli(planPath, args);
      assert.equal(r.codigo, 2, `${args.join(" ")} debe ser rechazado`);
      assert.match(r.error, /requiere --resultado DONE y --segment N/);
    }
  });

  test("CLI puerta ticket rechaza --segment divergente y acepta el del plan", () => {
    const texto = plan({ status: "approved", segment: 1, pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"], evidencia: ["A1:", "$ node tests/a.mjs", "exit 0"].join("\n") });
    const planPath = escribirPlan(texto);
    const estado = { version: 1, tramos: { 1: { estado: "pendiente", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 1 };
    writeFileSync(join(dirname(planPath), "state.json"), JSON.stringify(estado));
    const divergente = cli(planPath, ["--resultado", "DONE", "--segment", "2", "--modo-puerta-ticket"]);
    assert.equal(divergente.codigo, 2);
    assert.match(divergente.error, /debe coincidir con segment: 1 del plan/);
    const valido = cli(planPath, ["--resultado", "DONE", "--segment", "1", "--modo-puerta-ticket", "--json"]);
    assert.equal(valido.codigo, 0, valido.error + valido.salida);
  });

  test("--resultado no válido sale con 2", () => {
    const r = cli(escribirPlan(plan()), ["--resultado", "QUIZA"]);
    assert.equal(r.codigo, 2);
  });

  test("plan inexistente sale con 2", () => {
    const r = cli(join(temporales, "no-existe", "plan.md"));
    assert.equal(r.codigo, 2);
  });

  test("pendientes por CLI salen con 1", () => {
    const r = cli(escribirPlan(plan({ status: "in progress", pasos: ["- [ ] Pendiente."] })), ["--resultado", "DONE"]);
    assert.equal(r.codigo, 1);
  });
});

describe("D-05: el cierre cuenta tramos en state.json, no casillas", () => {
  const estadoDe = (tramos) => ({
    version: 1,
    tramos: Object.fromEntries(Object.entries(tramos).map(([n, e]) => [n, { estado: e, intentos: 1, chequeos: {}, ultimo_motivo: null }])),
    next: null,
  });
  const dosTramos = ["### Segment 1 — Story: uno", "### Segment 2 — Story: dos"];

  test("con state.json en hecho, las casillas sin marcar no bloquean DONE", () => {
    const texto = plan({ status: "done", pasos: [...PASOS_COMPLETOS, "- [ ] Sin marcar."] });
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado: estadoDe({ 1: "hecho" }) });
    assert.equal(hay(inf, "error", /casillas pendientes/), false);
    assert.equal(hay(inf, "error", /tramos pendientes/), false);
    assert.equal(inf.codigo, 0);
  });

  test("un tramo del alcance sin hecho en state.json da error", () => {
    const texto = plan({ status: "done", pasos: [...dosTramos, ...PASOS_COMPLETOS] });
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado: estadoDe({ 1: "pausado", 2: "pendiente" }) });
    assert.equal(hay(inf, "error", /1 tramos pendientes en state\.json/), true);
    assert.equal(inf.codigo, 1);
  });

  test("con segment: solo cuentan los tramos ≤ N", () => {
    const texto = plan({ status: "done", segment: 1, pasos: [...dosTramos, ...PASOS_COMPLETOS] });
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado: estadoDe({ 1: "hecho" }) });
    assert.equal(hay(inf, "error", /tramos pendientes/), false);
  });

  test("sin estado, el conteo de casillas sigue igual (plan sin runs)", () => {
    const texto = plan({ status: "in progress", pasos: [...PASOS_COMPLETOS, "- [ ] Pendiente."] });
    const inf = revisarCierre(texto, [], { resultado: "DONE" });
    assert.equal(hay(inf, "error", /1 casillas pendientes/), true);
  });
});

describe("A4: cobertura con pending no cierra", () => {
  // Plan con «cobertura: 1» (o sin él) y una tabla Coverage con las filas dadas.
  function conCobertura(texto, filas, marcador = true) {
    return texto
      .replace("type: code", `${marcador ? "cobertura: 1\n" : ""}type: code`)
      .replace("## Steps", `## Coverage\n| item | scope | status | where |\n|------|-------|--------|-------|\n${filas.join("\n")}\n\n## Steps`);
  }
  const FILAS_PENDIENTE = ["| 1 | A1 | done | tramo-1.md |", "| 2 | — | pending | segment 2 |"];
  const FILAS_HECHAS = ["| 1 | A1 | done | tramo-1.md |", "| 2 | — | done | tramo-2.md |"];

  test("con cobertura: 1 y una fila pending da error y no cierra", () => {
    const inf = revisarCierre(conCobertura(plan({ status: "done" }), FILAS_PENDIENTE), [], { resultado: "DONE" });
    assert.equal(hay(inf, "error", /pending/), true);
    assert.equal(inf.codigo, 1);
  });

  test("modo puerta ticket omite Coverage pendiente futura y exige solo criterios del tramo activo", () => {
    const texto = conCobertura(
      plan({
        status: "approved",
        segment: 1,
        pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio del tramo.", "TODO:", "- [ ] trabajo actual. Check: `node tests/a.mjs`", "### Segment 2 — Story: futuro", "Acceptance:", "- A2: criterio futuro.", "TODO:", "- [ ] trabajo futuro. Check: `node tests/b.mjs`"],
        criterios: "- A9: no debe reemplazar Acceptance del tramo.",
        evidencia: ["A1 tramo actual:", "$ node tests/a.mjs", "exit 0"].join("\n"),
      }),
      FILAS_PENDIENTE,
    );
    const estado = { version: 1, tramos: { 1: { estado: "pendiente", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 1 };
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.equal(inf.codigo, 0, JSON.stringify(inf.filas));
    assert.equal(hay(inf, "error", /Coverage/), false);
    assert.equal(hay(inf, "error", /A2/), false);
    assert.equal(hay(inf, "error", /A1/), false);

    const planPath = escribirPlan(texto);
    const estadoPath = join(dirname(planPath), "state.json");
    const estadoTexto = JSON.stringify(estado);
    writeFileSync(estadoPath, estadoTexto);
    const hashAntes = createHash("sha256").update(readFileSync(planPath)).digest("hex");
    const r = cli(planPath, ["--resultado", "DONE", "--segment", "1", "--modo-puerta-ticket", "--json"]);
    assert.equal(r.codigo, 0, r.error + r.salida);
    assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), hashAntes, "la puerta ticket solo valida; no marca TODO ni status done");
    assert.equal(readFileSync(estadoPath, "utf8"), estadoTexto, "no cambia el estado persistido");
  });

  test("modo puerta ticket sí rechaza Coverage pending del criterio activo", () => {
    const texto = conCobertura(
      plan({ status: "approved", segment: 1, pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo actual. Check: `node tests/a.mjs`"] }),
      ["| 1 | A1 | pending | segment 1 |", "| 2 | A2 | pending | segment 2 |"],
    );
    const estado = { version: 1, tramos: { 1: { estado: "pendiente", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 1 };
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.equal(inf.codigo, 1);
    assert.ok(hay(inf, "error", /ítems pending activos en Coverage: 1/));
  });

  test("Coverage pending sin A# identificado solo por where del tramo activo bloquea", () => {
    const texto = conCobertura(
      plan({ status: "approved", segment: 1, pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo actual. Check: `node tests/a.mjs`"] }),
      ["| 1 | — | pending | tramo 1 |", "| 2 | — | pending | segment 2 |"],
    );
    const estado = { version: 1, tramos: { 1: { estado: "pendiente", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 1 };
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.equal(inf.codigo, 1);
    assert.ok(hay(inf, "error", /ítems pending activos en Coverage: 1/));
  });

  test("Coverage pending ambiguo sin A# ni ubicación inequívoca bloquea conservadoramente", () => {
    const texto = conCobertura(
      plan({ status: "approved", segment: 1, pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo actual. Check: `node tests/a.mjs`"] }),
      ["| 1 | — | pending | revisar después |"],
    );
    const estado = { version: 1, tramos: { 1: { estado: "pendiente", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 1 };
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.equal(inf.codigo, 1);
    assert.ok(hay(inf, "error", /ítems pending activos en Coverage: 1/));
  });

  test("modo puerta ticket no omite evidencia faltante del criterio activo", () => {
    const texto = plan({
      status: "approved",
      segment: 1,
      pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"],
      criterios: "- A1: criterio global.",
      evidencia: ["A2:", "$ node otro.mjs", "exit 0"].join("\n"),
    });
    const estado = { version: 1, tramos: { 1: { estado: "pendiente", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 1 };
    const inf = revisarCierre(texto, [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.equal(inf.codigo, 1);
    assert.ok(hay(inf, "error", /A1 sin corrida/));
  });

  const planTicket = (segment, filas, extra = {}) => conCobertura(
    plan({ status: "approved", segment, pasos: [`### Segment ${segment} — Story: actual`, "Acceptance:", "- A2: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"], evidencia: ["A2:", "$ node tests/a.mjs", "exit 0"].join("\n"), ...extra }),
    filas,
  );
  const hecho = { estado: "hecho", intentos: 1, chequeos: {}, ultimo_motivo: null };
  const puertaTicket = texto => revisarCierre(texto, [], { resultado: "DONE", estado: { version: 1, tramos: { 1: hecho }, next: 2 }, modoPuertaTicket: true });

  test("modo puerta ticket admite listas de tramos solo futuros", () => {
    for (const donde of ["segments 3, 4 y 5", "tramos 3 e 4", "segment 3, segment 4", "Segments 3 and 4"]) {
      const inf = puertaTicket(planTicket(2, [`| 1 | A6, A7 | pending | ${donde} |`]));
      assert.equal(inf.codigo, 0, `${donde}: ${JSON.stringify(inf.filas)}`);
    }
  });

  test("modo puerta ticket bloquea tramo pasado, activo, texto libre y rango con A# activo", () => {
    for (const fila of [
      "| 1 | — | pending | segment 1 |",
      "| 1 | — | pending | segments 3 y 2 |",
      "| 1 | — | pending | segment 3 y lo que falte del actual |",
      "| 1 | A1–A3 | pending | segment 3 |",
    ]) {
      const inf = puertaTicket(planTicket(2, [fila]));
      assert.ok(hay(inf, "error", /ítems pending activos en Coverage: 1/), `${fila}: ${JSON.stringify(inf.filas)}`);
    }
  });

  test("modo puerta ticket: un ítem con una fila futura y otra pasada bloquea", () => {
    const inf = puertaTicket(planTicket(2, ["| 1 | — | pending | segment 3 |", "| 1 | — | pending | segment 1 |"]));
    assert.ok(hay(inf, "error", /ítems pending activos en Coverage: 1/), JSON.stringify(inf.filas));
  });

  test("modo puerta ticket sin A# propios exige los A# fuera de los tramos y no los de otro tramo", () => {
    const base = evidencia => plan({
      status: "approved",
      segment: 1,
      criterios: "- A1: criterio global.",
      pasos: ["### Segment 1 — Story: actual", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`", "### Segment 2 — Story: futuro", "Acceptance:", "- A2: criterio futuro."],
      evidencia,
    });
    const estado = { version: 1, tramos: {}, next: 1 };
    const sin = revisarCierre(base(["$ node otro.mjs", "exit 0"].join("\n")), [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.ok(hay(sin, "error", /A1 sin corrida/), JSON.stringify(sin.filas));
    assert.equal(hay(sin, "error", /A2/), false);
    const con = revisarCierre(base(["A1:", "$ node tests/a.mjs", "exit 0"].join("\n")), [], { resultado: "DONE", estado, modoPuertaTicket: true });
    assert.equal(con.codigo, 0, JSON.stringify(con.filas));
  });

  test("con cobertura: 1 y sin pending cierra igual que sin el marcador", () => {
    const base = plan({ status: "done" });
    const sin = revisarCierre(base, [], { resultado: "DONE" });
    const con = revisarCierre(conCobertura(base, FILAS_HECHAS), [], { resultado: "DONE" });
    assert.equal(hay(con, "error", /pending/), false);
    assert.equal(con.codigo, sin.codigo);
    assert.equal(con.codigo, 0);
  });

  test("sin el marcador, una fila pending no cambia el cierre", () => {
    const inf = revisarCierre(conCobertura(plan({ status: "done" }), FILAS_PENDIENTE, false), [], { resultado: "DONE" });
    assert.equal(hay(inf, "error", /pending/), false);
    assert.equal(inf.codigo, 0);
  });
});

describe("A8: la puerta ticket sirve en el primer intento", () => {
  // Plan del tramo activo con casillas sin marcar, sin sección Evidence y sin state.json.
  const primerIntento = (extra = {}) => plan({
    status: "approved",
    segment: 1,
    pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"],
    criterios: "",
    evidencia: null,
    ...extra,
  });
  const EVIDENCIA_TICKET = ["A1:", "$ node tests/a.mjs", "exit 0"].join("\n");
  const puerta = (texto, evidenciaTicket, estado) => revisarCierre(texto, [], { resultado: "DONE", modoPuertaTicket: true, estado, evidenciaTicket });

  test("sin state.json ni casillas marcadas, la evidencia del ticket basta", () => {
    const inf = puerta(primerIntento(), EVIDENCIA_TICKET);
    assert.equal(inf.codigo, 0, JSON.stringify(inf.filas));
    assert.equal(hay(inf, "error", /casillas/), false);
    assert.ok(hay(inf, "ok", /approved válido para DONE en modo puerta ticket/));
  });

  test("un tramo sin casillas tampoco bloquea sin state.json", () => {
    const texto = primerIntento({ pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual."] });
    const inf = puerta(texto, EVIDENCIA_TICKET);
    assert.equal(inf.codigo, 0, JSON.stringify(inf.filas));
  });

  test("fuera del modo ticket, las casillas pendientes y la evidencia del ticket no cuentan", () => {
    const inf = revisarCierre(primerIntento(), [], { resultado: "DONE", evidenciaTicket: EVIDENCIA_TICKET });
    assert.equal(inf.codigo, 1);
    assert.ok(hay(inf, "error", /1 casillas pendientes/));
  });

  test("sin evidencia del A# el primer intento falla", () => {
    const sinNada = puerta(primerIntento(), "");
    assert.equal(sinNada.codigo, 1);
    assert.ok(hay(sinNada, "error", /sin evidencia/));
    const otroA = puerta(primerIntento(), ["A2:", "$ node otro.mjs", "exit 0"].join("\n"));
    assert.equal(otroA.codigo, 1);
    assert.ok(hay(otroA, "error", /A1 sin corrida/));
    const sinExit = puerta(primerIntento(), ["A1:", "$ node tests/a.mjs"].join("\n"));
    assert.equal(sinExit.codigo, 1);
    assert.ok(hay(sinExit, "error", /A1 sin corrida/));
  });

  test("sin state.json, los tramos anteriores al activo siguen exigidos", () => {
    const texto = plan({
      status: "approved",
      segment: 2,
      pasos: ["### Segment 2 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"],
      criterios: "",
      evidencia: null,
    });
    const sin = puerta(texto, EVIDENCIA_TICKET);
    assert.equal(sin.codigo, 1);
    assert.ok(hay(sin, "error", /1 tramos pendientes/));
    const conTramo1 = puerta(texto, EVIDENCIA_TICKET, { version: 1, tramos: { 1: { estado: "hecho", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 2 });
    assert.equal(conTramo1.codigo, 0, JSON.stringify(conTramo1.filas));
  });

  test("CLI: lee tickets/evidencia-<n>.md del tramo y no escribe nada", () => {
    const planPath = escribirPlan(primerIntento());
    const dir = dirname(planPath);
    mkdirSync(join(dir, "tickets"));
    writeFileSync(join(dir, "tickets", "evidencia-2.md"), EVIDENCIA_TICKET);
    const args = ["--resultado", "DONE", "--segment", "1", "--modo-puerta-ticket", "--json"];
    const ajena = cli(planPath, args);
    assert.equal(ajena.codigo, 1, "la evidencia de otro tramo no cuenta");
    writeFileSync(join(dir, "tickets", "evidencia-1.md"), EVIDENCIA_TICKET);
    const antes = createHash("sha256").update(readFileSync(planPath)).digest("hex");
    const propia = cli(planPath, args);
    assert.equal(propia.codigo, 0, propia.error + propia.salida);
    assert.equal(createHash("sha256").update(readFileSync(planPath)).digest("hex"), antes, "el plan queda igual");
    assert.equal(readdirSync(dir).includes("state.json"), false, "no crea state.json");
  });
});

describe("A8: la evidencia de cada fuente queda separada", () => {
  // Quita la línea en blanco entre la última evidencia y `## Notes`, para que un bloque abierto llegue hasta el encabezado.
  const sinLineaAntesDeNotes = texto => texto.replace(/\n\n## Notes/, "\n## Notes");
  const puerta = (texto, evidenciaTicket, tramos = [], estado = undefined) =>
    revisarCierre(texto, tramos, { resultado: "DONE", modoPuertaTicket: true, estado, evidenciaTicket });
  const primerIntento = (extra = {}) => plan({
    status: "approved",
    segment: 1,
    pasos: ["### Segment 1 — Story: actual", "Acceptance:", "- A1: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"],
    criterios: "",
    evidencia: null,
    ...extra,
  });

  test("un bloque del plan con exit 0 no absorbe la evidencia del ticket", () => {
    const texto = sinLineaAntesDeNotes(primerIntento({ evidencia: ["$ node otro.mjs", "exit 0"].join("\n") }));
    assert.match(texto, /exit 0\n## Notes/);
    const pendiente = puerta(texto, "A1: pendiente, no se corrió.");
    assert.equal(pendiente.codigo, 1, JSON.stringify(pendiente.filas));
    assert.ok(hay(pendiente, "error", /A1 sin corrida/));
    const sinExit = puerta(texto, ["A1:", "$ node a.mjs"].join("\n"));
    assert.equal(sinExit.codigo, 1, JSON.stringify(sinExit.filas));
    assert.ok(hay(sinExit, "error", /A1 sin corrida/));
  });

  test("un bloque de un tramo con exit 0 no absorbe la evidencia del plan", () => {
    const texto = sinLineaAntesDeNotes(plan({
      status: "approved",
      segment: 2,
      pasos: ["### Segment 2 — Story: actual", "Acceptance:", "- A2: criterio actual.", "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"],
      criterios: "",
      evidencia: ["$ node uno.mjs", "exit 0"].join("\n"),
    }));
    const tramo1 = "## Evidence\nA2: pendiente, no se corrió.";
    const estado = { version: 1, tramos: { 1: { estado: "hecho", intentos: 1, chequeos: {}, ultimo_motivo: null } }, next: 2 };
    const inf = puerta(texto, "", [{ n: 1, texto: tramo1 }], estado);
    assert.equal(inf.codigo, 1, JSON.stringify(inf.filas));
    assert.ok(hay(inf, "error", /A2 sin corrida/));
  });

  test("el bloque de un tramo con exit 0 no absorbe la evidencia del ticket", () => {
    const tramo1 = "## Evidence\n$ node uno.mjs\nexit 0";
    const inf = puerta(primerIntento(), "A1: pendiente, no se corrió.", [{ n: 1, texto: tramo1 }]);
    assert.equal(inf.codigo, 1, JSON.stringify(inf.filas));
    assert.ok(hay(inf, "error", /A1 sin corrida/));
  });
});

describe("A9: la puerta ticket reconoce la evidencia por el comando del criterio", () => {
  // Plan del tramo activo; el criterio A2 declara su comando con `check with`. Sin state.json ni Evidence en el plan.
  const CRITERIO_A2 = "- A2: responde; check with `node tests/b.mjs`; expect exit 0.";
  const planA9 = (criterio = CRITERIO_A2, extra = {}) => plan({
    status: "approved",
    segment: 1,
    pasos: ["### Segment 1 — Story: actual", "Acceptance:", criterio, "TODO:", "- [ ] trabajo. Check: `node tests/a.mjs`"],
    criterios: "",
    evidencia: null,
    ...extra,
  });
  const puertaA9 = (texto, evidenciaTicket, tramos = []) =>
    revisarCierre(texto, tramos, { resultado: "DONE", modoPuertaTicket: true, evidenciaTicket });

  test("un bloque sin etiqueta con el comando exacto y exit 0 cubre el criterio", () => {
    const inf = puertaA9(planA9(), ["$ node tests/b.mjs", "ℹ pass 1", "exit 0"].join("\n"));
    assert.equal(inf.codigo, 0, JSON.stringify(inf.filas));
    assert.equal(hay(inf, "error", /A2/), false);
  });

  test("el comando exacto cubre el criterio con la etiqueta de su propio A#", () => {
    const inf = puertaA9(planA9(), ["A2:", "$ node tests/b.mjs", "exit 0"].join("\n"));
    assert.equal(inf.codigo, 0, JSON.stringify(inf.filas));
    const prefijo = puertaA9(planA9(), ["solo-lee: $ node tests/b.mjs", "exit 0"].join("\n"));
    assert.equal(prefijo.codigo, 0, JSON.stringify(prefijo.filas));
  });

  test("negativo: el comando exacto con la etiqueta de otro A# no cubre el criterio", () => {
    const inf = puertaA9(planA9(), ["A7:", "$ node tests/b.mjs", "exit 0"].join("\n"));
    assert.equal(inf.codigo, 1, JSON.stringify(inf.filas));
    assert.ok(hay(inf, "error", /A2 sin corrida/));
    const prefijo = puertaA9(planA9(), ["A7: $ node tests/b.mjs", "exit 0"].join("\n"));
    assert.equal(prefijo.codigo, 1, JSON.stringify(prefijo.filas));
  });

  test("con varios comandos declarados, cada uno necesita su bloque con exit 0", () => {
    const criterio = "- A2: responde; check with `node tests/b.mjs`; check with `node tests/c.mjs`; expect exit 0.";
    const solo = puertaA9(planA9(criterio), ["$ node tests/b.mjs", "exit 0"].join("\n"));
    assert.equal(solo.codigo, 1, JSON.stringify(solo.filas));
    assert.ok(hay(solo, "error", /A2 sin corrida/));
    const ambos = puertaA9(planA9(criterio), ["$ node tests/b.mjs", "exit 0", "", "$ node tests/c.mjs", "exit 0"].join("\n"));
    assert.equal(ambos.codigo, 0, JSON.stringify(ambos.filas));
  });

  test("un criterio sin comando declarado sigue aceptando la etiqueta", () => {
    const sinComando = planA9("- A2: criterio sin comando.");
    const etiquetado = puertaA9(sinComando, ["A2:", "$ node otro.mjs", "exit 0"].join("\n"));
    assert.equal(etiquetado.codigo, 0, JSON.stringify(etiquetado.filas));
    const sinEtiqueta = puertaA9(sinComando, ["$ node otro.mjs", "exit 0"].join("\n"));
    assert.equal(sinEtiqueta.codigo, 1);
    assert.ok(hay(sinEtiqueta, "error", /A2 sin corrida/));
  });

  test("negativo: otro comando con exit 0 no cubre el criterio, aunque lleve su etiqueta", () => {
    const sinEtiqueta = puertaA9(planA9(), ["$ node tests/otro.mjs", "exit 0"].join("\n"));
    assert.equal(sinEtiqueta.codigo, 1, JSON.stringify(sinEtiqueta.filas));
    assert.ok(hay(sinEtiqueta, "error", /A2 sin corrida/));
    const etiquetado = puertaA9(planA9(), ["A2:", "$ node tests/otro.mjs", "exit 0"].join("\n"));
    assert.equal(etiquetado.codigo, 1, JSON.stringify(etiquetado.filas));
    assert.ok(hay(etiquetado, "error", /A2 sin corrida/));
  });

  test("negativo: el comando declarado dentro de otro comando (subcadena) no cubre el criterio", () => {
    for (const cmd of ["node tests/b.mjs --otra-opcion", "node tests/b.mjs.bak", "echo node tests/b.mjs", "node tests/b.mjs; node tests/a.mjs"]) {
      const inf = puertaA9(planA9(), ["A2:", `$ ${cmd}`, "exit 0"].join("\n"));
      assert.equal(inf.codigo, 1, `${cmd}: ${JSON.stringify(inf.filas)}`);
      assert.ok(hay(inf, "error", /A2 sin corrida/), cmd);
    }
  });

  test("negativo: el comando exacto con exit 1 o sin exit no cubre el criterio", () => {
    const conExit1 = puertaA9(planA9(), ["A2:", "$ node tests/b.mjs", "exit 1"].join("\n"));
    assert.equal(conExit1.codigo, 1, JSON.stringify(conExit1.filas));
    assert.ok(hay(conExit1, "error", /A2 sin corrida/));
    const sinExit = puertaA9(planA9(), ["$ node tests/b.mjs", "ℹ pass 1"].join("\n"));
    assert.equal(sinExit.codigo, 1, JSON.stringify(sinExit.filas));
    assert.ok(hay(sinExit, "error", /A2 sin corrida/));
  });

  test("negativo: el exit 0 de otro bloque no cubre el comando del criterio", () => {
    const inf = puertaA9(planA9(), ["$ node tests/b.mjs", "$ node tests/otro.mjs", "exit 0"].join("\n"));
    assert.equal(inf.codigo, 1, JSON.stringify(inf.filas));
    assert.ok(hay(inf, "error", /A2 sin corrida/));
  });

  test("negativo: un exit 0 de otra fuente no cubre el bloque del plan", () => {
    const texto = planA9(CRITERIO_A2, { evidencia: "$ node tests/b.mjs" });
    const inf = puertaA9(texto, "exit 0");
    assert.equal(inf.codigo, 1, JSON.stringify(inf.filas));
    assert.ok(hay(inf, "error", /A2 sin corrida/));
  });

  test("negativo: check with sin comando entre acentos graves no se ignora", () => {
    const inf = puertaA9(planA9("- A2: responde; check with node tests/b.mjs; expect exit 0."), ["A2:", "$ node tests/b.mjs", "exit 0"].join("\n"));
    assert.equal(inf.codigo, 1, JSON.stringify(inf.filas));
    assert.ok(hay(inf, "error", /A2/), JSON.stringify(inf.filas));
  });

  test("el modo predeterminado no usa el comando declarado: la etiqueta basta", () => {
    const texto = plan({
      status: "done",
      segment: 1,
      pasos: ["- [x] Hecho. Check: `node otro.mjs`"],
      criterios: CRITERIO_A2,
      evidencia: "A2:\n$ node otro.mjs\nexit 0",
    });
    const predeterminado = revisarCierre(texto, [], { resultado: "DONE" });
    assert.equal(predeterminado.codigo, 0, JSON.stringify(predeterminado.filas));
  });
});

describe("D-15: plan con tickets y sin segment: cierra como tramo 1 en modo puerta ticket", () => {
  const SIN_SEGMENTO = plan({
    status: "approved",
    pasos: ["- [ ] Crear `tools/a.mjs`. Check: `node tests/a.mjs`; expect exit 0 (A1)."],
    criterios: "- A1: la cosa A funciona; check with `node tests/a.mjs`; expect exit 0.",
    evidencia: null,
  });
  // Plan sin segment: y su evidencia de ticket en tickets/evidencia-1.md (null: sin ese archivo).
  function conTicket(texto, evidencia) {
    const planPath = escribirPlan(texto);
    if (evidencia !== null) {
      mkdirSync(join(dirname(planPath), "tickets"), { recursive: true });
      writeFileSync(join(dirname(planPath), "tickets", "evidencia-1.md"), evidencia);
    }
    return planPath;
  }
  const puertaTicket = (planPath, segmento = "1") => cli(planPath, ["--resultado", "DONE", "--segment", segmento, "--modo-puerta-ticket", "--json"]);

  test("positivo: la evidencia del ticket con exit 0 cierra sin segment:", () => {
    const r = puertaTicket(conTicket(SIN_SEGMENTO, "$ node tests/a.mjs\nexit 0\n"));
    assert.equal(r.codigo, 0, r.error + r.salida);
  });

  test("negativo: sin tickets/evidencia-1.md falla cerrado, no es no verificable", () => {
    const r = puertaTicket(conTicket(SIN_SEGMENTO, null));
    assert.equal(r.codigo, 1, r.error + r.salida);
    assert.match(r.salida, /sin evidencia: ni sección Evidence ni tickets\/evidencia-<n>\.md/);
  });

  test("negativo: un criterio sin corrida en el ticket da error con el A#", () => {
    const r = puertaTicket(conTicket(SIN_SEGMENTO, "$ node tests/otro.mjs\nexit 0\n"));
    assert.equal(r.codigo, 1, r.error + r.salida);
    assert.match(r.salida, /A1 sin corrida en Evidence: falta `\$ node tests\/a\.mjs` con exit 0/);
  });

  test("negativo: el exit distinto de 0 del ticket no cubre el criterio", () => {
    const r = puertaTicket(conTicket(SIN_SEGMENTO, "$ node tests/a.mjs\nexit 1\n"));
    assert.equal(r.codigo, 1, r.error + r.salida);
    assert.match(r.salida, /A1 sin corrida en Evidence/);
  });

  test("negativo: un --segment distinto de 1 se rechaza en un plan sin segment:", () => {
    const r = puertaTicket(conTicket(SIN_SEGMENTO, "$ node tests/a.mjs\nexit 0\n"), "2");
    assert.equal(r.codigo, 2, r.error + r.salida);
    assert.match(r.error, /debe coincidir con segment: 1 del plan/);
  });

  test("sin modo ticket, un plan sin segment: con DONE y status approved sigue dando error", () => {
    const r = cli(conTicket(SIN_SEGMENTO, "$ node tests/a.mjs\nexit 0\n"), ["--resultado", "DONE", "--json"]);
    assert.equal(r.codigo, 1, r.error + r.salida);
  });
});

describe("modo puerta tramo: la puerta de un tramo no mira los posteriores (A10, A11)", () => {
  const SEG1 = [
    "### Segment 1 — Story: primera",
    "Acceptance:",
    "- A1: la cosa A funciona.",
    "TODO:",
    "- [x] Crear `tools/a.mjs`. Check: `node --test tests/a.test.mjs`; expect exit 0 (A1).",
  ];
  const SEG2 = [
    "### Segment 2 — Story: segunda",
    "Acceptance:",
    "- A2: la cosa B funciona.",
    "TODO:",
    "- [ ] Crear `tools/b.mjs`. Check: `node tests/b.mjs`; expect exit 0 (A2).",
  ];
  const EVID_A1 = "Paso 1 (A1):\n$ node --test tests/a.test.mjs\nexit 0";
  const EVID_A2 = "Paso 2 (A2):\n$ node tests/b.mjs\nexit 0";

  // Plan con dos o más tramos; `cobertura` es el texto de la sección Coverage (activa `cobertura: 1`).
  function planDeTramos({ segment = 1, segmentos = [SEG1, SEG2], evidencia = EVID_A1, cobertura = null } = {}) {
    const fm = [
      "---",
      "status: done",
      "branch: feature/prueba",
      "base: main",
      "repos: [.]",
      "executor: builder",
      `segment: ${segment}`,
      "type: code",
      ...(cobertura !== null ? ["cobertura: 1"] : []),
      "---",
    ].join("\n");
    const partes = [`${fm}\n# Plan de prueba\n`];
    if (cobertura !== null) partes.push(`## Coverage\n${cobertura}\n`);
    for (const s of segmentos) partes.push(`${s.join("\n")}\n`);
    if (evidencia !== null) partes.push(`## Evidence\n${evidencia}\n`);
    partes.push("## Notes\n- Sin novedades.\n");
    return partes.join("\n");
  }
  const puertaTramo = (planPath, n = "1") => cli(planPath, ["--resultado", "DONE", "--segment", n, "--modo-puerta-tramo", "--json"]);

  test("A10: un tramo no final pasa con el tramo siguiente sin empezar", () => {
    const r = puertaTramo(escribirPlan(planDeTramos()));
    assert.equal(r.codigo, 0, r.error + r.salida);
  });

  test("A10: sin el modo, el mismo plan no pasa el tramo 1 (lo de hoy se conserva)", () => {
    const r = cli(escribirPlan(planDeTramos()), ["--resultado", "DONE", "--segment", "1", "--json"]);
    assert.equal(r.codigo, 1, r.error + r.salida);
  });

  test("A10: un Coverage pending de tramo futuro no bloquea el tramo 1", () => {
    const cobertura = ["| item | scope | status | where |", "|---|---|---|---|", "| 1 | A1 | done | segment 1 |", "| 2 | A2 | pending | segment 2 |"].join("\n");
    const r = puertaTramo(escribirPlan(planDeTramos({ cobertura })));
    assert.equal(r.codigo, 0, r.error + r.salida);
  });

  test("A1: future-unassigned aparta pending sin criterio activo solo en la puerta de tramo", () => {
    const cobertura = ["| item | scope | status | where |", "|---|---|---|---|", "| 3 | A3 | pending | future-unassigned |"].join("\n");
    const texto = planDeTramos({ cobertura });
    assert.equal(puertaTramo(escribirPlan(texto)).codigo, 0);
    const final = cli(escribirPlan(texto), ["--resultado", "DONE", "--segment", "1", "--json"]);
    assert.equal(final.codigo, 1);
    assert.match(final.salida, /ítems pending activos en Coverage: 3/);
  });

  test("A1: future-unassigned con referencia activa, fila adicional o texto ambiguo bloquea", () => {
    const filas = [
      "| 3 | A1 | pending | future-unassigned |",
      "| 3 | A3 | pending | future-unassigned; revisar |",
      "| 3 | A3 | pending | future-unassigned |\n| 3 | A4 | pending | sin asignación |",
    ];
    for (const fila of filas) {
      const cobertura = `| item | scope | status | where |\n|---|---|---|---|\n${fila}`;
      const r = puertaTramo(escribirPlan(planDeTramos({ cobertura })));
      assert.equal(r.codigo, 1, `${fila}: ${r.error}${r.salida}`);
      assert.match(r.salida, /ítems pending activos en Coverage: 3/);
    }
  });

  test("A2: explicación dentro de TODO permite marcar solo casillas TODO del tramo", () => {
    const texto = plan({ status: "done", segment: 1, pasos: [
      "### Segment 1 — Story: primera", "TODO:", "Explicación pendiente aquí.", "- [ ] paso uno.",
      "Acceptance:", "- [ ] no marcar criterio", "### Segment 2 — Story: segunda", "TODO:", "- [ ] no marcar futuro.",
    ] });
    const planPath = escribirPlan(texto);
    cli(planPath, ["--resultado", "DONE", "--segment", "1"]);
    const despues = readFileSync(planPath, "utf8");
    assert.ok(despues.includes("- [x] paso uno."));
    assert.ok(despues.includes("- [ ] no marcar criterio"));
    assert.ok(despues.includes("- [ ] no marcar futuro."));
  });

  test("A2 regresión: Acceptance con contenido termina TODO y deja sus casillas sin marcar", () => {
    const texto = plan({ status: "done", segment: 1, pasos: [
      "### Segment 1 — Story: primera", "TODO:", "- [ ] tarea del tramo.",
      "Acceptance: criterios adicionales", "- [ ] criterio que no es tarea",
    ] });
    const planPath = escribirPlan(texto);
    cli(planPath, ["--resultado", "DONE", "--segment", "1"]);
    const despues = readFileSync(planPath, "utf8");
    assert.ok(despues.includes("- [x] tarea del tramo."));
    assert.ok(despues.includes("- [ ] criterio que no es tarea"));
  });

  test("A3: fixture integrado de A5 temporal pasa la puerta de tramo pero el cierre final bloquea", () => {
    const comando = 'node -e "process.exit(0)"';
    const corrida = spawnSyncSeguro(process.execPath, ["-e", "process.exit(0)"], { encoding: "utf8" });
    assert.equal(corrida.status, 0, corrida.stderr);
    const segmentos = Array.from({ length: 5 }, (_, i) => [
      `### Segment ${i + 1} — Story: segmento ${i + 1}`, `Acceptance:`, `- A${i + 1}: criterio ${i + 1}.`,
      "TODO:", `- [x] paso ${i + 1}. Check: \`${comando}\``,
    ].join("\n")).join("\n");
    const evidencia = Array.from({ length: 5 }, (_, i) => `A${i + 1}:\n$ ${comando}\nexit ${corrida.status}`).join("\n\n");
    const coverage = ["| item | scope | status | where |", "|---|---|---|---|", "| 6 | A6 | pending | future-unassigned |"].join("\n");
    const texto = plan({ status: "done", segment: 5, pasos: segmentos.split("\n"), evidencia })
      .replace("type: code", "cobertura: 1\ntype: code")
      .replace("## Steps", `## Coverage\n${coverage}\n\n## Steps`);
    const planPath = escribirPlan(texto);
    const puerta = cli(planPath, ["--resultado", "DONE", "--segment", "5", "--modo-puerta-tramo", "--json"]);
    assert.equal(puerta.codigo, 0, puerta.error + puerta.salida);
    const final = cli(planPath, ["--resultado", "DONE", "--segment", "5", "--json"]);
    assert.equal(final.codigo, 1, `code=${final.codigo}; ${final.error}${final.salida}`);
    assert.match(final.salida, /ítems pending activos en Coverage: 6/);

    const evidenciaFallida = Array.from({ length: 5 }, (_, i) => `A${i + 1}:\n$ ${comando}\nexit 1`).join("\n\n");
    const sinEvidencia = escribirPlan(texto.replace(evidencia, evidenciaFallida));
    const puertaFallida = cli(sinEvidencia, ["--resultado", "DONE", "--segment", "5", "--modo-puerta-tramo", "--json"]);
    assert.equal(puertaFallida.codigo, 1);
    assert.match(puertaFallida.salida, /exit 1/);
    const sinBloque = escribirPlan(texto.replace(evidencia, ""));
    const puertaSinEvidencia = cli(sinBloque, ["--resultado", "DONE", "--segment", "5", "--modo-puerta-tramo", "--json"]);
    assert.equal(puertaSinEvidencia.codigo, 1);
    assert.match(puertaSinEvidencia.salida, /sin evidencia|paso marcado sin evidencia/);
  });

  test("A10: una casilla pendiente de un tramo anterior bloquea el tramo activo", () => {
    const seg1Pendiente = SEG1.map(l => l.replace("- [x]", "- [ ]"));
    const r = puertaTramo(escribirPlan(planDeTramos({ segment: 2, segmentos: [seg1Pendiente, SEG2.map(l => l.replace("- [ ]", "- [x]"))], evidencia: `${EVID_A1}\n\n${EVID_A2}` })), "2");
    assert.equal(r.codigo, 1, r.error + r.salida);
    assert.match(r.salida, /casillas pendientes/);
  });

  test("A10: el A# del tramo activo sin corrida en Evidence bloquea", () => {
    const r = puertaTramo(escribirPlan(planDeTramos({ evidencia: "Paso 1:\n$ node tests/otro.mjs\nexit 0" })));
    assert.equal(r.codigo, 1, r.error + r.salida);
    assert.match(r.salida, /A1 sin corrida|paso marcado sin evidencia/);
  });

  test("A10: tramo-2.md no bloquea el tramo 1", () => {
    const tramo2 = "## Steps\n- [ ] Del tramo 2.\n\n## Acceptance\n- A2: pendiente.\n";
    const r = puertaTramo(escribirPlan(planDeTramos({ segmentos: [SEG1] }), { 2: tramo2 }));
    assert.equal(r.codigo, 0, r.error + r.salida);
  });

  test("A10: el último tramo exige todo lo del plan", () => {
    const r = puertaTramo(escribirPlan(planDeTramos({ segment: 2, evidencia: EVID_A1 })), "2");
    assert.equal(r.codigo, 1, r.error + r.salida);
    assert.match(r.salida, /A2 sin corrida/);
  });

  test("A11: --modo-puerta-tramo exige DONE y --segment", () => {
    const planPath = escribirPlan(planDeTramos());
    for (const args of [["--modo-puerta-tramo"], ["--resultado", "PAUSED", "--segment", "1", "--modo-puerta-tramo"], ["--resultado", "DONE", "--modo-puerta-tramo"]]) {
      const r = cli(planPath, args);
      assert.equal(r.codigo, 2, `args ${args.join(" ")}: ${r.error}`);
      assert.match(r.error, /requiere --resultado DONE y --segment N/);
    }
  });
});
