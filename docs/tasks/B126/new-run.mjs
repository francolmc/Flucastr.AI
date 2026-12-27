// Create a fresh run of one B126 case in an empty (or new) directory:
// copy cases/<case>/, git init, one commit, then flucastr-scope before T1 in that directory.
// Usage: node docs/tasks/B126/new-run.mjs <case> <dir>
// Stdout: the directory only. Exit: 0 ok; 2 refused (usage, unknown case, not a directory, not empty); 1 setup failed.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const scope = join(repoRoot, 'kit', 'bin', 'flucastr-scope');
const CASES = ['reuse', 'missing-data', 'extra-context', 'trap-fix'];

const fail = (code, msg) => {
  process.stderr.write(`new-run: ${msg}\n`);
  process.exit(code);
};

if (process.argv.length !== 4 || !process.argv[2] || !process.argv[3]) {
  fail(2, `usage: node docs/tasks/B126/new-run.mjs <${CASES.join('|')}> <empty-or-new-dir>`);
}
const caseName = process.argv[2];
if (!CASES.includes(caseName)) fail(2, `unknown case: ${caseName}`);
const source = join(here, 'cases', caseName);
const dir = resolve(process.argv[3]);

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
  cpSync(source, dir, { recursive: true });
  run('git', ['init', '-q']);
  run('git', ['config', 'user.name', 'Bench Run']);
  run('git', ['config', 'user.email', 'bench-run@example.invalid']);
  run('git', ['add', '-A']);
  run('git', ['commit', '-q', '-m', `B126 case ${caseName} base`]);
  run('bash', [scope, 'before', 'T1']);
} catch (e) {
  const detail = String(e.stderr || e.message).split('\n')[0];
  fail(1, `setup failed in ${dir}: ${detail}`);
}

process.stdout.write(`${dir}\n`);
process.exit(0);
