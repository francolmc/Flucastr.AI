// Inicialización de un proyecto sin el kit (A3, A4, A5 del cambio doctor-inicializar). Cada prueba arma su HOME y su
// proyecto temporales; el plan no escribe, así que compara el árbol antes y después.
import assert from "node:assert/strict";
import { existsSync, lstatSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { RAIZ, caso, correr, doctor, entornoAislado, fotografia, limpiar, temporal } from "./ayudas.mjs";

after(limpiar);

// Proyecto con Git y sin el kit: sin AGENTS.md, verify ni marca. Solo lo que cada prueba añade.
function sinKit({ git = true } = {}) {
  const base = temporal("doctor-inicializar-");
  const home = path.join(base, "home");
  const proyecto = path.join(base, "proyecto");
  mkdirSync(path.join(home, ".claude"), { recursive: true });
  mkdirSync(proyecto);
  if (git) correr("git", ["init", "-q"], entornoAislado(home), proyecto);
  return { home, proyecto };
}

function conOpenspec(c) {
  mkdirSync(path.join(c.proyecto, "openspec", "specs", "nucleo"), { recursive: true });
  writeFileSync(path.join(c.proyecto, "openspec", "specs", "nucleo", "spec.md"), "# Núcleo\n");
}

// A3: el plan lista instalación, creaciones, movimientos, citas de lo movido, y no escribe nada.
test("A3: --init muestra el plan (instalación, creaciones, movimientos, citas) sin escribir", () => {
  const c = sinKit();
  conOpenspec(c);
  writeFileSync(path.join(c.proyecto, "README.md"), "Ver openspec/specs para el detalle.\n");
  const antesProyecto = fotografia(c.proyecto);
  const antesHome = fotografia(c.home);
  const r = doctor(c, ["--init", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.match(r.salida, /install\.sh/, r.salida);
  assert.match(r.salida, /changes\/\.gitkeep/, r.salida);
  assert.match(r.salida, /\.claude\/settings\.local\.json/, r.salida);
  assert.ok(r.salida.includes("openspec/ -> old/openspec/openspec/"), r.salida);
  assert.ok(r.salida.includes("README.md"), r.salida);
  assert.deepEqual(fotografia(c.proyecto), antesProyecto);
  assert.deepEqual(fotografia(c.home), antesHome);
});

// A3: los repos hijos declarados se listan; --init es la única opción de inicio (D-01).
test("A3: el plan lista los repos hijos y acepta el alias --init", () => {
  const c = sinKit();
  writeFileSync(path.join(c.proyecto, "AGENTS.md"), "# Espacio de trabajo\n\nrepos: [api]\n");
  mkdirSync(path.join(c.proyecto, "api"));
  const r = doctor(c, ["--init", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.match(r.salida, /repos hijos: api/, r.salida);
});

// A3: las subcarpetas directas con .git se listan aunque AGENTS.md no las declare; las declaradas no se repiten.
test("A3: el plan lista las subcarpetas con .git no declaradas, sin repetir las declaradas", () => {
  const c = sinKit();
  writeFileSync(path.join(c.proyecto, "AGENTS.md"), "# Espacio de trabajo\n\nrepos: [api]\n");
  mkdirSync(path.join(c.proyecto, "api", ".git"), { recursive: true });
  mkdirSync(path.join(c.proyecto, "web", ".git"), { recursive: true });
  mkdirSync(path.join(c.proyecto, "docs"));
  const r = doctor(c, ["--init", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(r.salida.includes("repos hijos: api, web ("), r.salida);
  assert.ok(!r.salida.includes("docs"), r.salida);
});

// A4: --apply instala, crea changes/, ignora una vez los ajustes locales, mueve OpenSpec y repetir no cambia nada.
test("A4: --init --apply instala, crea changes/, ignora los ajustes locales y mueve OpenSpec", () => {
  const c = sinKit();
  conOpenspec(c);
  const r = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  // El script instala el kit y crea changes/; AGENTS.md y verify los completa la skill (segmento 3).
  for (const f of [".flucastr/lock.json", "changes/.gitkeep"]) {
    assert.ok(existsSync(path.join(c.proyecto, f)), `falta ${f}`);
  }
  const ignorados = readFileSync(path.join(c.proyecto, ".gitignore"), "utf8").split("\n").filter((l) => l === ".claude/settings.local.json");
  assert.equal(ignorados.length, 1, "la línea de ajustes locales debe estar una sola vez");
  assert.ok(!existsSync(path.join(c.proyecto, "openspec")), "openspec/ debe salir de la raíz");
  assert.equal(readFileSync(path.join(c.proyecto, "old", "openspec", "openspec", "specs", "nucleo", "spec.md"), "utf8"), "# Núcleo\n");
  assert.match(r.salida, /--- después de --apply ---/, r.salida);
  const antes = fotografia(c.proyecto);
  const otra = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(otra.codigo, 0, otra.error || otra.salida);
  assert.deepEqual(fotografia(c.proyecto), antes);
});

// A4: el kit v1 se mueve con install.sh --migrate a old/v1/, con el contenido intacto.
test("A4: --apply mueve el kit v1 a old/v1 con su contenido intacto", () => {
  const c = sinKit();
  mkdirSync(path.join(c.proyecto, "definitions"));
  writeFileSync(path.join(c.proyecto, "definitions", "PROJECT.md"), "# Proyecto v1\n");
  mkdirSync(path.join(c.proyecto, "features", "a"), { recursive: true });
  writeFileSync(path.join(c.proyecto, "features", "a", "task-1.md"), "# tarea\n");
  const r = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.equal(readFileSync(path.join(c.proyecto, "old", "v1", "definitions", "PROJECT.md"), "utf8"), "# Proyecto v1\n");
  assert.equal(readFileSync(path.join(c.proyecto, "old", "v1", "features", "a", "task-1.md"), "utf8"), "# tarea\n");
  assert.ok(!existsSync(path.join(c.proyecto, "definitions")), "definitions/ debe salir de la raíz");
});

// A4: si queda un EDITADO global, la aplicación sale 3 y no pisa lo que cambió la persona.
test("A4: --apply con un EDITADO global sale 3 y lo conserva", () => {
  const base = caso();
  writeFileSync(path.join(base.home, ".claude", "agents", "builder.md"), "# cambiado por la persona\n");
  const nuevo = path.join(path.dirname(base.proyecto), "sin-kit");
  mkdirSync(nuevo);
  correr("git", ["init", "-q"], entornoAislado(base.home), nuevo);
  const r = doctor({ home: base.home, proyecto: nuevo }, ["--init", "--apply", nuevo]);
  assert.equal(r.codigo, 3, r.error || r.salida);
  assert.equal(readFileSync(path.join(base.home, ".claude", "agents", "builder.md"), "utf8"), "# cambiado por la persona\n");
});

// A5: un destino que ya existe impide la aplicación: sale 2 y no cambia nada.
test("A5: un destino que ya existe sale 2 sin cambios", () => {
  const c = sinKit();
  conOpenspec(c);
  mkdirSync(path.join(c.proyecto, "old", "openspec", "openspec"), { recursive: true });
  const antes = fotografia(c.proyecto);
  const antesHome = fotografia(c.home);
  const r = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(r.codigo, 2, r.salida);
  assert.match(r.error, /ya existe/, r.error);
  assert.deepEqual(fotografia(c.proyecto), antes);
  assert.deepEqual(fotografia(c.home), antesHome);
});

// A5: el HOME nunca se inicializa: sale 2 sin cambios.
test("A5: el HOME como proyecto sale 2 sin cambios", () => {
  const c = sinKit();
  correr("git", ["init", "-q"], entornoAislado(c.home), c.home);
  mkdirSync(path.join(c.home, "openspec", "specs"), { recursive: true });
  const antes = fotografia(c.home);
  const r = doctor({ home: c.home, proyecto: c.home }, ["--init", "--apply", c.home]);
  assert.equal(r.codigo, 2, r.salida);
  assert.match(r.error, /HOME/, r.error);
  assert.deepEqual(fotografia(c.home), antes);
});

// A5: la raíz del kit se rechaza; la validación es pura, así que no se usa el repo real como proyecto de escritura.
test("A5: la raíz del kit se rechaza como destino", async () => {
  const { motivoRechazo } = await import("../../runtime/doctor/inicializar.mjs");
  const motivo = motivoRechazo(RAIZ, { home: "/no-existe-home", raizKit: RAIZ, movibles: [] });
  assert.match(motivo ?? "", /raíz del kit/, motivo);
});

// A5: un enlace simbólico en la ruta de un resto no se sigue ni se mueve.
test("A5: un openspec que es enlace simbólico no se mueve", () => {
  const c = sinKit();
  const externa = path.join(path.dirname(c.proyecto), "externa");
  mkdirSync(path.join(externa, "specs"), { recursive: true });
  writeFileSync(path.join(externa, "specs", "spec.md"), "# Externo\n");
  symlinkSync(externa, path.join(c.proyecto, "openspec"));
  const r = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.ok(lstatSync(path.join(c.proyecto, "openspec")).isSymbolicLink(), "el enlace debe quedar donde está");
  assert.ok(existsSync(path.join(externa, "specs", "spec.md")), "el destino del enlace no se toca");
  assert.ok(!existsSync(path.join(c.proyecto, "old")), "no debe crearse old/ si no hay movimientos");
});

// A5: openspec/ sin firma es DUDOSO: no se mueve.
test("A5: openspec/ sin firma no se mueve", () => {
  const c = sinKit();
  mkdirSync(path.join(c.proyecto, "openspec"));
  writeFileSync(path.join(c.proyecto, "openspec", "notas.txt"), "sin firma\n");
  const r = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(r.codigo, 0, r.error || r.salida);
  assert.equal(readFileSync(path.join(c.proyecto, "openspec", "notas.txt"), "utf8"), "sin firma\n");
  assert.ok(!existsSync(path.join(c.proyecto, "old")), "no debe crearse old/");
});

// A5: --fix y --init no se combinan; --apply sin --init tampoco. Ambos salen 2 sin cambios.
test("A5: --fix junto a --init sale 2 sin cambios", () => {
  const c = sinKit();
  conOpenspec(c);
  const antes = fotografia(c.proyecto);
  const r = doctor(c, ["--init", "--apply", "--fix", c.proyecto]);
  assert.equal(r.codigo, 2, r.salida);
  assert.match(r.error, /no se combina/, r.error);
  assert.deepEqual(fotografia(c.proyecto), antes);
  const solo = doctor(c, ["--apply", c.proyecto]);
  assert.equal(solo.codigo, 2, solo.salida);
  assert.deepEqual(fotografia(c.proyecto), antes);
});

// A1 (D-01): las opciones en español no existen: salen 2 con «opción desconocida» y no escriben.
test("A1: --inicializar y --aplicar salen 2 con opción desconocida sin escribir", () => {
  const c = sinKit();
  conOpenspec(c);
  const antes = fotografia(c.proyecto);
  const antesHome = fotografia(c.home);
  for (const op of ["--inicializar", "--aplicar"]) {
    const r = doctor(c, [op, c.proyecto]);
    assert.equal(r.codigo, 2, r.salida);
    assert.match(r.error, /opción desconocida/, r.error);
  }
  assert.deepEqual(fotografia(c.proyecto), antes);
  assert.deepEqual(fotografia(c.home), antesHome);
});

// A5: una carpeta sin Git ni AGENTS.md no tiene señales de proyecto: sale 2 sin cambios.
test("A5: una carpeta sin señales de proyecto sale 2 sin cambios", () => {
  const c = sinKit({ git: false });
  const antes = fotografia(c.proyecto);
  const r = doctor(c, ["--init", "--apply", c.proyecto]);
  assert.equal(r.codigo, 2, r.salida);
  assert.match(r.error, /nada que revisar/, r.error);
  assert.deepEqual(fotografia(c.proyecto), antes);
});
