// Doctor desde una copia del kit con espacios en la ruta (A2): instalar desde esa copia deja una instalación sana
// (exit 0, sin ROTO); si se borra el script de un hook, ROTO nombra su ruta completa, espacios incluidos.
// La copia se arma con la función real copiar_permitidas de install-remote.sh; HOME y proyecto son temporales.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { RAIZ, correr, entornoAislado, limpiar, temporal } from "./ayudas.mjs";

after(limpiar);

const INSTALADOR_REMOTO = path.join(RAIZ, "install-remote.sh");

// Texto exacto de una función de install-remote.sh, desde su cabecera hasta el «}» de cierre en columna 0.
function extraerFuncion(texto, nombre) {
  const lineas = texto.split("\n");
  const inicio = lineas.findIndex(l => l.startsWith(`${nombre}() {`));
  if (inicio === -1) throw new Error(`no encuentro ${nombre}() en install-remote.sh`);
  const fin = lineas.findIndex((l, i) => i > inicio && l === "}");
  if (fin === -1) throw new Error(`${nombre} no cierra en columna 0`);
  return lineas.slice(inicio, fin + 1).join("\n");
}

// Copia del kit en <base>/mi kit (con espacios). Devuelve su ruta.
function prepararKit(base) {
  const funcion = extraerFuncion(readFileSync(INSTALADOR_REMOTO, "utf8"), "copiar_permitidas");
  const script = path.join(base, "copiar.sh");
  writeFileSync(script, `#!/usr/bin/env bash\nset -euo pipefail\n${funcion}\ncopiar_permitidas "$1" "$2"\n`);
  const destino = path.join(base, "mi kit");
  mkdirSync(destino, { recursive: true });
  const r = correr("bash", [script, RAIZ, destino], process.env, base);
  assert.equal(r.status, 0, `copiar_permitidas falló: ${r.stderr}`);
  return destino;
}

// Instalación desde la copia, con HOME temporal y un proyecto con AGENTS.md y verify.
function instalarDesdeCopia() {
  const base = temporal("doctor-espacios-");
  const kit = prepararKit(base);
  const home = path.join(base, "home");
  mkdirSync(path.join(home, ".claude"), { recursive: true });
  const proyecto = path.join(base, "mi proyecto");
  mkdirSync(proyecto);
  writeFileSync(path.join(proyecto, "AGENTS.md"), "# Proyecto de prueba\n\n- Comprobación rápida: `./verify --help`\n");
  writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  const r = correr("bash", [path.join(kit, "install.sh"), "--only", "claude", "--project", proyecto], entornoAislado(home), kit);
  assert.equal(r.status, 0, `install.sh desde la copia falló: ${r.stderr}`);
  return { base, kit, home, proyecto };
}

function doctor(c) {
  return correr(process.execPath, [path.join(c.kit, "runtime", "kit-doctor.mjs"), c.proyecto], entornoAislado(c.home), RAIZ);
}

test("A2: instalación desde la copia con espacios: doctor sale 0 y no informa ROTO", () => {
  const c = instalarDesdeCopia();
  try {
    const r = doctor(c);
    assert.equal(r.status, 0, `doctor salió ${r.status}: ${(r.stdout ?? "").slice(-600)}${r.stderr ?? ""}`);
    assert.doesNotMatch(r.stdout ?? "", /^ROTO /m, `doctor informó ROTO: ${r.stdout}`);
  } finally {
    rmSync(c.base, { recursive: true, force: true });
  }
});

test("A2: con el script de un hook que ya no existe, ROTO nombra su ruta completa, con espacios", () => {
  const c = instalarDesdeCopia();
  try {
    // El doctor arma su referencia desde la copia, así que el script no se borra de ella: el ajuste apunta a una ruta ausente.
    const original = path.join(c.kit, "scripts", "permissions-hook.mjs");
    const ausente = path.join(c.kit, "scripts", "carpeta quitada", "permissions-hook.mjs");
    const ajustes = path.join(c.proyecto, ".claude", "settings.local.json");
    writeFileSync(ajustes, readFileSync(ajustes, "utf8").split(original).join(ausente));
    const r = doctor(c);
    assert.equal(r.status, 1, `doctor salió ${r.status}, se esperaba 1: ${(r.stdout ?? "").slice(-600)}${r.stderr ?? ""}`);
    assert.match(r.stdout ?? "", /^ROTO /m, `sin línea ROTO: ${r.stdout}`);
    assert.ok((r.stdout ?? "").includes(ausente), `ROTO no nombra ${ausente}: ${r.stdout}`);
  } finally {
    rmSync(c.base, { recursive: true, force: true });
  }
});
