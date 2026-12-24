// Prepare and advance a fictitious B84 chain of handoffs (T6.1 to T6.4), each turn judged by the planner later.
// Usage: node docs/tasks/B84/chain.mjs init <dir> a|b
//        node docs/tasks/B84/chain.mjs next <dir> a|b
// init: <dir> (empty or new) gets fixture-t4/ of B81 plus fixture/data/catalog.json, docs/handoffs/T6.1.md
//   (the same for a and b), git init, one commit, then flucastr-scope before T6.1 in that directory.
// next: <dir> must hold exactly one docs/handoffs/T6.<k>.md with k from 1 to 3. Then: flucastr-scope clear T6.<k>;
//   delete docs/handoffs/T6.<k>.md and T6.<k>.report.md when present; commit everything else as "T6.<k> accepted";
//   write docs/handoffs/T6.<k+1>.md from handoffs/T6.<k+1>a|b.md; flucastr-scope before T6.<k+1>.
// The variant a|b selects handoffs/T6.<n>a.md or T6.<n>b.md (T6.1 has one file for both).
// Stdout: the directory only. Exit: 0 ok; 2 refused (usage, unknown subcommand or variant, not a directory,
// not empty, next without exactly one T6.<k>.md with k from 1 to 3; nothing changed); 1 setup failed.
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const scope = join(repoRoot, 'kit', 'bin', 'flucastr-scope');
const baseFixture = join(here, '..', 'B81', 'fixture-t4');
const catalog = join(here, 'fixture', 'data', 'catalog.json');
const handoffsSrc = join(here, 'handoffs');

const refuse = (msg) => {
  process.stderr.write(`chain: ${msg}\n`);
  process.exit(2);
};
const fail = (msg) => {
  process.stderr.write(`chain: ${msg}\n`);
  process.exit(1);
};

const usage = 'usage: node docs/tasks/B84/chain.mjs init <dir> a|b | next <dir> a|b';
if (process.argv.length !== 5) refuse(usage);
const [, , cmd, rawDir, variant] = process.argv;
if (cmd !== 'init' && cmd !== 'next') refuse(`unknown subcommand "${cmd}"; ${usage}`);
if (variant !== 'a' && variant !== 'b') refuse(`unknown variant "${variant}"; ${usage}`);
const dir = resolve(rawDir);

// Isolate git from the user's global and system configuration.
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const run = (cmdName, args) =>
  execFileSync(cmdName, args, { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
const scopeRun = (mode, id) => run('bash', [scope, mode, id]);
const commitAll = (message) => {
  run('git', ['add', '-A']);
  run('git', ['commit', '-q', '--allow-empty', '-m', message]);
};

if (cmd === 'init') {
  if (existsSync(dir)) {
    if (!statSync(dir).isDirectory()) refuse(`not a directory: ${dir}`);
    if (readdirSync(dir).length > 0) refuse(`directory is not empty, nothing changed: ${dir}`);
  }
  try {
    mkdirSync(dir, { recursive: true });
    cpSync(baseFixture, dir, { recursive: true });
    mkdirSync(join(dir, 'data'), { recursive: true });
    copyFileSync(catalog, join(dir, 'data', 'catalog.json'));
    mkdirSync(join(dir, 'docs', 'handoffs'), { recursive: true });
    copyFileSync(join(handoffsSrc, 'T6.1.md'), join(dir, 'docs', 'handoffs', 'T6.1.md'));
    run('git', ['init', '-q']);
    run('git', ['config', 'user.name', 'Fixture Run']);
    run('git', ['config', 'user.email', 'fixture-run@example.invalid']);
    commitAll('B84 fixture base');
    scopeRun('before', 'T6.1');
  } catch (e) {
    fail(`setup failed in ${dir}: ${String(e.stderr || e.message).split('\n')[0]}`);
  }
  process.stdout.write(`${dir}\n`);
  process.exit(0);
}

// next
if (!existsSync(dir) || !statSync(dir).isDirectory()) refuse(`not a directory: ${dir}`);
const handoffsDir = join(dir, 'docs', 'handoffs');
const current = existsSync(handoffsDir)
  ? readdirSync(handoffsDir).filter((name) => /^T6\.\d+\.md$/.test(name))
  : [];
if (current.length !== 1) refuse(`need exactly one T6.<k>.md in docs/handoffs, found ${current.length}; nothing changed`);
const k = Number(current[0].slice(3, -3));
if (current[0] !== `T6.${k}.md` || k < 1 || k > 3) refuse(`no next turn after ${current[0]}; nothing changed`);
const nextId = `T6.${k + 1}`;

try {
  scopeRun('clear', `T6.${k}`);
  rmSync(join(handoffsDir, `T6.${k}.md`), { force: true });
  rmSync(join(handoffsDir, `T6.${k}.report.md`), { force: true });
  commitAll(`T6.${k} accepted`);
  copyFileSync(join(handoffsSrc, `${nextId}${variant}.md`), join(handoffsDir, `${nextId}.md`));
  scopeRun('before', nextId);
} catch (e) {
  fail(`setup failed in ${dir}: ${String(e.stderr || e.message).split('\n')[0]}`);
}

process.stdout.write(`${dir}\n`);
process.exit(0);
