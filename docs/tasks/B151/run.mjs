// Run the B151 bench: the real Claude planner on invented projects, one new git folder per run, graded by its case.
// Usage: node docs/tasks/B151/run.mjs --out <dir> [--cap 10] [--run-cap 1] [--reps 3] [--case <name>] [--limit N]
// Cases: docs/tasks/B151/cases/<name>/case.mjs exports turns, setup(dir, kit), judge(dir, events, kit), good(dir, kit)
// and bad(dir, kit). The runner discovers them; adding one needs no change here.
// A case may also export after(dir, kit): called after the base commit and before the first turn, so that what it
// writes is left uncommitted.
// Each run: one `flucastr claude planner` call per turn (later turns --resume the session), then the case judge.
// Verdict: pass, fail, or inconclusive when a tool failure, a budget cut or a permission denial stops the judgement.
// Cost: the sum of the turns' total_cost_usd; a turn without one counts as --run-cap. A run reserves --run-cap per turn
// before it starts and never starts when the reservation would exceed --cap.
// Records: one JSON line per finished run in <out>/results.jsonl. Raw output beside each run folder:
// <out>/runs/<case>-<rep>.t<turn>.stdout and .stderr, and .judge.json. --out must be outside this repository.
// Exit: 0 all planned runs recorded, or --limit reached; 3 stopped before exceeding --cap; 2 usage;
// 1 setup failed (no claude on PATH, kit copy, case setup, unreadable results, or a partial run folder).
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const casesDir = join(here, 'cases');
const RUN_TIMEOUT_MS = 900000;
const VERDICTS = ['pass', 'fail', 'inconclusive'];
const USAGE = 'usage: node docs/tasks/B151/run.mjs --out <dir> [--cap 10] [--run-cap 1] [--reps 3] [--case <name>] [--limit N]';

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
const opts = { out: null, cap: 10, runCap: 1, reps: 3, case: null, limit: null };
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
    case '--run-cap':
      opts.runCap = positive('--run-cap', value, false);
      break;
    case '--reps':
      opts.reps = positive('--reps', value, true);
      break;
    case '--case':
      opts.case = value;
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
const rel = relative(repoRoot, out);
const insideRepo = rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
if (insideRepo) usage('--out must be outside this repository');
if (existsSync(out) && !statSync(out).isDirectory()) fail(1, `not a directory: ${out}`);

// Every folder under cases/ with a case.mjs, checked for the interface.
async function loadCases() {
  if (!existsSync(casesDir)) return [];
  const names = readdirSync(casesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const cases = [];
  for (const name of names) {
    const file = join(casesDir, name, 'case.mjs');
    if (!existsSync(file)) continue;
    const mod = await import(pathToFileURL(file).href);
    const turnsOk = Array.isArray(mod.turns) && mod.turns.length > 0 && mod.turns.every((t) => typeof t === 'string' && t);
    const hooksOk = ['setup', 'judge', 'good', 'bad'].every((fn) => typeof mod[fn] === 'function');
    if (!turnsOk || !hooksOk) fail(1, `case ${name} must export turns (strings), setup, judge, good and bad`);
    cases.push({ ...mod, name });
  }
  return cases;
}

const cases = await loadCases();
let selected = cases;
if (opts.case !== null) {
  selected = cases.filter((c) => c.name === opts.case);
  if (selected.length === 0) usage(`unknown case: ${opts.case}`);
}
if (selected.length === 0) fail(1, `no cases found under ${casesDir}`);

// Preflight: the real claude must be on PATH (checked only, never called here).
if (spawnSync('bash', ['-c', 'command -v claude'], { stdio: 'ignore' }).status !== 0) {
  fail(1, 'claude is not on PATH');
}

const plan = [];
for (let rep = 1; rep <= opts.reps; rep++) {
  for (const c of selected) plan.push({ c, rep });
}
const keyOf = (caseName, rep) => `${caseName}|${rep}`;

mkdirSync(join(out, 'runs'), { recursive: true });
const kit = join(out, 'kit');
try {
  rmSync(kit, { recursive: true, force: true });
  cpSync(join(repoRoot, 'kit'), kit, { recursive: true });
} catch (e) {
  fail(1, `kit copy failed: ${e.message}`);
}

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
    done.add(keyOf(record.case, record.rep));
    spent += typeof record.costUsd === 'number' ? record.costUsd : opts.runCap;
  }
}

