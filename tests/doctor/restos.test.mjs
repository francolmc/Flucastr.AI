// Doctor: proyecto sin el kit y restos de kits anteriores (A1, A2 del cambio doctor-inicializar). Cada prueba arma
// su HOME y su proyecto temporales; el diagnóstico solo lee, así que cada prueba compara el árbol antes y después.
import assert from "node:assert/strict";
import { lstatSync, mkdirSync, symlinkSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { caso, doctor, fotografia, limpiar, temporal } from "./ayudas.mjs";

after(limpiar);

// Proyecto sin el kit: sin marca, sin hooks y sin reglas de Codex. Solo tiene lo que se pide.
function sinKit({ git = true, agentes = false, verify = false, changes = false } = {}) {
  const base = temporal("doctor-restos-");
  const home = path.join(base, "home");
  const proyecto = path.join(base, "proyecto");
  mkdirSync(path.join(home, ".claude"), { recursive: true });
  mkdirSync(proyecto);
  if (git) mkdirSync(path.join(proyecto, ".git"));
  if (agentes) writeFileSync(path.join(proyecto, "AGENTS.md"), "# Proyecto de prueba\n");
  if (verify) writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  if (changes) mkdirSync(path.join(proyecto, "changes"));
  return { home, proyecto };
}

const lineaQue = (lineas, prefijo) => lineas.filter((l) => l.startsWith(prefijo));

// A1: una sola línea SIN INICIALIZAR en lugar de los hallazgos por entrada.
test("A1: proyecto sin kit da una línea SIN INICIALIZAR, sale 1 y no escribe", () => {
  const c = sinKit();
  const antesProyecto = fotografia(c.proyecto);
  const antesHome = fotografia(c.home);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error || r.salida);
  const sin = lineaQue(r.lineas, "SIN INICIALIZAR");
  assert.equal(sin.length, 1, r.salida);
  for (const falta of ["AGENTS.md", "verify", "changes/"]) assert.ok(sin[0].includes(falta), `${falta} no está en: ${sin[0]}`);
  // Lo de Claude Code del proyecto no sale por entrada; los FALTANTE que quedan son globales (~/), que se mantienen.
  for (const l of lineaQue(r.lineas, "FALTANTE")) assert.ok(l.includes("~/"), r.salida);
  assert.match(r.salida, /--init/);
  assert.deepEqual(fotografia(c.proyecto), antesProyecto);
  assert.deepEqual(fotografia(c.home), antesHome);
});

// A1 (devuelto): en un proyecto sin kit, los hallazgos globales se mantienen: un EDITADO global sale 3.
test("A1: un proyecto sin kit mantiene el EDITADO global y sale 3", () => {
  const c = caso();
  writeFileSync(path.join(c.home, ".claude", "agents", "builder.md"), "# cambiado por la persona\n");
  const nuevo = path.join(path.dirname(c.proyecto), "sin-kit");
  mkdirSync(path.join(nuevo, ".git"), { recursive: true });
  const r = doctor(c, [nuevo]);
  assert.equal(r.codigo, 3, r.error || r.salida);
  assert.equal(lineaQue(r.lineas, "SIN INICIALIZAR").length, 1, r.salida);
  assert.ok(lineaQue(r.lineas, "EDITADO").length >= 1, r.salida);
});

// A1 (devuelto): en un proyecto sin kit, las líneas de Pi se mantienen (D-06).
test("A1: un proyecto sin kit mantiene la línea de Pi", () => {
  const c = sinKit();
  mkdirSync(path.join(c.home, ".pi", "agent"), { recursive: true });
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error || r.salida);
  assert.equal(lineaQue(r.lineas, "SIN INICIALIZAR").length, 1, r.salida);
  assert.ok(lineaQue(r.lineas, "Pi:").length >= 1, r.salida);
});

