// B116: reinstalling removes what the previous kit left, and only that.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const temp = mkdtempSync(join(tmpdir(), 'flucastr-previous-'));
try {
  const home = join(temp, 'home');
  const bin = join(home, '.local/bin');
  const at = (path) => join(home, path);
  const put = (path, text) => { mkdirSync(dirname(at(path)), { recursive: true }); writeFileSync(at(path), text); return at(path); };
  const link = (path, target) => { mkdirSync(dirname(at(path)), { recursive: true }); symlinkSync(target, at(path)); return at(path); };
  const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
  const there = (path) => { try { lstatSync(path); return true; } catch { return false; } };

  const agent = put('.claude/agents/planner.md', 'old planner');
  const edited = put('.pi/agent/agents/builder.md', 'old builder, edited by the person');
  const own = put('.claude/agents/mine.md', 'mine');
  const outside = join(temp, 'outside.md');
  writeFileSync(outside, 'outside');
  const broken = link('.claude/skills/doctor', join(temp, 'gone/core/skills/doctor'));
  put('skills-of-mine/x', 'x');
  const reused = link('.claude/skills/diagnose', at('skills-of-mine'));
  const staleCommand = link('.local/bin/flucastr-check', join(temp, 'flucastr/kit/bin/flucastr-check'));
  const foreign = link('.local/bin/other', join(temp, 'nowhere'));
  put('.flucastr-ai/marca.json', JSON.stringify({ archivos: { [agent]: hash('old planner'), [edited]: hash('old builder'), [outside]: hash('outside') } }));
  put('.flucastr-ai/manifiesto.txt', [
    'modo\trepo', `archivo\t${agent}\t`, `archivo\t${edited}\t`, `archivo\t${outside}\t`, `enlace\t${broken}\t`,
    `enlace\t${reused}\t`, `archivo\t${home}/../outside.md\t`, `enlace\t${at('.agents/skills/absent')}\t`, `deny\t${own}\tRead(.env)`,
  ].join('\n'));

  const env = { PATH: process.env.PATH, HOME: home, FLUCASTR_HOME: join(home, '.flucastr'), FLUCASTR_BIN: bin, PI_CODING_AGENT_DIR: join(home, '.pi/agent') };
  const install = () => spawnSync(join(kit, 'install.sh'), [], { env, encoding: 'utf8' });
  const first = install();
  assert.equal(first.status, 0, first.stderr);
  assert.ok(![agent, broken, staleCommand].some(there), 'leftovers are removed');
  assert.ok([edited, own, outside, reused, foreign].every(there), 'changed, own, outside and foreign entries stay');
  assert.match(first.stdout, /Removed 3 leftovers of the previous version:/);
  assert.ok(first.stdout.includes(`Kept, because they changed or could not be removed:\n  ${edited}\n  ${reused}`), first.stdout);
  assert.ok(existsSync(at('.flucastr-ai/manifiesto.txt')), 'the old state folder is not touched');

  const second = install();
  assert.equal(second.status, 0, second.stderr);
  assert.doesNotMatch(second.stdout, /Removed/);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log('previous version: reinstalling removes its leftovers and keeps what is not its own');
