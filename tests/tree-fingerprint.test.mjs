import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fingerprintTree } from "../tools/run/tree-fingerprint.mjs";
import { spawnSyncSeguro } from "../tools/spawn/sync-seguro.mjs";

function repoTemporal(t) {
  const raiz = mkdtempSync(join(tmpdir(), "huella-arbol-"));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  const git = args => {
    const r = spawnSyncSeguro("git", args, { cwd: raiz, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  };
  git(["init", "-q"]);
  return { raiz, git };
}

test("fingerprintTree omite dispositivos sin seguimiento, pero detecta archivos y enlaces seguidos", t => {
  const { raiz, git } = repoTemporal(t);
  const inicial = fingerprintTree(raiz);
  writeFileSync(join(raiz, "regular.txt"), "uno\n");
  const conRegular = fingerprintTree(raiz);
  assert.notEqual(conRegular, inicial, "un archivo regular nuevo debe alterar la huella");

  writeFileSync(join(raiz, "objetivo.txt"), "primero\n");
  symlinkSync("objetivo.txt", join(raiz, "enlace.txt"));
  const conEnlace = fingerprintTree(raiz);
  writeFileSync(join(raiz, "objetivo.txt"), "segundo\n");
  assert.notEqual(fingerprintTree(raiz), conEnlace, "el contenido seguido a través del enlace debe alterar la huella");

  const dispositivo = join(raiz, "dispositivo");
  const antesDispositivo = fingerprintTree(raiz);
  const creado = spawnSyncSeguro("mknod", [dispositivo, "c", "1", "3"], { encoding: "utf8" });
  if (creado.status !== 0) {
    t.skip(`no se pudo crear dispositivo en este entorno: ${creado.stderr.trim()}`);
    return;
  }
  assert.equal(fingerprintTree(raiz), antesDispositivo, "un dispositivo sin seguimiento no debe alterar la huella ni provocar lectura");
});

test("fingerprintTree filtra del hash el estado de dispositivos sin seguimiento y no los abre", t => {
  const raiz = "/repo";
  const ejecutar = estado => (_comando, args) => {
    if (args[0] === "rev-parse") return { status: 0, stdout: `${raiz}\\n` };
    if (args[0] === "status") return { status: 0, stdout: estado };
    return { status: 0, stdout: "" };
  };
  const vacia = fingerprintTree(raiz, { spawn: ejecutar("") });
  let abiertas = 0;
  const conDispositivo = fingerprintTree(raiz, {
    spawn: ejecutar("?? device\\n"),
    lstat: () => ({ isCharacterDevice: () => true, isBlockDevice: () => false }),
    readFile: () => { abiertas++; throw new Error("no debe abrir el dispositivo"); },
  });
  assert.equal(conDispositivo, vacia, "el estado untracked del dispositivo tampoco debe alterar la huella");
  assert.equal(abiertas, 0, "el dispositivo no se abre");

  const conRegular = fingerprintTree(raiz, {
    spawn: (_comando, args) => ({ status: 0, stdout: args[0] === "rev-parse" ? `${raiz}\\n` : args[0] === "status" ? "?? regular\\n" : "" }),
    lstat: () => ({ isCharacterDevice: () => false, isBlockDevice: () => false }),
    readFile: () => Buffer.from("regular"),
  });
  assert.notEqual(conRegular, vacia, "los archivos regulares siguen afectando la huella");
});

test("fingerprintTree conserva el error al seguir un enlace a un archivo ilegible", t => {
  const { raiz, git } = repoTemporal(t);
  const objetivo = join(raiz, "oculto.txt");
  const enlace = join(raiz, "enlace.txt");
  writeFileSync(objetivo, "fixture de permisos\n");
  const exclusiones = join(raiz, "exclusiones-locales");
  git(["config", "--local", "core.excludesFile", exclusiones]);
  writeFileSync(exclusiones, "/oculto.txt\n");
  symlinkSync("oculto.txt", enlace);
  chmodSync(objetivo, 0o000);
  assert.throws(() => fingerprintTree(raiz), error => error.code === "EACCES");
});
