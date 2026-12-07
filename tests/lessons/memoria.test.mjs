// Pruebas de la memoria por proyecto (A1, A2, A3): anotar, declarar que no hay nada, rechazos sin escritura y revisar.
// Ejercita la CLI real (runtime/kit-memoria.mjs) sobre un proyecto temporal; el temporal se borra también al fallar.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CLI = join(RAIZ, "runtime", "kit-memoria.mjs");
const HOY = new Date().toISOString().slice(0, 10);

function cli(args, cwd) {
  return spawnSyncSeguro(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    timeout: 60_000,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// Crea un proyecto temporal con cada cambio (ruta relativa a la raíz, con plan.md) y lo borra al terminar.
function conProyecto(cambios, fn) {
  const raiz = mkdtempSync(join(tmpdir(), "memoria-"));
  try {
    for (const cambio of cambios) {
      mkdirSync(join(raiz, cambio), { recursive: true });
      writeFileSync(join(raiz, cambio, "plan.md"), "---\nstatus: done\n---\n# Plan\n");
    }
    return fn(raiz);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}

function leer(raiz, relativa) {
  const ruta = join(raiz, relativa);
  return existsSync(ruta) ? readFileSync(ruta, "utf8") : null;
}

const anotar = (raiz, cambio, tipo, texto) => cli(["anotar", cambio, "--tipo", tipo, "--texto", texto], raiz);

describe("A1: anotar crea la memoria y deja la marca", () => {
  test("crea docs/memoria.md con título y la entrada con marca y fecha", () => conProyecto(["changes/x"], (raiz) => {
    const r = anotar(raiz, "changes/x", "decision", "Fechas en UTC.");
    assert.equal(r.status, 0, r.stderr);
    const memoria = leer(raiz, "docs/memoria.md");
    assert.match(memoria, /^# Memoria del proyecto$/m);
    assert.match(memoria, /^- \[decision\] Fechas en UTC\. \(x, \d{4}-\d{2}-\d{2}\)$/m);
  }));

  test("la fecha de la entrada es la de hoy", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(anotar(raiz, "changes/x", "aprendizaje", "Probar antes de cerrar.").status, 0);
    assert.match(leer(raiz, "docs/memoria.md"), new RegExp(`\\(x, ${HOY}\\)$`, "m"));
  }));

  test("deja Memoria: anotada en notes.md del cambio, creándolo si falta", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(leer(raiz, "changes/x/notes.md"), null);
    assert.equal(anotar(raiz, "changes/x", "decision", "Una cosa.").status, 0);
    assert.match(leer(raiz, "changes/x/notes.md"), /^Memoria: anotada$/m);
  }));

  test("acepta --type y --text como alias", () => conProyecto(["changes/x"], (raiz) => {
    const r = cli(["anotar", "changes/x", "--type", "aprendizaje", "--text", "Alias válido."], raiz);
    assert.equal(r.status, 0, r.stderr);
    assert.match(leer(raiz, "docs/memoria.md"), /^- \[aprendizaje\] Alias válido\. \(x, \d{4}-\d{2}-\d{2}\)$/m);
  }));

  test("repetir la misma entrada no la duplica", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(anotar(raiz, "changes/x", "decision", "Fechas en UTC.").status, 0);
    const r = anotar(raiz, "changes/x", "decision", "Fechas en UTC.");
    assert.equal(r.status, 0, r.stderr);
    const lineas = leer(raiz, "docs/memoria.md").split("\n").filter((l) => l.startsWith("- "));
    assert.equal(lineas.length, 1);
  }));

  test("un cambio en changes/done/ se resuelve desde su ruta, no desde el directorio actual", () =>
    conProyecto(["changes/done/y"], (raiz) => {
      const r = cli(["anotar", join(raiz, "changes", "done", "y"), "--tipo", "decision", "--texto", "Desde fuera."], tmpdir());
      assert.equal(r.status, 0, r.stderr);
      assert.match(leer(raiz, "docs/memoria.md"), /\(y, \d{4}-\d{2}-\d{2}\)$/m);
      assert.match(leer(raiz, "changes/done/y/notes.md"), /^Memoria: anotada$/m);
    }));

  test("nada deja Memoria: ninguna sin tocar docs/memoria.md", () => conProyecto(["changes/x"], (raiz) => {
    const r = cli(["nada", "changes/x"], raiz);
    assert.equal(r.status, 0, r.stderr);
    assert.match(leer(raiz, "changes/x/notes.md"), /^Memoria: ninguna$/m);
    assert.equal(leer(raiz, "docs/memoria.md"), null);
  }));
});

