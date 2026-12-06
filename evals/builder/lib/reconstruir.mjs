import { existsSync, lstatSync, mkdtempSync, readFileSync, realpathSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSyncSeguro } from "../../../tools/spawn/sync-seguro.mjs";

const MARCADOR = ".flucastr-reconstruccion";

function ejecutar(comando, args, cwd) {
  const r = spawnSyncSeguro(comando, args, { cwd, encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${comando} ${args[0]} falló: ${String(r.stderr).trim()}`);
  return String(r.stdout).trim();
}

function vaciar(destino) {
  for (const nombre of readdirSync(destino)) rmSync(join(destino, nombre), { recursive: true, force: true });
}

function validarRutaSinEnlaces(raiz) {
  let componente = sep;
  for (const nombre of raiz.split(sep).filter(Boolean)) {
    componente = join(componente, nombre);
    let estado;
    try { estado = lstatSync(componente); } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    if (estado.isSymbolicLink()) throw new Error(`la ruta contiene un componente de enlace simbólico: ${componente}`);
  }
}

export function reconstruir({ fuente = process.cwd(), commit, destino }) {
  if (!commit || !destino) throw new Error("uso: node reconstruir.mjs <commit> <destino-vacío>");
  const raiz = resolve(destino);
  validarRutaSinEnlaces(raiz);
  if (!existsSync(raiz) || !lstatSync(raiz).isDirectory()) {
    throw new Error(`el destino debe ser un directorio existente real: ${raiz}`);
  }
  if (readdirSync(raiz).length) throw new Error(`el destino no está vacío: ${raiz}`);
  const raizFuente = realpathSync(ejecutar("git", ["rev-parse", "--show-toplevel"], fuente));
  const relativa = relative(raizFuente, realpathSync(raiz));
  if (!relativa || (!relativa.startsWith(`..${sep}`) && relativa !== "..")) {
    throw new Error("el destino no puede estar dentro del repositorio fuente");
  }
  const hash = ejecutar("git", ["rev-parse", "--verify", `${commit}^{commit}`], fuente);
  if (!/^[0-9a-f]{40,64}$/i.test(hash)) throw new Error("Git no devolvió un hash de commit válido");
  const temporal = mkdtempSync(join(tmpdir(), "reconstruir-"));
  try {
    const archivo = join(temporal, "commit.tar");
    ejecutar("git", ["archive", "--format=tar", "-o", archivo, hash], fuente);
    ejecutar("tar", ["-xf", archivo, "-C", raiz], fuente);
    ejecutar("git", ["init", "--quiet"], raiz);
    writeFileSync(join(raiz, ".git", "info", "exclude"), `/${MARCADOR}\n`, { flag: "a" });
    writeFileSync(join(raiz, MARCADOR), `${hash}\n`, { flag: "wx" });
    ejecutar("git", ["add", "-A"], raiz);
    ejecutar("git", ["config", "user.name", "reconstruccion"], raiz);
    ejecutar("git", ["config", "user.email", "reconstruccion@local.invalid"], raiz);
    ejecutar("git", ["commit", "--quiet", "--allow-empty", "-m", `copia independiente ${hash}`], raiz);
    return raiz;
  } catch (error) {
    vaciar(raiz);
    throw error;
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

export function limpiar(destino) {
  if (!destino) throw new Error("uso: node reconstruir.mjs --limpiar <destino-marcado>");
  const raiz = resolve(destino);
  validarRutaSinEnlaces(raiz);
  if (!existsSync(raiz) || !lstatSync(raiz).isDirectory()) {
    throw new Error(`la ruta debe ser un directorio real: ${raiz}`);
  }
  const actual = realpathSync(raiz);
  try {
    const fuente = ejecutar("git", ["rev-parse", "--show-toplevel"], process.cwd());
    if (actual === realpathSync(fuente)) throw new Error("no se puede limpiar el repositorio fuente");
  } catch (error) {
    if (error.message === "no se puede limpiar el repositorio fuente") throw error;
  }
  const marcador = join(raiz, MARCADOR);
  if (!existsSync(marcador) || lstatSync(marcador).isSymbolicLink() || !lstatSync(marcador).isFile()) {
    throw new Error(`falta el marcador regular ${MARCADOR}: ${raiz}`);
  }
  const hash = readFileSync(marcador, "utf8").trim();
  if (!/^[0-9a-f]{40,64}$/i.test(hash)) throw new Error("el marcador no contiene un hash completo válido");
  rmSync(raiz, { recursive: true, force: false });
}

function cli(args) {
  if (args[0] === "--limpiar") {
    if (args.length !== 2) throw new Error("uso: node reconstruir.mjs --limpiar <destino-marcado>");
    limpiar(args[1]);
    return;
  }
  if (args.length !== 2) throw new Error("uso: node reconstruir.mjs <commit> <destino-vacío>");
  console.log(reconstruir({ commit: args[0], destino: args[1] }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    cli(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
