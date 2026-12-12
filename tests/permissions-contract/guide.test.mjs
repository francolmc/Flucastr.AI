import assert from "node:assert/strict";
import { execFileSyncSeguro } from "../../tools/spawn/sync-seguro.mjs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dir = path.join(os.tmpdir(), "permissions-guide-");

test("guía describe Codex, Claude y Pi sin prometer permisos que el kit no genera", async (t) => {
  const temporal = await mkdtemp(dir);
  t.after(() => rm(temporal, { recursive: true, force: true }));
  const agents = path.join(temporal, "AGENTS.md");
  const reglas = path.join(temporal, "flucastr.rules");
  await writeFile(agents, "Comprobación rápida: `npm test`\nServicio: `docker compose up`\n");
  execFileSyncSeguro(process.execPath, [path.join(raiz, "scripts/resolver.mjs"), "fijar-deny", "codex", reglas, agents], { encoding: "utf8" });

  const contenidoReglas = await readFile(reglas, "utf8");
  const allow = contenidoReglas
    .split(/\n(?=prefix_rule\()/)
    .filter((bloque) => bloque.includes('decision = "allow"'))
    .map((bloque) => JSON.parse(bloque.match(/pattern = (\[[^\n]+\])/)[1]));
  assert.deepEqual(allow, [["ls"]]);

  const guia = await readFile(path.join(raiz, "docs/guide.md"), "utf8");
  const codex = guia.slice(guia.indexOf("## Codex (experimental)"), guia.indexOf("## Plazos en Pi"));
  assert.match(codex, /`allow` únicamente para el prefijo `ls`/i);
  assert.match(codex, /sandbox_mode.*permisos.*heredan/i);
  assert.match(codex, /trusted/i);
  assert.doesNotMatch(codex, /Permitidos \(`allow`, sin pedir permiso\):[\s\S]*?docker compose[\s\S]*?Sin ellos/);
  assert.doesNotMatch(codex, /Reinstala .*para recibirlos/i);
  assert.match(guia, /Claude Code[\s\S]*hook[\s\S]*`normal`/i);
  assert.match(guia, /Pi[\s\S]*(?:no instala|no tiene)[\s\S]*(?:permisos|control)/i);
  assert.match(guia, /configuración efectiva/i);
});
