import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { spawnSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { limpiar, reconstruir } from "../../evals/builder/lib/reconstruir.mjs";

function git(cwd, args) {
  const r = spawnSyncSeguro("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} falló: ${r.stderr}`);
  return r.stdout.trim();
}

function repo(dir) {
  mkdirSync(dir, { recursive: true });
  git(dir, ["init", "--quiet"]);
  git(dir, ["config", "user.name", "prueba"]);
  git(dir, ["config", "user.email", "prueba@local.invalid"]);
  mkdirSync(join(dir, "src"));
  writeFileSync(join(dir, "src/app.js"), "caso\n");
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "--quiet", "-m", "caso"]);
  return git(dir, ["rev-parse", "HEAD"]);
}

async function temporal(fn) {
  const raiz = mkdtempSync(join(tmpdir(), "reconstruir-prueba-"));
  try { return await fn(raiz); } finally { rmSync(raiz, { recursive: true, force: true }); }
}

const MARCADOR = ".flucastr-reconstruccion";

test("reconstruir: extrae el commit en un repo independiente y no altera el estado fuente", () =>
  temporal((raiz) => {
    const fuente = join(raiz, "fuente");
    const hash = repo(fuente);
    const estadoAntes = git(fuente, ["status", "--porcelain=v1"]);
    const destino = join(raiz, "destino");
    mkdirSync(destino);
    assert.equal(reconstruir({ fuente, commit: hash, destino }), destino);
    assert.equal(readFileSync(join(destino, "src/app.js"), "utf8"), "caso\n");
    assert.equal(readFileSync(join(destino, MARCADOR), "utf8").trim(), hash);
    assert.equal(git(destino, ["rev-parse", "--show-toplevel"]), destino);
    assert.ok(existsSync(join(destino, ".git")));
    assert.equal(git(destino, ["status", "--porcelain=v1"]), "");
    assert.equal(git(fuente, ["status", "--porcelain=v1"]), estadoAntes);
  }));

test("reconstruir: commit inválido, destino no vacío y destino dentro de la fuente se rechazan intactos", () =>
  temporal((raiz) => {
    const fuente = join(raiz, "fuente");
    const hash = repo(fuente);
    const dentro = join(fuente, "destino");
    mkdirSync(dentro);
    assert.throws(() => reconstruir({ fuente, commit: hash, destino: dentro }), /dentro del repositorio fuente/);
    assert.deepEqual(readdirSync(dentro), []);
    rmSync(dentro, { recursive: true });
    const vacio = join(raiz, "vacio");
    mkdirSync(vacio);
    assert.throws(() => reconstruir({ fuente, commit: "no-existe", destino: vacio }), /rev-parse|no-existe|falló/);
    assert.deepEqual(readdirSync(vacio), []);
    const ocupado = join(raiz, "ocupado");
    mkdirSync(ocupado);
    writeFileSync(join(ocupado, "mantener"), "dato");
    assert.throws(() => reconstruir({ fuente, commit: "no-existe", destino: ocupado }), /no está vacío/);
    assert.equal(readFileSync(join(ocupado, "mantener"), "utf8"), "dato");
  }));

test("reconstruir: falla al extraer y retira solo lo creado en el destino", () =>
  temporal((raiz) => {
    const fuente = join(raiz, "fuente");
    const hash = repo(fuente);
    const destino = join(raiz, "destino");
    mkdirSync(destino);
    const bin = join(raiz, "bin");
    mkdirSync(bin);
    const gitReal = process.env.PATH.split(":").map((p) => join(p, "git")).find((p) => existsSync(p));
    assert.ok(gitReal);
    writeFileSync(join(bin, "git"), `#!/bin/sh\nexec '${gitReal}' "$@"\n`);
    writeFileSync(join(bin, "tar"), "#!/bin/sh\nwhile [ $# -gt 0 ]; do if [ \"$1\" = \"-C\" ]; then shift; echo parcial > \"$1/creado\"; fi; shift; done\nexit 1\n");
    chmodSync(join(bin, "git"), 0o755);
    chmodSync(join(bin, "tar"), 0o755);
    const anterior = process.env.PATH;
    try {
      process.env.PATH = `${bin}:${anterior}`;
      assert.throws(() => reconstruir({ fuente, commit: hash, destino }), /tar -xf falló/);
    } finally { process.env.PATH = anterior; }
    assert.deepEqual(readdirSync(destino), []);
  }));

