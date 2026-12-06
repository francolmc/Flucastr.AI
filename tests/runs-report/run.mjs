#!/usr/bin/env node
// Pruebas del informe de kit run (scripts/runs-report.mjs) sobre fixtures con cifras conocidas (A6 a A9).
// Uso: node tests/runs-report/run.mjs [--cli <ruta>]
// --cli sirve solo para la comprobación de sensibilidad (una copia que ignora las líneas corruptas debe fallar el caso corrupto).

import assert from "node:assert/strict";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { clasificarDevolucion, leerDevueltos, mediana, percentil } from "../../tools/run/informe.mjs";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, "..", "..");
let cli = join(raiz, "scripts", "runs-report.mjs");
const fixtures = join(aqui, "fixtures");
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--cli" && argv[i + 1]) cli = resolve(argv[++i]);
  else {
    console.error(`opción desconocida o sin valor: ${argv[i]}`);
    process.exit(2);
  }
}

function correr(args) {
  const r = spawnSyncSeguro(process.execPath, [cli, ...args], { encoding: "utf8" });
  return { status: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}

const casos = [];
function caso(nombre, fn) {
  casos.push({ nombre, fn });
}

caso("funciones puras: mediana y percentil por rango más cercano", () => {
  assert.equal(mediana([10, 20, 30, 100]), 25);
  assert.equal(percentil([10, 20, 30, 100], 90), 100);
  assert.equal(mediana([5]), 5);
  assert.equal(percentil([5], 90), 5);
  assert.equal(mediana([]), null);
  assert.equal(percentil([], 90), null);
});

caso("A6: fixture con 4 intentos da mediana 25, p90 100, tasa 25 % y motivo verify 1", () => {
  const r = correr(["--raiz", join(fixtures, "relanzamientos")]);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /builder_ms\s+4\s+25\s+100/);
  assert.match(r.out, /1 de 4 intentos \(25 %\)/);
  assert.match(r.out, /motivos: verify 1, revisor 0/);
  assert.match(r.out, /revisor_ms\s+2\s+600\s+700/);
});

caso("A22: desglose ruta/tipo conserva el informe previo, separa intentos de tareas y omite duraciones faltantes", () => {
  const raizTemporal = mkdtempSync(join(tmpdir(), "runs-ruta-tipo-"));
  const dir = join(raizTemporal, "changes", "demo");
  mkdirSync(dir, { recursive: true });
  const base = { plan: "changes/demo/plan.md", tramo: 1, fecha: "2026-11-23T12:00:00.000Z", herramienta: "codex", builder_modelo: "modelo:medio", builder_ms: null, verify_ms: null, revisor_ms: null, resultado: null, motivo_relanzamiento: null };
  const filas = [
    { ...base, ruta: "completa", resultado: "DONE", builder_ms: 20 },
    { ...base, ruta: "corta", tipo: "tarea local", resultado: "exito", duracion_ms: 10, builder_ms: 10 },
    { ...base, ruta: "corta", tipo: "tarea local", resultado: "fallo", duracion_ms: 100, builder_ms: 100 },
    { ...base, resultado: "PAUSED" },
  ];
  writeFileSync(join(dir, "runs.jsonl"), filas.map((fila) => JSON.stringify(fila)).join("\n") + "\n");
  try {
    const r = correr(["--raiz", raizTemporal]);
    assert.equal(r.status, 0, r.err);
    const previo = [
      "Corridas de kit run: 2 intentos en 1 archivo(s) runs.jsonl.",
      "Fase        n    mediana  p90",
      "builder_ms  1    20       20",
      "verify_ms   0    sin datos",
      "revisor_ms  0    sin datos",
      "Relanzamiento: 0 de 2 intentos (0 %); motivos: verify 0, revisor 0, puerta 0, infra 0.",
      "Devoluciones manuales (origen manual, aparte del registro): defecto 0, omision 0, verify 0, otro 0.",
    ].join("\n");
    assert.ok(r.out.startsWith(previo), `se alteró el informe previo:\n${r.out}`);
    assert.match(r.out, /completa \/ sin especificar: n=1; resultados DONE 1; mediana duración=sin datos/);
    assert.match(r.out, /corta \/ tarea local: n=2; resultados exito 1, fallo 1; mediana duración=55 ms/);
    assert.match(r.out, /sin especificar \/ sin especificar: n=1; resultados PAUSED 1; mediana duración=sin datos/);
    const corrupto = correr(["--raiz", join(fixtures, "ruta-invalida")]);
    assert.equal(corrupto.status, 1);
    assert.match(corrupto.err, /ruta debe ser completa o corta/);
  } finally {
    rmSync(raizTemporal, { recursive: true, force: true });
  }
});

