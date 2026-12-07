// Doctor --fix con varias herramientas (P14, A1, D-02): reinstalar Claude Code no toca Codex ni Pi del mismo HOME.
// Cada prueba arma su HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales; nunca usa los reales del usuario.
import assert from "node:assert/strict";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { DOCTOR, RAIZ, correr, limpiar, temporal } from "./ayudas.mjs";

after(limpiar);

const INSTALADOR = path.join(RAIZ, "install.sh");

// Entorno aislado: las variables de Codex y Pi apuntan dentro del HOME temporal.
function entorno(home) {
  const env = { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi", "agent") };
  delete env.FLUCASTR_MODELOS;
  return env;
}

// Instala las tres herramientas de verdad (las tres carpetas existen, así que install.sh las detecta).
function armar({ copia }) {
  const base = temporal("doctor-tres-");
  const home = path.join(base, "home");
  const proyecto = path.join(base, "proyecto");
  for (const d of [path.join(home, ".claude"), path.join(home, ".codex"), path.join(home, ".pi", "agent"), proyecto]) mkdirSync(d, { recursive: true });
  writeFileSync(path.join(proyecto, "AGENTS.md"), "# Proyecto de prueba\n\n- Comprobación rápida: `./verify --help`\n");
  writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  const r = correr("bash", [INSTALADOR, ...(copia ? ["--copy"] : []), "--project", proyecto], entorno(home), RAIZ);
  assert.equal(r.status, 0, `install.sh falló: ${r.stderr}`);
  return { home, proyecto };
}

function doctorFix(c) {
  return correr(process.execPath, [DOCTOR, c.proyecto, "--fix"], entorno(c.home), RAIZ);
}

// Lee el manifiesto del HOME temporal: { tipo, ruta, dato, crudo }.
function manifiesto(home) {
  const texto = readFileSync(path.join(home, ".flucastr-ai", "manifiesto.txt"), "utf8");
  return texto.split("\n").filter(Boolean).map((crudo) => {
    const [tipo, ruta = "", dato = ""] = crudo.split("\t");
    return { tipo, ruta, dato, crudo };
  });
}

// Líneas del manifiesto que son de Codex o Pi (y sus lanzadores).
const esDeOtras = (ruta) => /\/\.(codex|pi|agents)\//.test(ruta) || /(^|\/)(pi-|codex-)[^/]*$|\/kit-run$/.test(ruta);

// Contenido de los archivos de Codex y Pi: el árbol completo más los lanzadores registrados en el manifiesto.
function fotografia(dir, base, salida) {
  if (!existsSync(dir)) return salida;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    const clave = path.relative(base, p);
    const st = lstatSync(p);
    if (st.isSymbolicLink()) salida[clave] = `enlace ${readlinkSync(p)}`;
    else if (st.isDirectory()) fotografia(p, base, salida);
    else salida[clave] = readFileSync(p, "utf8");
  }
  return salida;
}

function otras(home) {
  const arbol = {};
  for (const d of [".codex", ".pi", ".agents"]) fotografia(path.join(home, d), home, arbol);
  const lineas = manifiesto(home).filter((l) => esDeOtras(l.ruta)).map((l) => l.crudo).sort();
  const lanzadores = {};
  for (const l of manifiesto(home).filter((x) => esDeOtras(x.ruta) && x.tipo === "archivo" && !x.ruta.includes("/.codex/") && !x.ruta.includes("/.pi/"))) {
    lanzadores[l.ruta] = existsSync(l.ruta) ? readFileSync(l.ruta, "utf8") : "ausente";
  }
  return { arbol, lineas, lanzadores };
}

test("A1 (modo repo): --fix repone un enlace de Claude y deja Codex y Pi byte a byte iguales, con sus líneas en el manifiesto", () => {
  const c = armar({ copia: false });
  const enlace = path.join(c.home, ".claude", "skills", "doctor");
  rmSync(enlace);
  const antes = otras(c.home);
  assert.ok(antes.lineas.length > 0, "la instalación de prueba registra líneas de Codex y Pi");

  const r = doctorFix(c);
  assert.equal(r.status, 0, `--fix debe salir 0: ${r.stdout}${r.stderr}`);
  assert.ok(lstatSync(enlace).isSymbolicLink(), "vuelve el enlace de Claude");

  const despues = otras(c.home);
  assert.deepEqual(despues.arbol, antes.arbol, "los archivos y enlaces de Codex y Pi quedan iguales");
  assert.deepEqual(despues.lanzadores, antes.lanzadores, "los lanzadores de Codex y Pi quedan iguales");
  assert.deepEqual(despues.lineas, antes.lineas, "el manifiesto conserva las líneas de Codex y Pi");
  assert.equal(manifiesto(c.home)[0].ruta, "repo", "el modo sigue en repo");
});

