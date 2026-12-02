// Doctor de la instalación (P14, A1–A3, A5): fixtures reales con install.sh en HOME y proyecto temporales (ayudas.mjs).
import assert from "node:assert/strict";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { RAIZ, caso, doctor, escribirJson, fotografia, hashValor, leerJson, limpiar, temporal } from "./ayudas.mjs";

after(limpiar);

test("A1: instalación sana sale 0 con informe de 40 líneas o menos y siguiente paso", () => {
  const c = caso();
  assert.ok(existsSync(c.marca), "la instalación escribe la marca .claude/flucastr.lock.json");
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error + r.salida);
  assert.ok(r.lineas.length <= 40, `informe de ${r.lineas.length} líneas`);
  assert.match(r.lineas[0], /^OK /);
  assert.match(r.salida, /Siguiente paso:/);
});

test("A2: hook con script inexistente sale ROTO primero, exit 1 y no cambia nada", () => {
  const c = caso();
  const rota = leerJson(c.ajustes);
  const comandos = JSON.stringify(rota).split(path.join(RAIZ, "scripts", "permissions-hook.mjs"));
  assert.ok(comandos.length > 1, "la instalación tiene el hook de permisos");
  writeFileSync(c.ajustes, JSON.stringify(rota).split(path.join(RAIZ, "scripts", "permissions-hook.mjs")).join("/no/existe/permissions-hook.mjs"));
  const antes = fotografia(c.proyecto);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error + r.salida);
  assert.match(r.lineas[0], /^ROTO /);
  assert.match(r.salida, /no existe/);
  assert.deepEqual(fotografia(c.proyecto), antes, "el doctor no cambia nada");
});

test("A3: faltan allow, ajuste de sandbox o hook de progreso: FALTANTE por cada uno, exit 1", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  delete ajustes.permissions.allow;
  delete ajustes.sandbox.autoAllowBashIfSandboxed;
  for (const ev of Object.keys(ajustes.hooks ?? {})) {
    ajustes.hooks[ev] = ajustes.hooks[ev].filter((e) => !JSON.stringify(e).includes("progress-hook.mjs"));
  }
  escribirJson(c.ajustes, ajustes);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error + r.salida);
  assert.match(r.salida, /FALTANTE\s+falta regla allow Bash\(\.\/verify\)/);
  assert.match(r.salida, /FALTANTE\s+falta ajuste de sandbox sandbox\.autoAllowBashIfSandboxed=true/);
  assert.match(r.salida, /FALTANTE\s+falta hook de progreso/);
});

test("A3: instalación desactualizada (la marca coincide con lo instalado) sale ACTUALIZABLE, exit 1", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  ajustes.autoCompactWindow = 5;
  escribirJson(c.ajustes, ajustes);
  const marca = leerJson(c.marca);
  marca.entradas["compactacion|{P}/.claude/settings.local.json|claude"] = hashValor("autoCompactWindow=5");
  escribirJson(c.marca, marca);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error + r.salida);
  assert.match(r.salida, /ACTUALIZABLE\s+compactación automática desactualizado/);
});

test("A3: un valor cambiado por la persona sale EDITADO con diff, exit 3", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  ajustes.autoCompactWindow = 5;
  escribirJson(c.ajustes, ajustes);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 3, r.error + r.salida);
  assert.match(r.salida, /EDITADO\s+compactación automática cambió/);
  assert.match(r.salida, /esperado: autoCompactWindow=/);
  assert.match(r.salida, /real:\s+autoCompactWindow=5/);
});

test("A3: sin marca sale 'instalación sin versión', exit 1", () => {
  const c = caso();
  rmSync(c.marca);
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 1, r.error + r.salida);
  assert.match(r.salida, /SIN VERSIÓN\s+instalación sin versión/);
});

test("A5: proyecto con repos declarados revisa cada repo en su sección", () => {
  const c = caso({ repos: ["api", "web"] });
  const r = doctor(c, [c.proyecto]);
  assert.equal(r.codigo, 0, r.error + r.salida);
  assert.match(r.salida, /== api \(/);
  assert.match(r.salida, /== web \(/);
  assert.match(r.salida, /OK\s+api: instalación sana/);
  assert.match(r.salida, /OK\s+web: instalación sana/);
});

test("sin proyecto git ni AGENTS.md sale 2 con una línea", () => {
  const vacio = temporal("doctor-vacio-");
  const r = doctor({ home: vacio }, [vacio]);
  assert.equal(r.codigo, 2);
  assert.equal(r.salida, "");
  assert.match(r.error, /nada que revisar/);
});
