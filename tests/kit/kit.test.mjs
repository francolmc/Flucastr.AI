// Punto de entrada único (A1, A2, A3): `scripts/kit <sub>` iguala a la ruta vieja en stdout, stderr y código,
// con un caso de error y, salvo run, otro que no sea de uso. Sin subcomando o desconocido: uso y código 2.
// SIGTERM a kit termina también el hijo. Una copia mutada que devuelve siempre 0 debe ser detectada.
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";
import { spawn } from "node:child_process";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const KIT = path.join(RAIZ, "scripts", "kit.mjs");
const KIT_SH = path.join(RAIZ, "scripts", "kit");
const VERDE = path.join(RAIZ, "tests", "kit-check", "fixtures", "verde.md");
const TEMPORALES = [];
after(() => {
  for (const d of TEMPORALES) rmSync(d, { recursive: true, force: true });
});

function correr(comando, args, env, cwd = RAIZ) {
  return spawnSyncSeguro(comando, args, {
    encoding: "utf8",
    timeout: 120_000,
    maxBuffer: 16 * 1024 * 1024,
    cwd,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// Temporal propio por prueba: HOME aislado, copia del plan verde y carpetas para report.
function preparar() {
  const base = mkdtempSync(path.join(os.tmpdir(), "kit-sub-"));
  TEMPORALES.push(base);
  const home = path.join(base, "home");
  mkdirSync(home, { recursive: true });
  mkdirSync(path.join(base, "obs"), { recursive: true });
  mkdirSync(path.join(base, "vacio", "changes"), { recursive: true });
  mkdirSync(path.join(base, "changes", "x"), { recursive: true });
  const plan = path.join(base, "changes", "x", "plan.md");
  copyFileSync(VERDE, plan);
  const env = { ...process.env, HOME: home, CODEX_HOME: path.join(home, ".codex"), PI_CODING_AGENT_DIR: path.join(home, ".pi"), FLUCASTR_ORIGEN: "" };
  return { base, plan, env };
}

// Cada caso: subcomando, ruta vieja (prefijo de argumentos de node), argumentos y código esperado.
function casos(b) {
  return [
    { sub: "run", viejo: ["scripts/kit-run.mjs"], args: [], codigo: 2 },
    { sub: "await", viejo: ["scripts/kit-await.mjs"], args: [], codigo: 2 },
    { sub: "await", viejo: ["scripts/kit-await.mjs"], args: [b.plan, "--hasta", "1", "--raiz", b.base], codigo: 3 },
    { sub: "check", viejo: ["scripts/kit-check.mjs"], args: [path.join(b.base, "no.md")], codigo: 2 },
    { sub: "check", viejo: ["scripts/kit-check.mjs"], args: [VERDE], codigo: 0 },
    { sub: "scope", viejo: ["scripts/kit-scope.mjs"], args: [], codigo: 2 },
    { sub: "scope", viejo: ["scripts/kit-scope.mjs"], args: [VERDE, "--base", "no-existe"], codigo: 3 },
    { sub: "close", viejo: ["scripts/kit-close.mjs"], args: [], codigo: 2 },
    { sub: "close", viejo: ["scripts/kit-close.mjs"], args: [VERDE], codigo: 3 },
    { sub: "escalera", viejo: ["scripts/kit-escalera.mjs"], args: [], codigo: 2 },
    { sub: "escalera", viejo: ["scripts/kit-escalera.mjs"], args: [b.plan, "--resuelto", "--revision-aprobada"], codigo: 0 },
    { sub: "report", viejo: ["scripts/runs-report.mjs"], args: ["--raiz", path.join(b.base, "obs")], codigo: 2 },
    { sub: "report", viejo: ["scripts/runs-report.mjs"], args: ["--raiz", path.join(b.base, "vacio")], codigo: 0 },
    { sub: "ventanas", viejo: ["scripts/resolver.mjs", "ventanas"], args: ["--x"], codigo: 2 },
    { sub: "ventanas", viejo: ["scripts/resolver.mjs", "ventanas"], args: [], codigo: 1 },
  ];
}

// Un temporal de muestra solo para listar los casos; cada prueba prepara el suyo.
const muestra = preparar();
const LISTA = casos(muestra);
rmSync(muestra.base, { recursive: true, force: true });

LISTA.forEach((caso, i) => {
  test(`kit ${caso.sub} caso ${i + 1}: igual que ${caso.viejo.join(" ")} y código ${caso.codigo}`, () => {
    const b = preparar();
    try {
      const { args } = casos(b)[i];
      const viejo = correr(process.execPath, [path.join(RAIZ, caso.viejo[0]), ...caso.viejo.slice(1), ...args], b.env, b.base);
      const nuevo = correr(process.execPath, [KIT, caso.sub, ...args], b.env, b.base);
      assert.equal(nuevo.stdout, viejo.stdout, `stdout difiere de ${caso.viejo.join(" ")}`);
      assert.equal(nuevo.stderr, viejo.stderr, `stderr difiere de ${caso.viejo.join(" ")}`);
      assert.equal(nuevo.status, viejo.status, `código difiere de ${caso.viejo.join(" ")}`);
      assert.equal(nuevo.status, caso.codigo, `código ${nuevo.status}, esperado ${caso.codigo}`);
    } finally {
      rmSync(b.base, { recursive: true, force: true });
    }
  });
});

test("sin subcomando o con uno desconocido: uso en stderr y código 2", () => {
  const b = preparar();
  try {
    const sin = correr(process.execPath, [KIT], b.env, b.base);
    assert.equal(sin.status, 2);
    assert.match(sin.stderr, /Uso:/);
    assert.equal(sin.stdout, "");
    const desconocido = correr(process.execPath, [KIT, "inventado"], b.env, b.base);
    assert.equal(desconocido.status, 2);
    assert.match(desconocido.stderr, /desconocido/);
    assert.match(desconocido.stderr, /Uso:/);
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});

const SUBCOMANDOS = ["run", "await", "check", "scope", "close", "escalera", "evidence", "report", "ventanas", "doctor", "estado", "matriz", "memoria"];

test("--help lista todos los subcomandos, uno por línea, y sale 0 (A1)", () => {
  const b = preparar();
  try {
    const r = correr(process.execPath, [KIT, "--help"], b.env, b.base);
    assert.equal(r.status, 0);
    for (const s of SUBCOMANDOS) {
      assert.match(r.stdout, new RegExp(`^\\s*${s}\\b`, "m"), `falta ${s} en --help`);
    }
    const coincidencias = SUBCOMANDOS.filter(s => new RegExp(`^\\s*(${s})\\b`, "m").test(r.stdout)).length;
    assert.ok(coincidencias >= 5, "--help debe listar al menos cinco subcomandos");
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});

test("scripts/kit es ejecutable y --help equivale a kit.mjs", () => {
  assert.ok((statSync(KIT_SH).mode & 0o111) !== 0, "scripts/kit no es ejecutable");
  const b = preparar();
  try {
    const sh = correr("bash", [KIT_SH, "--help"], b.env, b.base);
    const js = correr(process.execPath, [KIT, "--help"], b.env, b.base);
    assert.equal(sh.status, 0);
    assert.equal(sh.stdout, js.stdout);
    assert.equal(sh.stderr, js.stderr);
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});

const LIMITE_CIERRE_MS = 5_000;
const esperar = ms => new Promise(r => setTimeout(r, ms));

// Lanza `archivoKit` con un await de 30 s en su propio grupo de procesos, manda SIGTERM a kit y mide si el hijo
// cierra sus salidas (`close`, que solo llega cuando el hijo, heredero de stdout y stderr, termina) dentro del límite.
// Al salir mata el grupo entero: no quedan procesos vivos, aunque la copia mutada haya dejado el hijo huérfano.
async function sigtermAKit(archivoKit, b) {
  const hijo = spawn(process.execPath, [archivoKit, "await", b.plan, "--hasta", "30", "--raiz", b.base], { cwd: b.base, env: b.env, stdio: ["ignore", "pipe", "pipe"], detached: true });
  hijo.stdout.resume();
  hijo.stderr.resume();
  const salidaKit = new Promise(r => hijo.on("exit", (codigo, señal) => r({ codigo, señal })));
  const cerrado = new Promise(r => hijo.on("close", () => r(true)));
  try {
    await esperar(800);
    hijo.kill("SIGTERM");
    const kit = await salidaKit;
    const hijoCerro = await Promise.race([cerrado, esperar(LIMITE_CIERRE_MS).then(() => false)]);
    return { ...kit, hijoCerro };
  } finally {
    try { process.kill(-hijo.pid, "SIGKILL"); } catch { /* el grupo ya no existe */ }
  }
}

test("SIGTERM a kit termina también el hijo: kit sale por SIGTERM y el hijo cierra sus salidas (A3)", async () => {
  const b = preparar();
  try {
    const r = await sigtermAKit(KIT, b);
    assert.equal(r.señal, "SIGTERM", `kit salió con código ${r.codigo}, señal ${r.señal}`);
    assert.equal(r.hijoCerro, true, `el hijo no cerró sus salidas en ${LIMITE_CIERRE_MS} ms`);
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});

test("una copia de kit sin reenvío de señales es detectada: el hijo sigue vivo tras SIGTERM (A3)", async () => {
  const b = preparar();
  try {
    const fuente = readFileSync(KIT, "utf8");
    const raizLiteral = JSON.stringify(RAIZ.replace(/\/$/, ""));
    const conRaiz = fuente.replace('resolve(dirname(fileURLToPath(import.meta.url)), "..")', raizLiteral);
    const sinReenvio = conRaiz.replace("for (const [señal, manejador] of manejadores) process.on(señal, manejador);", "");
    assert.notEqual(conRaiz, fuente, "la mutación de la raíz no se aplicó: revisar el texto de kit.mjs");
    assert.notEqual(sinReenvio, conRaiz, "la mutación del reenvío no se aplicó: revisar el texto de kit.mjs");
    const mutante = path.join(b.base, "kit-sin-reenvio.mjs");
    writeFileSync(mutante, sinReenvio);
    const real = await sigtermAKit(KIT, b);
    const falso = await sigtermAKit(mutante, b);
    assert.equal(real.hijoCerro, true, "la copia real debía cerrar el hijo");
    assert.equal(falso.hijoCerro, false, "la copia sin reenvío debía dejar el hijo vivo y fue aceptada");
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});

test("scripts/kit resuelve enlaces (absoluto, relativo y en cadena) con rutas con espacios antes de buscar kit.mjs (A1)", () => {
  const b = preparar();
  try {
    const bin = path.join(b.base, "ruta con espacios", "bin");
    mkdirSync(bin, { recursive: true });
    const absoluto = path.join(bin, "kit-absoluto");
    symlinkSync(KIT_SH, absoluto);
    const relativo = path.join(bin, "kit-relativo");
    symlinkSync(path.relative(bin, KIT_SH), relativo);
    const cadena = path.join(bin, "kit-cadena");
    symlinkSync("kit-relativo", cadena);
    const referencia = correr(process.execPath, [KIT, "--help"], b.env, b.base);
    assert.equal(referencia.status, 0);
    for (const enlace of [absoluto, relativo, cadena]) {
      const r = correr(enlace, ["--help"], b.env, b.base);
      assert.equal(r.status, 0, `${path.basename(enlace)}: código ${r.status}; stderr: ${r.stderr}`);
      assert.equal(r.stdout, referencia.stdout, `${path.basename(enlace)}: stdout difiere de kit.mjs`);
    }
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});

test("una copia mutada que devuelve siempre 0 es detectada por la comparación", () => {
  const b = preparar();
  try {
    const fuente = readFileSync(KIT, "utf8");
    const raizLiteral = JSON.stringify(RAIZ.replace(/\/$/, ""));
    const mutada = fuente
      .replace('resolve(dirname(fileURLToPath(import.meta.url)), "..")', raizLiteral)
      .replace("process.exitCode = codigo;", "process.exitCode = 0;");
    assert.notEqual(mutada, fuente, "la mutación no se aplicó: revisar el texto de kit.mjs");
    const mutante = path.join(b.base, "kit-mutante.mjs");
    writeFileSync(mutante, mutada);
    const real = correr(process.execPath, [KIT, "check", path.join(b.base, "no.md")], b.env, b.base);
    const falso = correr(process.execPath, [mutante, "check", path.join(b.base, "no.md")], b.env, b.base);
    assert.equal(real.status, 2);
    assert.notEqual(falso.status, real.status, "la mutación debe cambiar el código y la comparación debe verlo");
  } finally {
    rmSync(b.base, { recursive: true, force: true });
  }
});