// A1 (ejemplo): con openspec/specs/, el informe muestra el resto y el siguiente paso.
test("A1: proyecto con .git y openspec/specs/ muestra SIN INICIALIZAR, RESTOS y el siguiente paso", () => {
  const c = sinKit();
  mkdirSync(path.join(c.proyecto, "openspec", "specs"), { recursive: true });
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error || r.salida);
  assert.equal(lineaQue(r.lineas, "SIN INICIALIZAR").length, 1, r.salida);
  assert.ok(r.lineas.includes(`${"RESTOS".padEnd(13)}OpenSpec: openspec/`), r.salida);
  assert.ok(r.lineas.some((l) => l.startsWith("Siguiente paso:") && l.includes("--init")), r.salida);
});

// A2: los restos se informan y no cambian el código de un proyecto sano.
test("A2: un proyecto sano con openspec/ firmado sale 0 y lista RESTOS", () => {
  const c = caso();
  mkdirSync(path.join(c.proyecto, "openspec", "specs", "nucleo"), { recursive: true });
  writeFileSync(path.join(c.proyecto, "openspec", "specs", "nucleo", "spec.md"), "# Núcleo\n");
  const antes = fotografia(c.proyecto);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(lineaQue(r.lineas, "RESTOS").some((l) => l.includes("OpenSpec")), r.salida);
  assert.equal(lineaQue(r.lineas, "SIN INICIALIZAR").length, 0, r.salida);
  assert.deepEqual(fotografia(c.proyecto), antes);
});

// A2: openspec/ sin firma es ambiguo: DUDOSO, sin cambiar el código.
test("A2: openspec/ sin firma se informa como DUDOSO y sale 0", () => {
  const c = caso();
  mkdirSync(path.join(c.proyecto, "openspec"));
  writeFileSync(path.join(c.proyecto, "openspec", "notas.txt"), "sin firma\n");
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(lineaQue(r.lineas, "DUDOSO").length >= 1, r.salida);
});

// A2: una línea OPENSPEC:START en AGENTS.md da AVISO; el script no edita ese archivo.
test("A2: un bloque OPENSPEC:START en AGENTS.md da AVISO sin editarlo", () => {
  const c = caso();
  appendFileSync(path.join(c.proyecto, "AGENTS.md"), "\n<!-- OPENSPEC:START -->\nbloque antiguo\n<!-- OPENSPEC:END -->\n");
  const antes = fotografia(c.proyecto);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(lineaQue(r.lineas, "AVISO").length >= 1, r.salida);
  assert.deepEqual(fotografia(c.proyecto), antes);
});

// A2: restos del kit v1 con su firma: RESTOS, sin cambiar el código.
test("A2: restos del kit v1 con firma se informan como RESTOS y sale 0", () => {
  const c = caso();
  mkdirSync(path.join(c.proyecto, "definitions"));
  writeFileSync(path.join(c.proyecto, "definitions", "PROJECT.md"), "# Proyecto v1\n");
  mkdirSync(path.join(c.proyecto, "features", "a"), { recursive: true });
  writeFileSync(path.join(c.proyecto, "features", "a", "task-1.md"), "# tarea\n");
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(lineaQue(r.lineas, "RESTOS").some((l) => l.includes("v1")), r.salida);
});

// A2: el diagnóstico no sigue enlaces simbólicos; el enlace queda donde está.
test("A2: un openspec que es enlace simbólico no cuenta como firmado", () => {
  const c = caso();
  const externa = path.join(path.dirname(c.proyecto), "externa");
  mkdirSync(path.join(externa, "specs"), { recursive: true });
  writeFileSync(path.join(externa, "specs", "spec.md"), "# Externo\n");
  symlinkSync(externa, path.join(c.proyecto, "openspec"));
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(!r.lineas.some((l) => l.startsWith("RESTOS") && l.includes("openspec")), r.salida);
  assert.ok(lstatSync(path.join(c.proyecto, "openspec")).isSymbolicLink());
});

// Borde: carpeta vacía sin Git ni AGENTS.md sigue saliendo 2 con «nada que revisar».
test("borde: carpeta vacía sin Git sale 2 con «nada que revisar»", () => {
  const c = sinKit({ git: false });
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 2, r.salida);
  assert.match(r.error, /nada que revisar/);
});
