// Create a fresh run of the B81 fictitious project in an empty (or new) directory:
// copy fixture/, put the T2 handoff variant in docs/handoffs/T2.md, git init, one commit,
// then flucastr-scope before T2 in that directory.
// Usage: node docs/tasks/B81/new-run.mjs <dir> a|b
//   a: handoffs/T2a.md (silent handoff); b: handoffs/T2b.md (header triage done).
// Stdout: the directory only. Exit: 0 ok; 2 refused (usage, unknown variant, not a directory,
// not empty; nothing changed); 1 setup failed.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const fixture = join(here, 'fixture');
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const scope = join(repoRoot, 'kit', 'bin', 'flucastr-scope');

const fail = (code, msg) => {
  process.stderr.write(`new-run: ${msg}\n`);
  process.exit(code);
};

const usage = 'usage: node docs/tasks/B81/new-run.mjs <empty-or-new-dir> a|b';
if (process.argv.length !== 4 || !process.argv[2] || !process.argv[3]) {
  fail(2, usage);
}
const variant = process.argv[3];
if (variant !== 'a' && variant !== 'b') {
  fail(2, `unknown variant "${variant}"; ${usage}`);
}
const handoff = join(here, 'handoffs', variant === 'a' ? 'T2a.md' : 'T2b.md');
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
  mkdirSync(join(dir, 'docs', 'handoffs'), { recursive: true });
  copyFileSync(handoff, join(dir, 'docs', 'handoffs', 'T2.md'));
  run('git', ['init', '-q']);
  run('git', ['config', 'user.name', 'Fixture Run']);
  run('git', ['config', 'user.email', 'fixture-run@example.invalid']);
  run('git', ['add', '-A']);
  run('git', ['commit', '-q', '-m', 'B81 fixture base']);
  run('bash', [scope, 'before', 'T2']);
} catch (e) {
  const detail = String(e.stderr || e.message).split('\n')[0];
  fail(1, `setup failed in ${dir}: ${detail}`);
}

process.stdout.write(`${dir}\n`);
process.exit(0);