test("limpiar: rechaza destinos sin marcador y enlaces simbólicos, limpia el destino marcado sin seguir enlaces", () =>
  temporal((raiz) => {
    const sinMarca = join(raiz, "sin-marca");
    mkdirSync(sinMarca);
    assert.throws(() => limpiar(sinMarca), /marcador/);
    const fuente = join(raiz, "fuente");
    const hash = repo(fuente);
    writeFileSync(join(fuente, MARCADOR), `${hash}\n`);
    const previo = process.cwd();
    try {
      process.chdir(fuente);
      assert.throws(() => limpiar(fuente), /repositorio fuente/);
    } finally { process.chdir(previo); }
    rmSync(join(fuente, MARCADOR));
    const destino = join(raiz, "destino");
    mkdirSync(destino);
    reconstruir({ fuente, commit: hash, destino });
    const fuera = join(raiz, "fuera.txt");
    writeFileSync(fuera, "conservar");
    symlinkSync(fuera, join(destino, "enlace"));
    limpiar(destino);
    assert.ok(!existsSync(destino));
    assert.equal(readFileSync(fuera, "utf8"), "conservar");

    const real = join(raiz, "real");
    mkdirSync(real);
    symlinkSync(real, join(raiz, "ruta-enlace"));
    assert.throws(() => limpiar(join(raiz, "ruta-enlace")), /enlace simbólico/);

    const destinoPadre = join(raiz, "destino-real");
    mkdirSync(destinoPadre);
    symlinkSync(destinoPadre, join(raiz, "padre-enlace"));
    const destinoAnidado = join(raiz, "padre-enlace", "copia");
    mkdirSync(join(destinoPadre, "copia"));
    assert.throws(() => reconstruir({ fuente, commit: hash, destino: destinoAnidado }), /enlace simbólico/);
    assert.deepEqual(readdirSync(join(destinoPadre, "copia")), []);

    const destinoMarcado = join(destinoPadre, "marcado");
    mkdirSync(destinoMarcado);
    writeFileSync(join(destinoMarcado, MARCADOR), `${hash}\n`);
    assert.throws(() => limpiar(join(raiz, "padre-enlace", "marcado")), /enlace simbólico/);
    assert.equal(readFileSync(join(destinoMarcado, MARCADOR), "utf8").trim(), hash);
    const markerDir = join(raiz, "marker-enlace");
    mkdirSync(markerDir);
    writeFileSync(fuera, `${hash}\n`);
    symlinkSync(fuera, join(markerDir, MARCADOR));
    assert.throws(() => limpiar(markerDir), /marcador regular/);
    assert.ok(existsSync(fuera));
  }));

test("CLI: imprime la ruta y limpia únicamente un directorio marcado", () =>
  temporal((raiz) => {
    const fuente = join(raiz, "fuente");
    const hash = repo(fuente);
    const destino = join(raiz, "destino");
    mkdirSync(destino);
    const script = fileURLToPath(new URL("../../evals/builder/lib/reconstruir.mjs", import.meta.url));
    const creado = spawnSyncSeguro(process.execPath, [script, hash, destino], { cwd: fuente, encoding: "utf8" });
    assert.equal(creado.status, 0, creado.stderr);
    assert.equal(creado.stdout.trim(), destino);
    const borrado = spawnSyncSeguro(process.execPath, [script, "--limpiar", destino], { cwd: fuente, encoding: "utf8" });
    assert.equal(borrado.status, 0, borrado.stderr);
    assert.ok(!existsSync(destino));
  }));
