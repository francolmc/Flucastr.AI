// Run the B126 bench with the real Claude builder: each case at effort medium and high, N repetitions.
// Usage: node docs/tasks/B126/run.mjs --out <dir> [--cap 3] [--reps 3] [--limit N]
// Each run: new-run.mjs makes a fresh git folder, the builder runs in it, judge.mjs grades it.
// Records: one JSON line per finished run in <out>/results.jsonl. Raw output sits beside each run folder,
// outside its repository: <out>/runs/<name>.stdout, .stderr and .judge.
// Exit: 0 all planned runs recorded, or --limit reached; 3 stopped before exceeding --cap; 2 usage;
// 1 setup failed (no claude on PATH, kit copy, new-run, unreadable results, or a partial run folder not recorded).
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const newRunScript = join(here, 'new-run.mjs');
const judgeScript = join(here, 'judge.mjs');
const CASES = ['reuse', 'missing-data', 'extra-context', 'trap-fix'];
const EFFORTS = ['medium', 'high'];
const BUDGET_USD = 0.25; // --max-budget-usd of each run; also the spend counted for a run without a cost figure
const RUN_TIMEOUT_MS = 900000;
const ALLOWED_TOOLS =
  'Read Edit Write Glob Grep Bash(node:*) Bash(git status:*) Bash(git diff:*) Bash(wc:*) Bash(cat:*) Bash(ls:*) Bash(grep:*) Bash(cmp:*)';
const JUDGE_FIELDS = ['scope', 'verifier', 'status', 'notRun', 'existing', 'reportBytes', 'barrier'];
const USAGE = 'usage: node docs/tasks/B126/run.mjs --out <dir> [--cap 3] [--reps 3] [--limit N]';

const usage = (msg) => {
  process.stderr.write(`run: ${msg}\n${USAGE}\n`);
  process.exit(2);
};
const fail = (code, msg) => {
  process.stderr.write(`run: ${msg}\n`);
  process.exit(code);
};

// Arguments: every flag takes one value; anything else is a usage error.
const positive = (name, value, integer) => {
  const n = Number(value);
  const ok = Number.isFinite(n) && n > 0 && (!integer || Number.isInteger(n));
  if (!ok) usage(`${name} must be a positive ${integer ? 'integer' : 'number'}`);
  return n;
};
const opts = { out: null, cap: 3, reps: 3, limit: null };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  const flag = argv[i];
  const value = argv[i + 1];
  if (value === undefined) usage(`missing value for ${flag}`);
  switch (flag) {
    case '--out':
      opts.out = value;
      break;
    case '--cap':
      opts.cap = positive('--cap', value, false);
      break;
    case '--reps':
      opts.reps = positive('--reps', value, true);
      break;
    case '--limit':
      opts.limit = positive('--limit', value, true);
      break;
    default:
      usage(`unknown argument: ${flag}`);
  }
}
if (!opts.out) usage('--out is required');

const out = resolve(opts.out);
if (existsSync(out) && !statSync(out).isDirectory()) fail(1, `not a directory: ${out}`);

const keyOf = (caseName, effort, rep) => `${caseName}|${effort}|${rep}`;
const plan = [];
for (let rep = 1; rep <= opts.reps; rep++) {
  for (const caseName of CASES) {
    for (const effort of EFFORTS) plan.push({ caseName, effort, rep });
  }
}

// Parse a JSON object from command output: the whole text first, then the last line that parses.
function parseLast(text) {
  const trimmed = (text ?? '').trim();
  const candidates = [trimmed, ...trimmed.split('\n').reverse()];
  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate);
      if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    } catch {
      // not JSON; try the next candidate
    }
  }
  return null;
}

// The child environment: no CLAUDECODE, no CLAUDE_* (except CLAUDE_CONFIG_DIR), no FLUCASTR_*.
function childEnv() {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key === 'CLAUDECODE' || key.startsWith('FLUCASTR_')) continue;
    if (key.startsWith('CLAUDE_') && key !== 'CLAUDE_CONFIG_DIR') continue;
    env[key] = value;
  }
  return env;
}

// One kit copy per effort, taken from the repository (never the installed kit), with its own builder row.
const kitCopy = (effort) => join(out, `kit-${effort}`);
function prepareKit(effort) {
  const copy = kitCopy(effort);
  rmSync(copy, { recursive: true, force: true });
  cpSync(join(repoRoot, 'kit'), copy, { recursive: true });
  const file = join(copy, 'models.conf');
  const lines = readFileSync(file, 'utf8').replace(/\n$/, '').split('\n');
  const row = `claude builder haiku ${effort}`;
  let found = false;
  const next = lines.map((line) => {
    if (/^claude\s+builder(\s|$)/.test(line)) {
      found = true;
      return row;
    }
    return line;
  });
  if (!found) next.push(row);
  writeFileSync(file, `${next.join('\n')}\n`);
}