describe("A2: cada rechazo sale 1 sin escribir nada", () => {
  const casos = [
    ["texto vacío", "decision", "   "],
    ["texto de varias líneas", "decision", "uno\ndos"],
    ["texto de más de 200 caracteres", "decision", "palabra ".repeat(26)],
    ["texto que redactar alteraría", "decision", "token=abc123def456"],
    ["tipo desconocido", "idea", "Algo."],
  ];
  for (const [nombre, tipo, texto] of casos) {
    test(`rechaza ${nombre}`, () => conProyecto(["changes/x"], (raiz) => {
      const r = anotar(raiz, "changes/x", tipo, texto);
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.equal(leer(raiz, "docs/memoria.md"), null);
      assert.equal(leer(raiz, "changes/x/notes.md"), null);
    }));
  }

  test("la cuarta entrada del cambio sale 1 y no escribe", () => conProyecto(["changes/x"], (raiz) => {
    for (const texto of ["Uno.", "Dos.", "Tres."]) assert.equal(anotar(raiz, "changes/x", "decision", texto).status, 0);
    const antes = leer(raiz, "docs/memoria.md");
    const r = anotar(raiz, "changes/x", "decision", "Cuatro.");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(leer(raiz, "docs/memoria.md"), antes);
  }));

  test("la entrada 31 de la memoria sale 1 y no escribe", () => conProyecto(["changes/x"], (raiz) => {
    const lineas = ["# Memoria del proyecto", "", "Regla: prueba.", ""];
    for (let i = 1; i <= 30; i++) lineas.push(`- [aprendizaje] Entrada ${i}. (otro, 2026-12-01)`);
    mkdirSync(join(raiz, "docs"), { recursive: true });
    writeFileSync(join(raiz, "docs", "memoria.md"), lineas.join("\n") + "\n");
    const antes = leer(raiz, "docs/memoria.md");
    const r = anotar(raiz, "changes/x", "decision", "Entrada 31.");
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(leer(raiz, "docs/memoria.md"), antes);
    assert.equal(leer(raiz, "changes/x/notes.md"), null);
  }));

  test("un cambio sin plan.md sale 2 (uso)", () => conProyecto([], (raiz) => {
    const r = anotar(raiz, "changes/inexistente", "decision", "Algo.");
    assert.equal(r.status, 2);
  }));
});

describe("A3: revisar exige registro y valida el formato", () => {
  test("revisar falla sin registro y pasa tras anotar", () => conProyecto(["changes/x"], (raiz) => {
    const sin = cli(["revisar", "changes/x"], raiz);
    assert.equal(sin.status, 1, sin.stdout + sin.stderr);
    assert.equal(anotar(raiz, "changes/x", "decision", "Algo.").status, 0);
    assert.equal(cli(["revisar", "changes/x"], raiz).status, 0);
  }));

  test("revisar pasa tras nada", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(cli(["nada", "changes/x"], raiz).status, 0);
    assert.equal(cli(["revisar", "changes/x"], raiz).status, 0);
  }));

  test("anotar tras nada reemplaza la marca y nada tras anotar la conserva", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(cli(["nada", "changes/x"], raiz).status, 0);
    assert.equal(anotar(raiz, "changes/x", "decision", "Algo.").status, 0);
    const tras = leer(raiz, "changes/x/notes.md");
    assert.match(tras, /^Memoria: anotada$/m);
    assert.doesNotMatch(tras, /Memoria: ninguna/);
    assert.equal(cli(["nada", "changes/x"], raiz).status, 0);
    assert.match(leer(raiz, "changes/x/notes.md"), /^Memoria: anotada$/m);
  }));

  test("revisar nombra la línea mala de docs/memoria.md", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(cli(["nada", "changes/x"], raiz).status, 0);
    mkdirSync(join(raiz, "docs"), { recursive: true });
    writeFileSync(join(raiz, "docs", "memoria.md"),
      "# Memoria del proyecto\n\nRegla: prueba.\n\n- [decision] Bien. (x, 2026-12-07)\n- entrada rota\n");
    const r = cli(["revisar", "changes/x"], raiz);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /docs\/memoria\.md:6\b/);
  }));

  test("podar una entrada no hace fallar revisar", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(anotar(raiz, "changes/x", "decision", "Uno.").status, 0);
    assert.equal(anotar(raiz, "changes/x", "decision", "Dos.").status, 0);
    const podada = leer(raiz, "docs/memoria.md").split("\n").filter((l) => !l.includes("Uno.")).join("\n");
    writeFileSync(join(raiz, "docs", "memoria.md"), podada);
    assert.equal(cli(["revisar", "changes/x"], raiz).status, 0);
  }));

  test("sin verbo, verbo desconocido u opción sin valor salen 2; --help sale 0", () => conProyecto(["changes/x"], (raiz) => {
    assert.equal(cli([], raiz).status, 2);
    assert.equal(cli(["borrar", "changes/x"], raiz).status, 2);
    assert.equal(cli(["anotar", "changes/x", "--tipo"], raiz).status, 2);
    const ayuda = cli(["--help"], raiz);
    assert.equal(ayuda.status, 0);
    assert.match(ayuda.stdout, /anotar/);
    assert.match(ayuda.stdout, /revisar/);
  }));
});