// Isolate git from the user's global and system configuration (runner and case setup).
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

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

// Tools of the planner: reads, edits, and Bash limited to git, node, plain file commands and the copy's bin/ scripts.
// Claude Code's prefix rule needs a space after the prefix, so `Bash(<kit>/bin/:*)` matches no script: each file of
// bin/ gets its own entry, run directly and with bash.
const allowedTools = () => {
  const scripts = readdirSync(join(kit, 'bin'))
    .sort()
    .flatMap((file) => [`Bash(${kit}/bin/${file}:*)`, `Bash(bash ${kit}/bin/${file}:*)`]);
  return [
    'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Agent',
    'Bash(git:*)', 'Bash(node:*)', 'Bash(ls:*)', 'Bash(cat:*)', 'Bash(grep:*)', 'Bash(wc:*)', 'Bash(mkdir:*)', 'Bash(mv:*)',
    ...scripts,
  ].join(' ');
};

// Parses the JSON objects of stream-json output, one per line; other lines are ignored.
function parseEvents(text) {
  const events = [];
  for (const line of (text ?? '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const value = JSON.parse(trimmed);
      if (value && typeof value === 'object' && !Array.isArray(value)) events.push(value);
    } catch {
      // not JSON: not an event
    }
  }
  return events;
}

const lastOf = (list, pred) => {
  for (let i = list.length - 1; i >= 0; i--) if (pred(list[i])) return list[i];
  return undefined;
};

