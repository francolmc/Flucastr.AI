#!/usr/bin/env node
// Prepara el repo temporal de un caso de la matriz (P22): copia la semilla, hace git init con un commit base
// y escribe el plan en changes/matriz-<id>/plan.md. No crea temporales: el directorio lo pone quien llama.
// Uso: node evals/lanzamiento/matriz/preparar.mjs <id> --dir <ruta>
//   <id>          caso de casos.json (a-feliz, b-defecto, c-adyacente, d-pruebas, e-cierre)
//   --dir <ruta>  directorio nuevo (no debe existir); se crea
//   --help, -h    imprime este uso y sale con 0
// Salida: 0 si prepara; 2 uso, caso desconocido o directorio existente (no escribe nada); 1 si git falla.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const USO = "Uso: node evals/lanzamiento/matriz/preparar.mjs <id> --dir <ruta>\n";

export class UsoError extends Error {}

export function casos() {
  return JSON.parse(readFileSync(join(AQUI, "casos.json"), "utf8")).casos;
}

const ENTORNO = {
  ...process.env,
  GIT_AUTHOR_NAME: "matriz", GIT_AUTHOR_EMAIL: "matriz@local",
  GIT_COMMITTER_NAME: "matriz", GIT_COMMITTER_EMAIL: "matriz@local",
};

function git(dir, args) {
  const r = spawnSync("git", args, { cwd: dir, env: ENTORNO, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} falló: ${r.stderr}`);
}

// Crea el repo del caso y devuelve la ruta de su plan. El plan usa __ID__ en su rama; se sustituye por el id.
export function preparar(id, dirPedido) {
  if (!casos().some((c) => c.id === id)) throw new UsoError(`caso desconocido: ${id}`);
  const dir = resolve(dirPedido);
  if (existsSync(dir)) throw new UsoError(`el directorio ya existe: ${dir}`);
  const semilla = join(AQUI, "casos", id, "semilla");
  const plantilla = join(AQUI, "casos", id, "plan.md");
  mkdirSync(dir, { recursive: true });
  cpSync(semilla, dir, { recursive: true });
  // El plan aprobado va en el commit base: así kit-scope tiene una versión previa del plan para comparar.
  const destino = join(dir, "changes", `matriz-${id}`, "plan.md");
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, readFileSync(plantilla, "utf8").replaceAll("__ID__", id));
  git(dir, ["init", "-q", "-b", "main"]);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "--no-gpg-sign", "-m", "base"]);
  return destino;
}

function principal(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(USO);
    return 0;
  }
  const i = argv.indexOf("--dir");
  const id = argv.find((a, k) => !a.startsWith("-") && (i < 0 || k !== i + 1));
  if (!id || i < 0 || !argv[i + 1]) {
    process.stderr.write(`preparar: faltan argumentos\n${USO}`);
    return 2;
  }
  try {
    const plan = preparar(id, argv[i + 1]);
    process.stdout.write(`${plan}\n`);
    return 0;
  } catch (e) {
    if (e instanceof UsoError) {
      process.stderr.write(`preparar: ${e.message}\n${USO}`);
      return 2;
    }
    process.stderr.write(`preparar: ${e.message}\n`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2));
}
