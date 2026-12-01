import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSyncSeguro } from "../spawn/sync-seguro.mjs";

// Huella del árbol de trabajo: estado de git, diff contra HEAD y contenido de cada archivo listado.
// null si no hay git. Sirve para detectar que el revisor escribió algo.
function fingerprintTree(raiz, dependencias = {}) {
  const ejecutar = dependencias.spawn ?? spawnSyncSeguro;
  const lstat = dependencias.lstat ?? lstatSync;
  const readFile = dependencias.readFile ?? readFileSync;
  const top = ejecutar("git", ["rev-parse", "--show-toplevel"], { cwd: raiz, encoding: "utf8" });
  if (top.status !== 0) return null;
  const base = top.stdout.trim();
  // changes/ queda fuera: editar planes o escribir progress.jsonl no cuenta como cambio del builder (core/contracts/verification.md).
  const fuera = [".", ":(exclude,top)changes/**"];
  const st = ejecutar("git", ["status", "--porcelain=v1", "-uall", "--", ...fuera], { cwd: raiz, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const df = ejecutar("git", ["diff", "HEAD", "--", ...fuera], { cwd: raiz, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const h = createHash("sha256");
  const lineasConContenido = [];
  for (const linea of (st.stdout ?? "").split("\n")) {
    const ruta = linea.slice(3).split(" -> ").pop();
    if (!ruta) continue;
    const p = join(base, ruta);
    let stat;
    try {
      stat = lstat(p);
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    // Untracked device nodes are volatile sandbox artifacts. Do not open them;
    // tracked devices and symlinks still follow the normal read/error path.
    if (linea.startsWith("?? ") && (stat.isCharacterDevice() || stat.isBlockDevice())) continue;
    lineasConContenido.push(linea);
    h.update(readFile(p));
  }
  h.update(lineasConContenido.join("\n"));
  h.update(df.stdout ?? "");
  return h.digest("hex");
}

export { fingerprintTree };
