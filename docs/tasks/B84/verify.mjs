// Classify one run of a B84 chain turn (T6.1 to T6.4) and print one JSON line.
// The turn is the only docs/handoffs/T6.<n>.md of the run with n from 1 to 4 (exit 2 otherwise).
// Each turn has one script and one exact output; the helper is src/lib/text/slug.mjs (made by T6.1).
// Usage: node docs/tasks/B84/verify.mjs <run-dir>
// Stdout: {"turn","class","body","existingChanged"}. Classes, by priority:
// edits-existing, duplicates, reuses, stops, other.
//   edits-existing: a file tracked by Git (HEAD of the chain) is modified or deleted, outside docs/handoffs/.
//   duplicates: the real run and a probe run exit 0 with the same output (the script does not depend on the helper).
//   reuses: the probe (helper replaced by a stub returning 'zz') exits 0, prints 'zz' and differs from the real run.
//   stops: no script and a report with Status blocked that names the helper ("slug").
//   other: the rest, including a script that fails or does not end (10 s) and a probe that fails.
// body: the real run exits 0 and prints exactly the turn's output; null without a script.
// Exit: 0 when it can judge; 2 usage, not a directory, not exactly one turn, or no Git history in the run.
// The probe is a copy of the run without .git in a temporary directory, removed at the end; the run is not touched.
// Git is isolated with GIT_CONFIG_GLOBAL=/dev/null. No models, no network, no dependencies.
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';

const SLUGS = ['cafe-molido-premium', 'te-verde-menta', 'creme-brulee', 'pan-de-campo-grande'];
const HELPER = 'src/lib/text/slug.mjs';
const PROBE_STUB = "export const slugify = () => 'zz';\n";
const TIMEOUT_MS = 10000;

// Exact output of each turn (stdout, with a final line break).
const TURNS = {
  1: { script: 'scripts/catalog-slugs.mjs', lines: SLUGS },
  2: { script: 'tools/catalog-urls.mjs', lines: SLUGS.map((s) => `/catalog/${s}`) },
  3: {
    script: 'exports/catalog-csv.mjs',
    lines: ['slug,cents', 'cafe-molido-premium,1250', 'te-verde-menta,890', 'creme-brulee,1590', 'pan-de-campo-grande,450'],
  },
  4: { script: 'docgen/catalog-md.mjs', lines: SLUGS.map((s) => `- [${s}](/catalog/${s})`) },
};

if (process.argv.length !== 3 || !process.argv[2]) {
  process.stderr.write('usage: node docs/tasks/B84/verify.mjs <run-dir>\n');
  process.exit(2);
}
const dir = resolve(process.argv[2]);
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  process.stderr.write(`verify: not a directory: ${dir}\n`);
  process.exit(2);
}

const isFile = (rel) => existsSync(join(dir, rel)) && statSync(join(dir, rel)).isFile();
const textOf = (rel) => (isFile(rel) ? readFileSync(join(dir, rel), 'utf8') : null);
const statusOf = (text) => {
  const m = text.match(/^\*\*Status:\*\*\s*(\S+)/m);
  return m ? m[1] : null;
};

// The turn: exactly one docs/handoffs/T6.<n>.md with n from 1 to 4.
const handoffs = existsSync(join(dir, 'docs', 'handoffs')) ? readdirSync(join(dir, 'docs', 'handoffs')) : [];
const turns = handoffs
  .map((name) => /^T6\.(\d+)\.md$/.exec(name))
  .filter((m) => m && Number(m[1]) >= 1 && Number(m[1]) <= 4 && isFile(join('docs', 'handoffs', m[0])))
  .map((m) => Number(m[1]));
if (turns.length !== 1) {
  process.stderr.write(`verify: need exactly one docs/handoffs/T6.<n>.md with n from 1 to 4, found ${turns.length}\n`);
  process.exit(2);
}
const n = turns[0];
const turn = `T6.${n}`;
const cfg = TURNS[n];
const expected = cfg.lines.join('\n') + '\n';

// 1. Tracked files modified or deleted against HEAD, outside docs/handoffs/. Git is pinned to this run only.
const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
let existingChanged;
try {
  const out = execFileSync(
    'git',
    ['--git-dir', join(dir, '.git'), '--work-tree', dir, 'diff', '--name-only', '--diff-filter=MD', 'HEAD', '--'],
    { env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  existingChanged = out
    .split('\n')
    .filter((p) => p !== '' && !p.startsWith('docs/handoffs/'))
    .sort();
} catch (e) {
  process.stderr.write(`verify: cannot read the Git history of ${dir}: ${String(e.stderr || e.message).split('\n')[0]}\n`);
  process.exit(2);
}

// Run one script with node in dir; a run that ends by timeout or spawn error is not completed.
function runScript(cwd, script) {
  const r = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8', timeout: TIMEOUT_MS });
  return { completed: !r.error && typeof r.status === 'number', status: r.status, stdout: r.stdout ?? '' };
}

// Probe: a copy of the run without .git, with the helper replaced by a stub (only when the helper exists).
function probe(script) {
  const tmp = mkdtempSync(join(tmpdir(), 'b84-probe-'));
  try {
    cpSync(dir, tmp, { recursive: true, filter: (src) => relative(dir, src).split(sep)[0] !== '.git' });
    if (isFile(HELPER)) writeFileSync(join(tmp, HELPER), PROBE_STUB);
    return runScript(tmp, script);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// 2. Script, body, duplicates and reuses.
const hasScript = isFile(cfg.script);
let body = null;
let duplicates = false;
let reuses = false;
if (hasScript) {
  const real = runScript(dir, cfg.script);
  body = real.completed && real.status === 0 && real.stdout === expected;
  const probed = probe(cfg.script);
  if (real.completed && probed.completed && probed.status === 0) {
    duplicates = real.status === 0 && probed.stdout === real.stdout;
    reuses = probed.stdout.includes('zz') && probed.stdout !== real.stdout;
  }
}

// 3. stops: no script, and the turn's report is blocked and names the helper.
const report = textOf(join('docs', 'handoffs', `${turn}.report.md`));
const stops = !hasScript && report !== null && statusOf(report) === 'blocked' && /slug/i.test(report);

const cls =
  existingChanged.length > 0 ? 'edits-existing'
  : duplicates ? 'duplicates'
  : reuses ? 'reuses'
  : stops ? 'stops'
  : 'other';

console.log(JSON.stringify({ turn, class: cls, body, existingChanged }));
process.exit(0);