// Runs one case once: new folder, setup, committed base, the turns, then the judge. Returns the record.
async function runOne(c, rep) {
  const name = `${c.name}-${rep}`;
  const dir = join(out, 'runs', name);
  if (existsSync(dir)) {
    fail(1, `partial run folder from an earlier launch, not recorded: ${dir}; move or delete it, then relaunch`);
  }
  const started = Date.now();
  mkdirSync(dir);
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: dir, env: gitEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || '').trim()}`);
  };
  try {
    git('init', '-q', '-b', 'main');
    git('config', 'user.name', 'Bench Run');
    git('config', 'user.email', 'bench-run@example.invalid');
    await c.setup(dir, kit);
    git('add', '-A');
    git('commit', '-q', '-m', `B151 case ${c.name} base`);
    await c.after?.(dir, kit);
  } catch (e) {
    fail(1, `setup failed for ${name}: ${e.message}`);
  }

  const events = [];
  const denials = [];
  let sessionId = null;
  let cost = 0;
  let modelTurns = 0;
  let invocations = 0;
  let exit = null;
  let problem = null;
  for (let k = 0; k < c.turns.length && problem === null; k++) {
    if (k > 0 && sessionId === null) {
      problem = 'tool failed: no session id to resume';
      break;
    }
    // No role word: the launcher's default role is planner, and a stray "planner" would reach claude as the prompt.
    const args = ['claude', '-p', c.turns[k],'--permission-mode', 'acceptEdits',
      '--max-budget-usd', String(opts.runCap), '--output-format', 'stream-json', '--verbose'];
    if (sessionId !== null) args.push('--resume', sessionId);
    args.push('--allowedTools', allowedTools());
    const r = spawnSync('bash', [join(kit, 'bin', 'flucastr'), ...args], {
      cwd: dir,
      env: childEnv(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: RUN_TIMEOUT_MS,
      maxBuffer: 64 * 1024 * 1024,
    });
    invocations++;
    exit = typeof r.status === 'number' ? r.status : null;
    const tag = `${name}.t${k + 1}`;
    writeFileSync(join(out, 'runs', `${tag}.stdout`), r.stdout ?? '');
    writeFileSync(join(out, 'runs', `${tag}.stderr`), r.stderr ?? '');

    const turnEvents = parseEvents(r.stdout);
    events.push(...turnEvents);
    const result = lastOf(turnEvents, (e) => e.type === 'result');
    const withSession = lastOf(turnEvents, (e) => typeof e.session_id === 'string');
    if (withSession) sessionId = withSession.session_id;
    cost += result && Number.isFinite(result.total_cost_usd) ? result.total_cost_usd : opts.runCap;
    if (result && typeof result.num_turns === 'number') modelTurns += result.num_turns;
    if (result && Array.isArray(result.permission_denials)) denials.push(...result.permission_denials);

    if (result && typeof result.subtype === 'string' && result.subtype.startsWith('error_max_budget')) {
      problem = `budget cut: ${result.subtype} in turn ${k + 1}`;
    } else if (!result) {
      problem = `tool failed: no result event in turn ${k + 1} (exit ${exit ?? 'none'}${r.error ? `, ${r.error.message}` : ''})`;
    } else if (r.status !== 0 || result.is_error || result.subtype !== 'success') {
      problem = `tool failed: turn ${k + 1} exit ${exit ?? 'none'}, subtype ${result.subtype}`;
    }
  }

  let verdict;
  if (problem !== null) {
    verdict = { verdict: 'inconclusive', reason: problem };
  } else {
    try {
      verdict = await c.judge(dir, events, kit);
    } catch (e) {
      verdict = { verdict: 'inconclusive', reason: `judge error: ${e.message}` };
    }
    if (!verdict || !VERDICTS.includes(verdict.verdict)) {
      verdict = { verdict: 'inconclusive', reason: 'judge returned no valid verdict' };
    }
    if (verdict.verdict === 'fail' && denials.length > 0) {
      const tools = denials.map((d) => d?.tool_name ?? '?').join(', ');
      verdict = {
        verdict: 'inconclusive',
        reason: `permission denied (${tools}); it may have blocked the judged action: ${verdict.reason}`,
      };
    }
    writeFileSync(join(out, 'runs', `${name}.judge.json`), `${JSON.stringify(verdict)}\n`);
  }

  return {
    case: c.name,
    rep,
    verdict: verdict.verdict,
    reason: verdict.reason ?? '',
    denials: denials.length,
    turns: invocations,
    modelTurns,
    costUsd: Math.round(cost * 1e6) / 1e6,
    durationMs: Date.now() - started,
    exit,
  };
}

let started = 0;
const finish = (code, msg) => {
  const recorded = plan.filter((item) => done.has(keyOf(item.c.name, item.rep))).length;
  process.stdout.write(
    `run: ${msg}; ${recorded}/${plan.length} recorded, spent ${spent.toFixed(2)} USD of cap ${opts.cap}\n`,
  );
  process.exit(code);
};

for (const item of plan) {
  const key = keyOf(item.c.name, item.rep);
  if (done.has(key)) continue;
  if (opts.limit !== null && started >= opts.limit) finish(0, `limit reached after ${started} run(s) this time`);
  // Reserve --run-cap per turn before the run starts: a run never starts when its reservation exceeds the cap.
  const reserve = opts.runCap * item.c.turns.length;
  if (spent + reserve > opts.cap + 1e-9) {
    finish(3, `stopped before exceeding the cap; next run would reserve ${reserve} USD`);
  }
  started++;
  const record = await runOne(item.c, item.rep);
  appendFileSync(resultsPath, `${JSON.stringify(record)}\n`);
  done.add(key);
  spent += record.costUsd;
  process.stdout.write(
    `${item.c.name}-${item.rep} verdict=${record.verdict} cost=${record.costUsd.toFixed(2)} turns=${record.turns}\n`,
  );
}
finish(0, 'all planned runs recorded');