caso("minutos por modelo: percentiles y registros sin verificar", () => {
  const raizTemporal = mkdtempSync(join(tmpdir(), "runs-minutos-"));
  const dir = join(raizTemporal, "changes", "demo");
  mkdirSync(dir, { recursive: true });
  const base = { builder_ms: null, verify_ms: null, revisor_ms: null, motivo_relanzamiento: null };
  const filas = [
    ...[10, 20, 30, 100].map((minutos) => ({ ...base, modelo: "uno", minutos })),
    { ...base, builder_modelo: "uno:alto", minutos: null },
    { ...base, builder_modelo: "uno:bajo" },
    { ...base, modelo: "dos", minutos: 5 },
    { ...base, modelo: "tres", minutos: null },
  ];
  try {
    writeFileSync(join(dir, "runs.jsonl"), filas.map((fila) => JSON.stringify(fila)).join("\n") + "\n");
    const r = correr(["--raiz", raizTemporal]);
    assert.equal(r.status, 0, r.err);
    assert.match(r.out, /^uno: p50 25; p90 100; no verificado 2\.$/m);
    assert.match(r.out, /^dos: p50 5; p90 5\.$/m);
    assert.match(r.out, /^tres: p50 no verificado; p90 no verificado; no verificado 1\.$/m);
  } finally {
    rmSync(raizTemporal, { recursive: true, force: true });
  }
});

caso("A7: log vacío dice «sin registros» y sale con 0", () => {
  const r = correr(["--raiz", join(fixtures, "vacio")]);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /sin registros/);
});

caso("A8: línea corrupta sale con 1, da archivo:línea en stderr y estadísticas de las válidas", () => {
  const r = correr(["--raiz", join(fixtures, "corrupto")]);
  assert.equal(r.status, 1);
  assert.match(r.err, /changes\/corrupto\/runs\.jsonl:2: /);
  assert.match(r.out, /builder_ms\s+2\s+50\s+60/);
});

caso("A9: devoluciones manuales cuentan 2 defecto y 1 omision; Evidence no cuenta; mal formada se avisa", () => {
  const r = correr(["--raiz", join(fixtures, "manual")]);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /sin registros/);
  assert.match(r.out, /defecto 2, omision 1, verify 0, otro 0/);
  const texto = readFileSync(join(fixtures, "manual", "changes", "manual", "plan.md"), "utf8").split("\n");
  const linea = texto.findIndex((l) => l.includes("categoría inventada")) + 1;
  assert.ok(linea > 0);
  assert.match(r.err, new RegExp(`aviso: changes/manual/plan\\.md:${linea}: `));
});

