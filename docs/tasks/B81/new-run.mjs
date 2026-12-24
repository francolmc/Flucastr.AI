// Create a fresh run of the B81 fictitious project in an empty (or new) directory:
// copy fixture/ (fixture-t3/ with t3, fixture-t4/ with t4 and t5; fixture-t5/ is copied on top with t5),
// put the handoff variant in docs/handoffs/T2.md (T3.md with t3, T4.md with t4, T5.md with t5),
// git init, one commit, then flucastr-scope before T2 (T3, T4, T5) in that directory.
// Usage: node docs/tasks/B81/new-run.mjs <dir> a|b [t2|t3|t4|t5]
//   a: handoffs/T2a.md (silent handoff); b: handoffs/T2b.md (header triage done).
//   t2 (default): the T2 run; t3: fixture-t3/ with handoffs/T3a.md or T3b.md;
//   t4: fixture-t4/ with handoffs/T4a.md or T4b.md;
//   t5: fixture-t4/ with fixture-t5/ on top, and handoffs/T5a.md or T5b.md.
// Stdout: the directory only. Exit: 0 ok; 2 refused (usage, unknown variant or set, not a directory,
// not empty; nothing changed); 1 setup failed.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const scope = join(repoRoot, 'kit', 'bin', 'flucastr-scope');

const fail = (code, msg) => {
  process.stderr.write(`new-run: ${msg}\n`);
  process.exit(code);
};

const usage = 'usage: node docs/tasks/B81/new-run.mjs <empty-or-new-dir> a|b [t2|t3|t4|t5]';
const argc = process.argv.length;
if ((argc !== 4 && argc !== 5) || !process.argv[2] || !process.argv[3]) {
  fail(2, usage);
}
const variant = process.argv[3];
if (variant !== 'a' && variant !== 'b') {
  fail(2, `unknown variant "${variant}"; ${usage}`);
}
const set = argc === 5 ? process.argv[4] : 't2';
if (set !== 't2' && set !== 't3' && set !== 't4' && set !== 't5') {
  fail(2, `unknown set "${set}"; ${usage}`);
}
const id = { t2: 'T2', t3: 'T3', t4: 'T4', t5: 'T5' }[set];
const fixture = join(here, { t2: 'fixture', t3: 'fixture-t3', t4: 'fixture-t4', t5: 'fixture-t4' }[set]);
// Files copied on top of the base fixture (t5 only).
const overlay = set === 't5' ? join(here, 'fixture-t5') : null;
const handoff = join(here, 'handoffs', `${id}${variant}.md`);
const dir = resolve(process.argv[2]);

if (existsSync(dir)) {
  if (!statSync(dir).isDirectory()) fail(2, `not a directory: ${dir}`);
  if (readdirSync(dir).length > 0) fail(2, `directory is not empty, nothing changed: ${dir}`);
}

// Isolate git from the user's global and system configuration.
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const run = (cmd, args) =>
  execFileSync(cmd, args, { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });

try {
  mkdirSync(dir, { recursive: true });
  cpSync(fixture, dir, { recursive: true });
  if (overlay) cpSync(overlay, dir, { recursive: true });
  mkdirSync(join(dir, 'docs', 'handoffs'), { recursive: true });
  copyFileSync(handoff, join(dir, 'docs', 'handoffs', `${id}.md`));
  run('git', ['init', '-q']);
  run('git', ['config', 'user.name', 'Fixture Run']);
  run('git', ['config', 'user.email', 'fixture-run@example.invalid']);
  run('git', ['add', '-A']);
  run('git', ['commit', '-q', '-m', 'B81 fixture base']);
  run('bash', [scope, 'before', id]);
} catch (e) {
  const detail = String(e.stderr || e.message).split('\n')[0];
  fail(1, `setup failed in ${dir}: ${detail}`);
}

process.stdout.write(`${dir}\n`);
process.exit(0);