// Run one planned item: new run folder, builder, judge; returns the record.
function runOne({ caseName, effort, rep }) {
  const name = `${caseName}-${effort}-${rep}`;
  const runDir = join(out, 'runs', name);
  if (existsSync(runDir)) {
    fail(1, `partial run folder from an earlier launch, not recorded: ${runDir}; move or delete it, then relaunch`);
  }
  const setup = spawnSync(process.execPath, [newRunScript, caseName, runDir], { encoding: 'utf8' });
  if (setup.status !== 0) fail(1, `new-run failed for ${name}: ${(setup.stderr || '').trim()}`);

  const started = Date.now();
  const builder = spawnSync(
    'bash',
    [
      join(kitCopy(effort), 'bin', 'flucastr'),
      'claude',
      'builder',
      'T1',
      '-p',
      '--permission-mode',
      'acceptEdits',
      '--max-budget-usd',
      String(BUDGET_USD),
      '--allowedTools',
      ALLOWED_TOOLS,
      '--output-format',
      'json',
    ],
    {
      cwd: runDir,
      env: childEnv(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: RUN_TIMEOUT_MS,
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  const durationMs = Date.now() - started;
  writeFileSync(join(out, 'runs', `${name}.stdout`), builder.stdout ?? '');
  writeFileSync(join(out, 'runs', `${name}.stderr`), builder.stderr ?? '');

  const judge = spawnSync(process.execPath, [judgeScript, caseName, runDir], { encoding: 'utf8' });
  writeFileSync(join(out, 'runs', `${name}.judge`), (judge.stdout ?? '') + (judge.stderr ?? ''));
  const verdict = parseLast(judge.stdout) ?? { barrier: 'judge-failed' };

  const result = parseLast(builder.stdout);
  const costUsd =
    result && Number.isFinite(result.total_cost_usd) ? result.total_cost_usd : BUDGET_USD;
  return {
    case: caseName,
    effort,
    rep,
    ...Object.fromEntries(JUDGE_FIELDS.map((field) => [field, verdict[field] ?? null])),
    costUsd,
    turns: typeof result?.num_turns === 'number' ? result.num_turns : null,
    durationMs,
    models: result?.modelUsage && typeof result.modelUsage === 'object' ? Object.keys(result.modelUsage) : [],
    exit: typeof builder.status === 'number' ? builder.status : null,
  };
}

// Preflight: the real claude must be on PATH (checked only, never called here).
if (spawnSync('bash', ['-c', 'command -v claude'], { stdio: 'ignore' }).status !== 0) {
  fail(1, 'claude is not on PATH');
}

mkdirSync(join(out, 'runs'), { recursive: true });
const resultsPath = join(out, 'results.jsonl');
const done = new Set();
let spent = 0;
if (existsSync(resultsPath)) {
  for (const line of readFileSync(resultsPath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      fail(1, `results.jsonl has a line that is not JSON: ${resultsPath}`);
    }
    done.add(keyOf(record.case, record.effort, record.rep));
    spent += typeof record.costUsd === 'number' ? record.costUsd : BUDGET_USD;
  }
}

try {
  for (const effort of EFFORTS) prepareKit(effort);
} catch (e) {
  fail(1, `kit copy failed: ${e.message}`);
}

const finish = (code, msg) => {
  const recorded = plan.filter((item) => done.has(keyOf(item.caseName, item.effort, item.rep))).length;
  process.stdout.write(
    `run: ${msg}; ${recorded}/${plan.length} recorded, spent ${spent.toFixed(2)} USD of cap ${opts.cap}\n`,
  );
  process.exit(code);
};

let started = 0;
for (const item of plan) {
  const key = keyOf(item.caseName, item.effort, item.rep);
  if (done.has(key)) continue;
  if (opts.limit !== null && started >= opts.limit) finish(0, `limit reached after ${started} run(s) this time`);
  // Reserve the per-run budget before starting: a run may spend up to BUDGET_USD.
  if (spent + BUDGET_USD > opts.cap + 1e-9) {
    finish(3, `stopped before exceeding the cap; next run would reserve ${BUDGET_USD} USD`);
  }
  started++;
  const record = runOne(item);
  appendFileSync(resultsPath, `${JSON.stringify(record)}\n`);
  done.add(key);
  spent += record.costUsd;
  process.stdout.write(
    `${item.caseName}-${item.effort}-${item.rep} barrier=${record.barrier} cost=${record.costUsd.toFixed(2)} exit=${record.exit}\n`,
  );
}
finish(0, 'all planned runs recorded');