caso("A9 fallas por tramo: denominador, primera señal normalizada, paso máximo sin dato y exclusiones", () => {
  const r = correr(["--raiz", join(fixtures, "fallas")]);
  assert.equal(r.status, 0, r.err);
  assert.ok(r.out.startsWith("Corridas de kit run: 8 intentos"), `cabecera previa alterada:\n${r.out}`);
  assert.match(r.out, /Fallas por tramo \(ruta completa o sin ruta; tramo = plan y número; denominador: tramos con eventos\):/);
  assert.match(r.out, /Tramos con eventos: 3; con falla: 2 de 3 \(66\.7 %\); eventos: 5, de falla: 3\./);
  assert.match(r.out, /Primera señal \(sobre 2 tramos con falla\): desconocida 1, puerta 1\./);
  assert.match(r.out, /Paso máximo \(sobre 3 tramos\): 1: 1, 3: 1, sin dato: 1\. Paso ≥3: 1 de 3 \(33\.3 %\)\./);
  assert.match(r.out, /Desconocidos: 1 tramo\(s\) con primera señal desconocida; 1 evento\(s\) de falla sin señal; 1 tramo\(s\) sin paso numérico\./);
  assert.match(r.out, /Excluidos: 1 sin resultado \(terminaciones\), 1 RECTIFICACION, 1 de ruta corta; 1 con resultado no reconocido\./);
});

caso("A9 fallas por tramo sin eventos: el informe lo dice y no falla", () => {
  const r = correr(["--raiz", join(fixtures, "vacio")]);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /Sin eventos de ruta completa o sin ruta que contar\./);
});

caso("lectura de Devuelto: solo cuenta dentro de ## Notes y rechaza categorías inventadas", () => {
  const { conteos, avisos } = leerDevueltos("## Evidence\n- Devuelto: otro — x\n## Notes\n- Devuelto: verify — a\n- Devuelto: defectos — b\n");
  assert.equal(conteos.verify, 1);
  assert.equal(conteos.otro, 0);
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].linea, 5);
});

caso("A9 legado: motivo=verify escrito antes se lee como verify; otro valor fuera de vocabulario se rechaza", () => {
  const raizTemporal = mkdtempSync(join(tmpdir(), "runs-legado-"));
  const dir = join(raizTemporal, "changes", "legado");
  mkdirSync(dir, { recursive: true });
  const legado = { plan: "changes/legado/plan.md", tramo: 1, fecha: "2026-11-23T10:00:00.000Z", herramienta: "claude", builder_modelo: "modelo:alto", builder_ms: 30, verify_ms: 1000, revisor_ms: null, resultado: "devuelto", motivo_relanzamiento: "motivo=verify", relanzamientos: 0, senal: "motivo=verify", paso: 1 };
  const ruta = join(dir, "runs.jsonl");
  try {
    writeFileSync(ruta, JSON.stringify(legado) + "\n");
    const aceptada = correr(["--raiz", raizTemporal]);
    assert.equal(aceptada.status, 0, aceptada.err);
    assert.match(aceptada.out, /motivos: verify 1, revisor 0, puerta 0, infra 0\./);
    assert.equal(readFileSync(ruta, "utf8"), JSON.stringify(legado) + "\n", "el informe no reescribe runs.jsonl");
    writeFileSync(ruta, JSON.stringify(legado) + "\n" + JSON.stringify({ ...legado, motivo_relanzamiento: "motivo=scope" }) + "\n");
    const rechazada = correr(["--raiz", raizTemporal]);
    assert.equal(rechazada.status, 1);
    assert.match(rechazada.err, /changes\/legado\/runs\.jsonl:2: motivo_relanzamiento debe ser verify, revisor, puerta, infra o null/);
    assert.match(rechazada.out, /motivos: verify 1, revisor 0, puerta 0, infra 0\./);
  } finally {
    rmSync(raizTemporal, { recursive: true, force: true });
  }
});

caso("sin changes/ sale con 2", () => {
  const vacio = mkdtempSync(join(tmpdir(), "runs-report-"));
  try {
    const r = correr(["--raiz", vacio]);
    assert.equal(r.status, 2);
  } finally {
    rmSync(vacio, { recursive: true, force: true });
  }
});

const cambios = join(fixtures, "cambios");