test("A1 (modo descarga): --fix repone un agente de Claude, conserva --copy y deja Codex y Pi byte a byte iguales", () => {
  const c = armar({ copia: true });
  const agente = path.join(c.home, ".claude", "agents", "planner.md");
  rmSync(agente);
  const antes = otras(c.home);
  assert.ok(antes.lineas.length > 0, "la instalación de prueba registra líneas de Codex y Pi");

  const r = doctorFix(c);
  assert.equal(r.status, 0, `--fix debe salir 0: ${r.stdout}${r.stderr}`);
  assert.ok(existsSync(agente), "vuelve el agente de Claude");

  const despues = otras(c.home);
  assert.deepEqual(despues.arbol, antes.arbol, "las copias de Codex y Pi quedan iguales");
  assert.deepEqual(despues.lanzadores, antes.lanzadores, "los lanzadores de Codex y Pi quedan iguales");
  assert.deepEqual(despues.lineas, antes.lineas, "el manifiesto conserva las líneas de Codex y Pi");
  assert.equal(manifiesto(c.home)[0].ruta, "descarga", "el modo sigue en descarga");
});

test("A1 (compactación de Pi): --fix deja el settings.json de Pi tal como lo editó la persona", () => {
  const c = armar({ copia: false });
  const ajustes = path.join(c.home, ".pi", "agent", "settings.json");
  const j = JSON.parse(readFileSync(ajustes, "utf8"));
  assert.ok(j.compaction?.modelOverrides, "install.sh fijó la compactación de Pi");
  j.compaction.modelOverrides["openai/gpt-6.1-sol"].reserveTokens = 50000;
  j.editorPersonal = { tema: "oscuro" };
  writeFileSync(ajustes, `${JSON.stringify(j, null, 2)}\n`);
  rmSync(path.join(c.home, ".claude", "skills", "doctor"));

  const r = doctorFix(c);
  assert.equal(r.status, 3, `--fix debe salir 3 (EDITADO, D-09): ${r.stdout}${r.stderr}`);
  const despues = JSON.parse(readFileSync(ajustes, "utf8"));
  assert.equal(despues.compaction.modelOverrides["openai/gpt-6.1-sol"].reserveTokens, 50000, "la compactación editada se conserva");
  assert.deepEqual(despues.editorPersonal, { tema: "oscuro" }, "los ajustes ajenos de Pi se conservan");
});

// PATH sin la carpeta de ningún `codex`: así install.sh no detecta Codex por el comando y la prueba de Pi queda sola.
function sinCodex() {
  return (process.env.PATH ?? "").split(":").filter((d) => d && !existsSync(path.join(d, "codex"))).join(":");
}

test("A1 (editado): --fix no sobrescribe agentes ni lanzadores de Codex y Pi editados a mano, aunque conserven la cabecera", () => {
  const c = armar({ copia: false });
  const editados = [
    path.join(c.home, ".codex", "agents", "planner.toml"),
    path.join(c.home, ".pi", "agent", "agents", "planner.md"),
    path.join(c.home, ".local", "bin", "pi-planner"),
  ];
  for (const f of editados) writeFileSync(f, `${readFileSync(f, "utf8")}\n# nota de la persona: cambio a mano\n`);
  const antes = editados.map((f) => readFileSync(f, "utf8"));
  rmSync(path.join(c.home, ".claude", "skills", "doctor"));

  const r = doctorFix(c);
  assert.equal(r.status, 3, `--fix debe salir 3 (EDITADO, D-09): ${r.stdout}${r.stderr}`);
  editados.forEach((f, i) => assert.equal(readFileSync(f, "utf8"), antes[i], `se conserva lo editado en ${f}`));
});

test("A1 (carpeta propia): con Pi en PI_CODING_AGENT_DIR propio y sin Codex, --fix conserva Pi y su manifiesto", () => {
  const base = temporal("doctor-pi-propia-");
  const home = path.join(base, "home");
  const piDir = path.join(home, "mi-pi");
  const proyecto = path.join(base, "proyecto");
  for (const d of [path.join(home, ".claude"), piDir, proyecto]) mkdirSync(d, { recursive: true });
  writeFileSync(path.join(proyecto, "AGENTS.md"), "# Proyecto de prueba\n\n- Comprobación rápida: `./verify --help`\n");
  writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  const env = { ...entorno(home), PI_CODING_AGENT_DIR: piDir, CODEX_HOME: path.join(home, ".codex"), PATH: sinCodex() };
  const inst = correr("bash", [INSTALADOR, "--project", proyecto], env, RAIZ);
  assert.equal(inst.status, 0, `install.sh falló: ${inst.stderr}`);
  const agente = path.join(piDir, "agents", "planner.md");
  assert.ok(existsSync(agente), "queda instalado el agente de Pi en su carpeta propia");
  const antes = fotografia(piDir, piDir, {});
  const lineasAntes = manifiesto(home).filter((l) => l.ruta.startsWith(piDir + path.sep)).map((l) => l.crudo);
  assert.ok(lineasAntes.length > 0, "el manifiesto registra Pi en su carpeta propia");
  rmSync(path.join(home, ".claude", "skills", "doctor"));

  const r = correr(process.execPath, [DOCTOR, proyecto, "--fix"], env, RAIZ);
  assert.equal(r.status, 0, `--fix debe salir 0: ${r.stdout}${r.stderr}`);
  assert.deepEqual(fotografia(piDir, piDir, {}), antes, "Pi en su carpeta propia queda igual");
  const lineasDespues = manifiesto(home).filter((l) => l.ruta.startsWith(piDir + path.sep)).map((l) => l.crudo);
  assert.deepEqual(lineasDespues, lineasAntes, "el manifiesto conserva las líneas de Pi");
});
