// B116: removes what the previous kit (v2) installed outside this kit, as listed in its own manifest.
// Only links it made and files still identical to what it wrote; anything changed is kept and named.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readlinkSync, readdirSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const home = homedir();
const state = join(home, '.flucastr-ai');
const binDir = process.argv[2];
const read = (file) => { try { return readFileSync(file, 'utf8'); } catch { return ''; } };
const stat = (path) => { try { return lstatSync(path); } catch { return null; } };
let written = {};
try { written = JSON.parse(read(join(state, 'marca.json'))).archivos ?? {}; } catch {}
const removed = [];
const kept = [];
const remove = (path) => { try { unlinkSync(path); removed.push(path); } catch (error) { kept.push(`${path} (${error.code})`); } };
const unchanged = (path) => createHash('sha256').update(read(path)).digest('hex').slice(0, 16) === written[path];

for (const line of read(join(state, 'manifiesto.txt')).split('\n')) {
  const [type, path] = line.split('\t');
  if ((type !== 'enlace' && type !== 'archivo') || !path || resolve(path) !== path) continue;
  if (!path.startsWith(`${home}/`) || path.startsWith(`${state}/`)) continue;
  const found = stat(path);
  if (!found) continue;
  const ours = type === 'enlace'
    ? found.isSymbolicLink() && (!existsSync(path) || /\/(core\/skills\/[^/]+|templates)$/.test(readlinkSync(path)))
    : found.isFile() && unchanged(path);
  if (ours) remove(path);
  else kept.push(path);
}
// Command links of this kit whose command no longer exists.
for (const name of binDir && existsSync(binDir) ? readdirSync(binDir) : []) {
  const link = join(binDir, name);
  if (stat(link)?.isSymbolicLink() && !existsSync(link) && readlinkSync(link).endsWith(`/kit/bin/${name}`)) remove(link);
}
const list = (paths) => paths.map((path) => `  ${path}`).join('\n');
if (removed.length) console.log(`Removed ${removed.length} leftovers of the previous version:\n${list(removed)}`);
if (kept.length) console.log(`Kept, because they changed or could not be removed:\n${list(kept)}`);
