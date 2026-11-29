#!/usr/bin/env node
import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { validarRetorno } from "../../tools/run/termination.mjs";

const BASE = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(BASE, "../..");
const SCRIPT = resolve(RAIZ, "scripts/kit-await.mjs");
const CASOS = resolve(BASE, "casos.json");
const README = resolve(BASE, "README.md");
const PLAN = "changes/fixture/plan.md";
const RESULTADOS = new Set(["DONE", "INVALIDO", null]);
const CODIGOS = new Set([0, 1, 3, 4]);

function comprobarEsquema(casos) {
  assert.equal(casos.version, 1, "versión de casos desconocida");
  assert.equal(casos.casos.length, 4, "deben existir exactamente cuatro casos");
  assert.equal(new Set(casos.casos.map((c) => c.id)).size, 4, "ids de casos duplicados");
  for (const caso of casos.casos) {
    assert.ok(caso.id && caso.descripcion, "caso sin id o descripción");
    assert.ok(RESULTADOS.has(caso.terminal), `${caso.id}: terminal no permitido`);
    assert.ok(CODIGOS.has(caso.codigo), `${caso.id}: código no permitido`);
    assert.equal(caso.codigo, ({ DONE: 0, INVALIDO: 1, null: caso.id === "sin-retorno" ? 3 : 4 })[caso.terminal]);
    assert.ok(caso.retorno === null || typeof caso.retorno === "string", `${caso.id}: retorno inválido`);
    const m = caso.metricas;
    assert.equal(m.origen, "simulado", `${caso.id}: los datos deben declararse simulados`);
    assert.ok(["sí", "no"].includes(m.continuoSolo), `${caso.id}: falta continuó solo`);
    assert.ok(["sí", "no"].includes(m.donePrimera), `${caso.id}: falta DONE a la primera`);
    assert.ok(Number.isInteger(m.relanzamientos) && m.relanzamientos >= 0, `${caso.id}: relanzamientos inválidos`);
    assert.equal(m.tokens, null, `${caso.id}: no se deben inventar tokens`);
    assert.ok(m.noDisponibles.includes("tokens"), `${caso.id}: tokens debe constar como no disponible`);
  }
  assert.deepEqual(casos.casos.map((c) => [c.terminal, c.codigo]), [["DONE", 0], ["INVALIDO", 1], [null, 3], [null, 4]]);
}

function ejecutarKitAwait(raiz, args, env = {}) {
  const resultado = spawnSync(process.execPath, [SCRIPT, PLAN, "--raiz", raiz, ...args], {
    cwd: RAIZ,
    encoding: "utf8",
    timeout: 4000,
    env: { ...process.env, ...env },
  });
  if (resultado.error) throw resultado.error;
  assert.equal(resultado.signal, null, "kit-await no debe ser terminado por señal");
  return { codigo: resultado.status, salida: resultado.stdout.trim() };
}

function comprobarCaso(caso) {
  const raiz = mkdtempSync(join(tmpdir(), "eval-lanzamiento-"));
  const directorio = join(raiz, dirname(PLAN));
  const ahora = Date.now();
  const desde = ahora - 10 * 60_000;
  const t = new Date(ahora).toISOString();
  try {
    mkdirSync(directorio, { recursive: true });
    writeFileSync(join(raiz, PLAN), "---\nstatus: in progress\nsegment: 1\n---\n# Fixture\n");
    if (caso.id === "retorno-valido" || caso.id === "retorno-invalido") {
      if (caso.id === "retorno-valido") {
        const validado = validarRetorno(caso.retorno);
        assert.equal(validado.ok, true, "fixture DONE debe cumplir el contrato de retorno");
        assert.equal(validado.resultado, "DONE");
      } else {
        const validado = validarRetorno(caso.retorno);
        assert.equal(validado.ok, false, "control negativo: aceptar un retorno inválido altera el oráculo");
        assert.equal(validarRetorno("DONE: plan=changes/fixture/plan.md; segment=1; verify=pasa").ok, true);
      }
      appendFileSync(join(directorio, "runs.jsonl"), `${JSON.stringify({
        plan: PLAN, tramo: 1, fecha: t, herramienta: "fixture",
        terminacion: { fecha: t, resultado: caso.terminal, detalle: caso.retorno ?? undefined },
      })}\n`);
    } else if (caso.id === "builder-pegado") {
      const sondeos = Array.from({ length: 10 }, (_, i) => ({
        t: new Date(ahora - 6 * 60_000 + i).toISOString(), seg: 1, tipo: "comando_iniciado",
        o: "automatico", id: String(i), cmd: `sleep ${i + 1}`,
      }));
      writeFileSync(join(directorio, "progress.jsonl"), `${sondeos.map(JSON.stringify).join("\n")}\n`);
    } else {
      assert.equal(caso.id, "sin-retorno");
    }

    const resultado = caso.id === "builder-pegado"
      ? ejecutarKitAwait(raiz, ["--desde", String(desde), "--hasta", "0.05"])
      : caso.id === "sin-retorno"
        ? ejecutarKitAwait(raiz, ["--desde", String(desde), "--hasta", "0.05"])
        : ejecutarKitAwait(raiz, ["--desde", String(desde), "--hasta", "1"]);
    assert.equal(resultado.codigo, caso.codigo, `${caso.id}: código observado; ${resultado.salida}`);
    const prefijo = caso.id === "sin-retorno" ? "EN_CURSO" : caso.id === "builder-pegado" ? "PEGADO" : caso.terminal;
    assert.match(resultado.salida, new RegExp(`^${prefijo}:`), `${caso.id}: salida observada`);
    return { id: caso.id, codigo: resultado.codigo, salida: resultado.salida };
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}

function comprobarReadme() {
  const texto = (awaitReadme());
  for (const [id, expresion] of [
    ["A3 captura por corrida", /una corrida por caso y modelo/i],
    ["A3 Haiku", /Haiku/],
    ["A3 gpt-luna", /gpt-luna/],
    ["A3 Kelvo opcional", /Kelvo.*si existe/i],
    ["A3 procedencia", /procedencia/i],
    ["A3 ausencia", /no verificado/i],
    ["A3 n=1", /n\s*=\s*1/],
    ["A3 tokens no disponibles", /tokens.*no disponible/i],
  ]) assert.match(texto, expresion, `README sin definición: ${id}`);
}
function awaitReadme() {
  return readFileSync(README, "utf8");
}
function requireReadFile(path) {
  return readFileSync(path, "utf8");
}

function main() {
  const casos = JSON.parse(requireReadFile(CASOS));
  comprobarEsquema(casos);
  comprobarReadme();
  // Control negativo deliberado: el validador debe rechazar un oráculo alterado.
  const alterado = structuredClone(casos);
  alterado.casos[0].codigo = 1;
  assert.throws(() => comprobarEsquema(alterado));
  const resultados = casos.casos.map(comprobarCaso);
  console.log(`A1–A3 OK: ${resultados.length} casos; ${resultados.map((r) => `${r.id}=${r.codigo}`).join(", ")}; datos simulados, modelos reales no ejecutados.`);
}

try {
  main();
} catch (error) {
  console.error(`autoprueba: ${error.message}`);
  process.exitCode = 1;
}
