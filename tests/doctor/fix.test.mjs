// Doctor --fix (P14, A3 y A4): reinstala con install.sh y repara solo lo del kit. Lo EDITADO no se toca; cada
// fixture usa HOME y proyecto temporales (ayudas.mjs), nunca el HOME real.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { RAIZ, caso, doctor, escribirJson, fotografia, leerJson, limpiar } from "./ayudas.mjs";

after(limpiar);

const cuenta = (texto, aguja) => texto.split(aguja).length - 1;

test("A3: --fix agrega allow, ajuste de sandbox y hook de progreso faltantes; la segunda corrida sale 0", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  delete ajustes.permissions.allow;
  delete ajustes.sandbox.autoAllowBashIfSandboxed;
  for (const ev of Object.keys(ajustes.hooks ?? {})) {
    ajustes.hooks[ev] = ajustes.hooks[ev].filter((e) => !JSON.stringify(e).includes("progress-hook.mjs"));
  }
  escribirJson(c.ajustes, ajustes);

  const r = doctor(c, [c.proyecto, "--fix"]);
  assert.equal(r.codigo, 0, r.error + r.salida);
  assert.match(r.salida, /--fix: haría lo siguiente/);
  assert.match(r.salida, /--- después de --fix ---/);

  const despues = leerJson(c.ajustes);
  assert.ok(despues.permissions.allow.includes("Bash(./verify)"), "vuelve la regla allow");
  assert.equal(despues.sandbox.autoAllowBashIfSandboxed, true, "vuelve el ajuste de sandbox");
  assert.ok(JSON.stringify(despues).includes("progress-hook.mjs"), "vuelve el hook de progreso");

  const segunda = doctor(c, [c.proyecto]);
  assert.equal(segunda.codigo, 0, segunda.error + segunda.salida);
});

test("A4: --fix repara el hook roto, no toca lo EDITADO y sale 3", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  ajustes.autoCompactWindow = 5;
  const original = JSON.stringify(ajustes);
  escribirJson(c.ajustes, JSON.parse(original.split(path.join(RAIZ, "scripts", "permissions-hook.mjs")).join("/no/existe/permissions-hook.mjs")));

  const r = doctor(c, [c.proyecto, "--fix"]);
  assert.equal(r.codigo, 3, r.error + r.salida);
  assert.match(r.salida, /EDITADO\s+compactación automática cambió/);

  const despues = leerJson(c.ajustes);
  assert.equal(despues.autoCompactWindow, 5, "el valor EDITADO se conserva");
  const texto = JSON.stringify(despues);
  assert.ok(!texto.includes("/no/existe/"), "la ruta rota se reescribe");
  assert.ok(texto.includes(path.join(RAIZ, "scripts", "permissions-hook.mjs")), "el hook apunta al script del kit");

  const segunda = doctor(c, [c.proyecto]);
  assert.equal(segunda.codigo, 3, "lo EDITADO sigue reportado tras --fix");
});

test("A4: --fix no duplica reglas ni hooks y conserva lo que la persona añadió", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  ajustes.permissions.allow.push("Bash(make test)");
  escribirJson(c.ajustes, ajustes);
  const mio = path.join(c.proyecto, ".claude", "mio.json");
  writeFileSync(mio, '{"nota":"no es del kit"}\n');
  const antes = JSON.stringify(leerJson(c.ajustes));
  const hooksAntes = cuenta(antes, "permissions-hook.mjs");

  const rota = JSON.stringify(leerJson(c.ajustes)).split(path.join(RAIZ, "scripts", "permissions-hook.mjs")).join("/no/existe/permissions-hook.mjs");
  writeFileSync(c.ajustes, rota);
  const r = doctor(c, [c.proyecto, "--fix"]);
  assert.equal(r.codigo, 0, r.error + r.salida);

  const despues = JSON.stringify(leerJson(c.ajustes));
  assert.equal(cuenta(despues, "permissions-hook.mjs"), hooksAntes, "no duplica el hook de permisos");
  assert.equal(cuenta(despues, '"Bash(./verify)"'), 1, "no duplica la regla del verify");
  assert.equal(cuenta(despues, '"Bash(make test)"'), 1, "conserva la regla de la persona");
  assert.equal(readFileSync(mio, "utf8"), '{"nota":"no es del kit"}\n', "no toca archivos que no son del kit");
});

test("A4: --fix respeta un hook EDITADO: el cambio de la persona queda y sale 3", () => {
  const c = caso();
  const ajustes = leerJson(c.ajustes);
  for (const lista of Object.values(ajustes.hooks ?? {})) {
    for (const entrada of lista) {
      for (const h of entrada.hooks ?? []) {
        if (typeof h.command === "string" && h.command.includes("permissions-hook.mjs")) h.timeout = 999;
      }
    }
  }
  escribirJson(c.ajustes, ajustes);

  const r = doctor(c, [c.proyecto, "--fix"]);
  assert.equal(r.codigo, 3, r.error + r.salida);
  const despues = leerJson(c.ajustes);
  const timeouts = Object.values(despues.hooks ?? {})
    .flat()
    .flatMap((e) => e.hooks ?? [])
    .filter((h) => typeof h.command === "string" && h.command.includes("permissions-hook.mjs"))
    .map((h) => h.timeout);
  assert.ok(timeouts.length > 0 && timeouts.every((t) => t === 999), `el timeout de la persona se conserva: ${timeouts}`);
});

test("--fix sin nada que reparar sale 0 y no escribe", () => {
  const c = caso();
  const antes = fotografia(c.proyecto);
  const r = doctor(c, [c.proyecto, "--fix"]);
  assert.equal(r.codigo, 0, r.error + r.salida);
  assert.doesNotMatch(r.salida, /install\.sh/);
  assert.deepEqual(fotografia(c.proyecto), antes, "no cambia nada si la instalación está sana");
});