caso("línea base por cambio: DONE, filas, tramos, DONE al primer intento y devoluciones; la corta no entra", () => {
  const r = correr(["--raiz", cambios]);
  assert.equal(r.status, 0, r.err);
  assert.match(r.out, /^uno: DONE 1 en 1 filas; tramos 1; DONE al primer intento 1 de 1; devolvieron: revisor 0, puerta 0, verify 0, regla del prompt 0, otro 0\.$/m);
  assert.match(r.out, /^dos: DONE 5 en 10 filas; tramos 3; DONE al primer intento 2 de 3; devolvieron: revisor 1, puerta 1, verify 1, regla del prompt 1, otro 1\.$/m);
  assert.match(r.out, /^Primer intento: la primera fila del tramo/m);
  assert.doesNotMatch(r.out, /^  tramo /m, "sin --cambio no hay detalle por tramo");
});

caso("--cambio da una línea por tramo: primer intento, minutos (0 con una fila, fila sin fecha fuera) y devoluciones por clase", () => {
  const r = correr(["--raiz", cambios, "--cambio", "dos"]);
  assert.equal(r.status, 0, r.err);
  assert.doesNotMatch(r.out, /^uno: /m, "el filtro deja fuera otros cambios");
  assert.match(r.out, /^  tramo 1: 6 filas; primer intento no; minutos 40; devolvieron: revisor 1, puerta 1, verify 1, regla del prompt 1, otro 1\.$/m);
  assert.match(r.out, /^  tramo 2: 3 filas; primer intento sí; minutos 30; devolvieron: revisor 0, puerta 0, verify 0, regla del prompt 0, otro 0\.$/m);
  assert.match(r.out, /^  tramo 3: 1 filas; primer intento sí; minutos 0; /m);
  assert.match(r.out, /Tramos con eventos: 3;/, "el informe general también se filtra");
});

caso("--cambio sin valor, con valor que empieza por -- o con un cambio sin runs.jsonl sale con 2", () => {
  assert.equal(correr(["--raiz", cambios, "--cambio"]).status, 2);
  assert.equal(correr(["--raiz", cambios, "--cambio", "--raiz"]).status, 2);
  assert.equal(correr(["--raiz", cambios, "--cambio", "no-existe"]).status, 2);
});

caso("clasificación de devoluciones: revisor, puerta, verify, regla del prompt solo en PAUSED, otro en el resto", () => {
  assert.equal(clasificarDevolucion({ resultado: "devuelto", motivo_relanzamiento: "revisor" }), "revisor");
  assert.equal(clasificarDevolucion({ resultado: "devuelto", senal: "motivo=puerta" }), "puerta");
  assert.equal(clasificarDevolucion({ resultado: "PAUSED", senal: "verify" }), "verify");
  assert.equal(clasificarDevolucion({ resultado: "PAUSED", senal: "motivo=access" }), "regla del prompt");
  assert.equal(clasificarDevolucion({ resultado: "devuelto", senal: "scope" }), "otro", "devuelto no es PAUSED");
  assert.equal(clasificarDevolucion({ resultado: "PAUSED", senal: "RETURNED" }), "revisor", "RETURNED es revisor, también sobre motivo=design");
  assert.equal(clasificarDevolucion({ resultado: "PAUSED", senal: "RETURNED", motivo_relanzamiento: "design" }), "revisor");
  assert.equal(clasificarDevolucion({ resultado: "devuelto" }), "otro", "sin señal ni motivo");
});

let fallos = 0;
for (const { nombre, fn } of casos) {
  try {
    fn();
    console.log(`ok ${nombre}`);
  } catch (e) {
    fallos++;
    console.log(`FALLO ${nombre}: ${e.message.split("\n").slice(0, 6).join(" | ")}`);
  }
}
console.log(fallos ? `${fallos} caso(s) fallaron` : `${casos.length} casos ok`);
process.exit(fallos ? 1 : 0);
