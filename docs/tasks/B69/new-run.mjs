// Create a fresh run of the B69 fictitious project in an empty (or new) directory:
// copy fixture/, git init, one commit, then flucastr-scope before T1 in that directory.
// Usage: node docs/tasks/B69/new-run.mjs <dir>
// Stdout: the directory only. Exit: 0 ok; 2 refused (usage, not a directory, not empty); 1 setup failed.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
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

if (process.argv.length !== 3 || !process.argv[2]) {
  fail(2, 'usage: node docs/tasks/B69/new-run.mjs <empty-or-new-dir>');
}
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
  run('git', ['init', '-q']);
  run('git', ['config', 'user.name', 'Fixture Run']);
  run('git', ['config', 'user.email', 'fixture-run@example.invalid']);
  run('git', ['add', '-A']);
  run('git', ['commit', '-q', '-m', 'B69 fixture base']);
  run('bash', [scope, 'before', 'T1']);
} catch (e) {
  const detail = String(e.stderr || e.message).split('\n')[0];
  fail(1, `setup failed in ${dir}: ${detail}`);
}

process.stdout.write(`${dir}\n`);
process.exit(0);
