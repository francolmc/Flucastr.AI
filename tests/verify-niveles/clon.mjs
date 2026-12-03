// Ayuda de las pruebas de niveles: copia el árbol de trabajo a un temporal con su propio repo git.
// origin/main apunta al commit base, así --cambios ve solo lo que cada prueba toque después de clonar.
// conClon limpia su temporal en finally, también si la prueba falla.
import { cpSync, lstatSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function conClon(fn) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'verify-niveles-'));
  try {
    const excluir = /(^|[\\/])(\.git|node_modules|pruebas)([\\/]|$)/;
    // Los dispositivos, sockets y FIFOs (p. ej. los que un sandbox deja en .claude/) no son parte del árbol: no se copian.
    const especial = (src) => { try { const st = lstatSync(src); return st.isCharacterDevice() || st.isBlockDevice() || st.isFIFO() || st.isSocket(); } catch { return false; } };
    cpSync(RAIZ, dir, { recursive: true, filter: (src) => !excluir.test(src.slice(RAIZ.length)) && !especial(src) });
    const env = {
      ...process.env,
      GIT_AUTHOR_NAME: 'prueba', GIT_AUTHOR_EMAIL: 'prueba@local',
      GIT_COMMITTER_NAME: 'prueba', GIT_COMMITTER_EMAIL: 'prueba@local',
    };
    const git = (args) => {
      const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      if (r.status !== 0) throw new Error(`git ${args.join(' ')} falló: ${r.stderr}`);
    };
    git(['init', '-q']);
    git(['add', '-A']);
    git(['commit', '-q', '--no-gpg-sign', '-m', 'base']);
    git(['update-ref', 'refs/remotes/origin/main', 'HEAD']);
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
