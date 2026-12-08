// Invocación desde otro proyecto (A1): cada comando del kit, llamado por su ruta completa desde un proyecto
// externo, responde con su salida y su código. La copia va en una ruta con espacios y también se llega por enlace
// simbólico (la misma función copiar_permitidas de install-remote.sh que usa tests/kit/instalacion.test.mjs).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const INSTALADOR = path.join(RAIZ, "install-remote.sh");

// Texto exacto de una función de install-remote.sh, desde su cabecera hasta el «}» de cierre en columna 0.
function extraerFuncion(texto, nombre) {
  const lineas = texto.split("\n");
  const inicio = lineas.findIndex(l => l.startsWith(`${nombre}() {`));
  assert.notEqual(inicio, -1, `no encuentro ${nombre}() en install-remote.sh`);
  const fin = lineas.findIndex((l, i) => i > inicio && l === "}");
  assert.notEqual(fin, -1, `${nombre} no cierra en columna 0`);
  return lineas.slice(inicio, fin + 1).join("\n");
}

function correrSeguro(comando, args, opciones = {}) {
  return spawnSyncSeguro(comando, args, { encoding: "utf8", timeout: 120_000, maxBuffer: 16 * 1024 * 1024, ...opciones });
}

// Copia del kit en <base>/mi kit (con espacios) y enlace <base>/enlace-kit hacia ella.
function prepararCopia(base) {
  const funcion = extraerFuncion(readFileSync(INSTALADOR, "utf8"), "copiar_permitidas");
  const script = path.join(base, "copiar.sh");
  writeFileSync(script, `#!/usr/bin/env bash\nset -euo pipefail\n${funcion}\ncopiar_permitidas "$1" "$2"\n`);
  const destino = path.join(base, "mi kit");
  mkdirSync(destino, { recursive: true });
  const r = correrSeguro("bash", [script, RAIZ, destino]);
  assert.equal(r.status, 0, `copiar_permitidas falló: ${r.stderr}`);
  const enlace = path.join(base, "enlace-kit");
  symlinkSync(destino, enlace, "dir");
  return { destino, enlace };
}

// HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales: ningún comando toca la configuración real.
function entornoAislado(base) {
  const home = path.join(base, "home");
  mkdirSync(home, { recursive: true });
  return { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi"), FLUCASTR_ORIGEN: "" };
}

// Sin modelos ni red: solo invocaciones sin plan real. codigo y salida son lo que cada comando dice hoy.
// repo: el proyecto del caso es un repositorio Git (la huella de verificación lo exige); el resto, carpeta sin Git.
const CASOS = [
  { ruta: "scripts/kit-verificado.mjs", args: ["estado", "--nivel", "rapida"], repo: true, codigo: 1, salida: /verificar: motivo=sin_resultado/ },
  { ruta: "scripts/kit-verificado.mjs", args: ["nada"], codigo: 2, salida: /uso: kit-verificado/ },
  { ruta: "scripts/kit-termino-codex.mjs", args: [], codigo: 2, salida: /uso:/ },
  { ruta: "runtime/kit-doctor.mjs", args: [], codigo: 2, salida: /kit doctor:/ },
  { ruta: "scripts/kit-nota.mjs", args: [], codigo: 2, salida: /faltan argumentos/ },
  { ruta: "scripts/kit-status.mjs", args: [], codigo: 2, salida: /falta el plan/ },
  { ruta: "scripts/kit-await.mjs", args: [], codigo: 2, salida: /falta el plan/ },
  { ruta: "scripts/kit-preflight.mjs", args: [], codigo: 2, salida: /falta el plan/ },
  { ruta: "scripts/kit-escalera.mjs", args: [], codigo: 2, salida: /falta el plan/ },
  { ruta: "scripts/kit-run.mjs", args: [], codigo: 2, salida: /falta el plan/ },
  { ruta: "scripts/review-plan.mjs", args: [], codigo: 2, salida: /indica exactamente un archivo/ },
  { ruta: "scripts/kit", args: [], codigo: 2, salida: /falta el subcomando/ },
];

function ejecutar(kit, caso, proyecto, env) {
  const ruta = path.join(kit, caso.ruta);
  const [comando, args] = caso.ruta.endsWith(".mjs") ? ["node", [ruta, ...caso.args]] : [ruta, caso.args];
  return correrSeguro(comando, args, { cwd: proyecto, env, timeout: 60_000 });
}

for (const [via, clave] of [["copia directa", "destino"], ["enlace simbólico", "enlace"]]) {
  test(`A1: desde un proyecto externo, por ${via} con espacios, cada comando responde con su salida y su código`, () => {
    const base = mkdtempSync(path.join(os.tmpdir(), "kit-fuera-"));
    try {
      const copia = prepararCopia(base);
      const proyectos = { plano: path.join(base, "mi proyecto"), repo: path.join(base, "mi repo") };
      for (const p of Object.values(proyectos)) mkdirSync(p, { recursive: true });
      const git = correrSeguro("git", ["init", "-q"], { cwd: proyectos.repo });
      assert.equal(git.status, 0, `git init falló: ${git.stderr}`);
      writeFileSync(path.join(proyectos.repo, "a.txt"), "x\n");
      const env = entornoAislado(base);
      for (const caso of CASOS) {
        const r = ejecutar(copia[clave], caso, caso.repo ? proyectos.repo : proyectos.plano, env);
        const texto = `${r.stdout ?? ""}${r.stderr ?? ""}`;
        assert.equal(r.status, caso.codigo, `${caso.ruta} ${caso.args.join(" ")} salió ${r.status}: ${texto.slice(-400)}`);
        assert.match(texto, caso.salida, `${caso.ruta}: salida sin ${caso.salida}: ${texto.slice(-400)}`);
      }
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });
}

test("A1: importar un módulo del kit no ejecuta su principal, aunque argv[1] sea otro archivo", () => {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-fuera-"));
  try {
    const copia = prepararCopia(base);
    const modulos = ["scripts/kit-verificado.mjs", "scripts/kit-termino-codex.mjs", "runtime/kit-doctor.mjs"];
    const importador = path.join(base, "importador.mjs");
    const lineas = modulos.map(m => `import ${JSON.stringify(pathToFileURL(path.join(copia.enlace, m)).href)};`);
    writeFileSync(importador, `${lineas.join("\n")}\nconsole.log("importado");\n`);
    const r = correrSeguro("node", [importador], { cwd: base, env: entornoAislado(base) });
    assert.equal(r.status, 0, `importar salió ${r.status}: ${(r.stderr ?? "").slice(-400)}`);
    assert.equal((r.stdout ?? "").trim(), "importado", `importar imprimió: ${r.stdout}`);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
