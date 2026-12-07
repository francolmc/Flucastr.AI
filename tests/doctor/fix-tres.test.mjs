// Doctor --fix con las tres herramientas y la marca global (P14, A5, D-04): repara lo antiguo, roto o faltante de
// Claude Code, Codex y Pi, y conserva lo EDITADO. Cada prueba arma su HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { DOCTOR, RAIZ, correr, limpiar, temporal } from "./ayudas.mjs";

after(limpiar);

const INSTALADOR = path.join(RAIZ, "install.sh");
const DESINSTALADOR = path.join(RAIZ, "uninstall.sh");

// Entorno aislado: las variables de Codex y Pi apuntan dentro del HOME temporal.
function entorno(home) {
  const env = { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi", "agent") };
  delete env.FLUCASTR_MODELOS;
  return env;
}

// Instala las tres herramientas de verdad (las tres carpetas existen, así que install.sh las detecta).
function armar() {
  const base = temporal("doctor-tres-marca-");
  const home = path.join(base, "home");
  const proyecto = path.join(base, "proyecto");
  for (const d of [path.join(home, ".claude"), path.join(home, ".codex"), path.join(home, ".pi", "agent"), proyecto]) mkdirSync(d, { recursive: true });
  writeFileSync(path.join(proyecto, "AGENTS.md"), "# Proyecto de prueba\n\n- Comprobación rápida: `./verify --help`\n");
  writeFileSync(path.join(proyecto, "verify"), "#!/bin/sh\necho ok\n", { mode: 0o755 });
  const r = correr("bash", [INSTALADOR, "--project", proyecto], entorno(home), RAIZ);
  assert.equal(r.status, 0, `install.sh falló: ${r.stderr}`);
  return { home, proyecto };
}

function doctor(c, args = []) {
  return correr(process.execPath, [DOCTOR, c.proyecto, ...args], entorno(c.home), RAIZ);
}

const marcaDe = (home) => path.join(home, ".flucastr-ai", "marca.json");
const huella = (bytes) => createHash("sha256").update(bytes).digest("hex").slice(0, 16);
const leerMarca = (home) => JSON.parse(readFileSync(marcaDe(home), "utf8"));

// Simula una versión antigua del kit: el archivo tiene `bytes` y la marca global dice que el kit lo escribió así.
function kitEscribio(home, ruta, bytes) {
  writeFileSync(ruta, bytes);
  const m = leerMarca(home);
  m.archivos[ruta] = huella(bytes);
  writeFileSync(marcaDe(home), `${JSON.stringify(m, null, 2)}\n`);
}

// Simula una edición a mano: añade una nota y deja la marca como estaba (la marca no cambia).
function editar(ruta) {
  writeFileSync(ruta, `${readFileSync(ruta, "utf8")}\n# nota de la persona: cambio a mano\n`);
}

// Contenido de todo el árbol de Claude Code, Codex y Pi (enlaces por su destino), para comprobar que nada cambió.
function fotografia(dir, base, salida = {}) {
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
const arbolDe = (home) => fotografia(path.join(home, ".claude"), home, fotografia(path.join(home, ".codex"), home, fotografia(path.join(home, ".pi"), home)));

const agenteClaude = (c) => path.join(c.home, ".claude", "agents", "planner.md");
const agenteCodex = (c) => path.join(c.home, ".codex", "agents", "planner.toml");
const agentePi = (c) => path.join(c.home, ".pi", "agent", "agents", "planner.md");

test("A5: con las tres herramientas, --fix repara lo antiguo, lo roto y lo faltante; la segunda corrida sale 0", () => {
  const c = armar();
  // Antiguo: un agente de cada herramienta con la versión anterior que el kit escribió.
  for (const f of [agenteClaude(c), agenteCodex(c), agentePi(c)]) kitEscribio(c.home, f, "# flucastr-ai:generado\n# versión anterior del kit\n");
  // Roto: el enlace de la skill de Pi apunta a un destino que no existe. Faltante: el enlace de Claude Code.
  const enlacePi = path.join(c.home, ".pi", "agent", "skills", "doctor");
  rmSync(enlacePi);
  symlinkSync(path.join(c.home, "no-existe"), enlacePi);
  rmSync(path.join(c.home, ".claude", "skills", "doctor"));

  const antes = doctor(c);
  assert.equal(antes.status, 1, `antes de --fix hay corregibles: ${antes.stdout}${antes.stderr}`);
  assert.match(antes.stdout, /ACTUALIZABLE\s+Codex: /, "Codex antiguo sale ACTUALIZABLE");
  assert.match(antes.stdout, /ACTUALIZABLE\s+Pi: /, "Pi antiguo sale ACTUALIZABLE");
  assert.match(antes.stdout, /ROTO\s+Pi: /, "el enlace roto de Pi sale ROTO");

  const r = doctor(c, ["--fix"]);
  assert.equal(r.status, 0, `--fix repara todo: ${r.stdout}${r.stderr}`);
  for (const f of [agenteClaude(c), agenteCodex(c), agentePi(c)]) assert.ok(!readFileSync(f, "utf8").includes("versión anterior"), `se renueva ${f}`);
  assert.ok(lstatSync(enlacePi).isSymbolicLink() && readlinkSync(enlacePi) !== path.join(c.home, "no-existe"), "el enlace de Pi vuelve a su destino");
  assert.ok(lstatSync(path.join(c.home, ".claude", "skills", "doctor")).isSymbolicLink(), "vuelve el enlace de Claude Code");
  assert.ok(leerMarca(c.home).archivos[agenteCodex(c)], "la marca global registra el agente de Codex renovado");

  const antesSegunda = arbolDe(c.home);
  const segunda = doctor(c);
  assert.equal(segunda.status, 0, `la segunda corrida sale 0: ${segunda.stdout}`);
  assert.deepEqual(arbolDe(c.home), antesSegunda, "la segunda corrida no escribe nada");
});

test("A5: --fix conserva los agentes EDITADOS de las tres herramientas aunque tengan la cabecera; sale 3", () => {
  const c = armar();
  const editados = [agenteClaude(c), agenteCodex(c), agentePi(c)];
  for (const f of editados) editar(f);
  const antes = editados.map((f) => readFileSync(f, "utf8"));

  const r = doctor(c, ["--fix"]);
  assert.equal(r.status, 3, `EDITADO sale 3 tras --fix: ${r.stdout}${r.stderr}`);
  editados.forEach((f, i) => assert.equal(readFileSync(f, "utf8"), antes[i], `se conserva lo editado en ${f}`));
  assert.match(r.stdout, /EDITADO\s+Codex: /, "el agente de Codex editado sale EDITADO");
  assert.match(r.stdout, /EDITADO\s+Pi: /, "el agente de Pi editado sale EDITADO");
});

test("A5: install.sh registra la marca global en el manifiesto y uninstall.sh la borra", () => {
  const c = armar();
  assert.ok(existsSync(marcaDe(c.home)), "install.sh escribe ~/.flucastr-ai/marca.json");
  const manifiesto = readFileSync(path.join(c.home, ".flucastr-ai", "manifiesto.txt"), "utf8");
  assert.ok(manifiesto.includes(`archivo\t${marcaDe(c.home)}`), "el manifiesto registra la marca global");
  assert.ok(Object.keys(leerMarca(c.home).archivos).length > 0, "la marca registra archivos del kit");

  const r = correr("bash", [DESINSTALADOR, "--quiet"], entorno(c.home), RAIZ);
  assert.equal(r.status, 0, `uninstall.sh falla: ${r.stderr}`);
  assert.ok(!existsSync(marcaDe(c.home)), "uninstall.sh borra la marca global");
});

test("A5: sin marca global (instalación anterior), un agente de Claude cambiado sale EDITADO y dice bash install.sh; no se toca", () => {
  const c = armar();
  writeFileSync(agenteClaude(c), "# flucastr-ai:generado\n# versión anterior del kit\n");
  rmSync(marcaDe(c.home));
  const antes = readFileSync(agenteClaude(c), "utf8");

  const r = doctor(c, ["--fix"]);
  assert.equal(r.status, 3, `sin marca, lo que cambió sale EDITADO: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /EDITADO\s+.*planner/, "el agente sale EDITADO");
  assert.match(r.stdout, /bash install\.sh/, "el informe indica reinstalar con bash install.sh");
  assert.equal(readFileSync(agenteClaude(c), "utf8"), antes, "no se toca sin marca");
});
