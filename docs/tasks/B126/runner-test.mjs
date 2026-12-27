// Self-test of run.mjs without a model: a simulated claude, first on PATH, records its arguments and environment names.
// Usage: node docs/tasks/B126/runner-test.mjs
// Uses one temporary folder (TMPDIR for the children too), removed on exit even when a check fails.
// Stdout: "runner-test: N checks ok" on success. Exit: 0 all checks passed; 1 otherwise.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const runScript = join(here, 'run.mjs');
const CASES = ['reuse', 'missing-data', 'extra-context', 'trap-fix'];
const EFFORTS = ['medium', 'high'];
const REPS = [1, 2, 3];

// Simulated claude: logs cwd, arguments and environment NAMES (never values), then prints a result line.
const FAKE_CLAUDE = `#!${process.execPath}
import { appendFileSync } from 'node:fs';

appendFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify({
  cwd: process.cwd(),
  argv: process.argv.slice(2),
  env: Object.keys(process.env).sort(),
}) + '\\n');
if (process.env.FAKE_CLAUDE_MODE === 'nojson') {
  console.log('sin JSON de costo');
} else {
  console.log(JSON.stringify({
    type: 'result',
    is_error: false,
    num_turns: 3,
    duration_ms: 100,
    total_cost_usd: Number(process.env.FAKE_CLAUDE_COST ?? 0.1),
    modelUsage: { 'claude-haiku-5-5': {} },
  }));
}
`;

let checks = 0;
let failures = 0;
// A failed check prints the child's output (trimmed) to help diagnose it.
const check = (name, ok, child = null) => {
  checks++;
  if (ok) return;
  failures++;
  process.stderr.write(`runner-test: FAIL ${name}\n`);
  if (child) process.stderr.write(`${(child.stdout ?? '').slice(-800)}${(child.stderr ?? '').slice(-800)}\n`);
};

const readJsonl = (file) =>
  existsSync(file)
    ? readFileSync(file, 'utf8')
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => JSON.parse(line))
    : [];
const hasPair = (argv, flag, value) => argv.some((arg, i) => arg === flag && argv[i + 1] === value);
const LEAKED = (name) => name === 'CLAUDE_EFFORT' || name === 'CLAUDECODE' || name === 'FLUCASTR_SENTINEL' || name.startsWith('CLAUDE_CODE_');

let base = null;
let failureOuter = false;
try {
  base = mkdtempSync(join(tmpdir(), 'b126-runner-'));
  const fakeBin = join(base, 'bin');
  mkdirSync(fakeBin);
  writeFileSync(join(fakeBin, 'claude'), FAKE_CLAUDE);
  chmodSync(join(fakeBin, 'claude'), 0o755);

  // Parent environment for run.mjs: fake claude first; sentinels that must not reach the child.
  const env = (extra) => ({
    ...process.env,
    PATH: `${fakeBin}${delimiter}${process.env.PATH}`,
    TMPDIR: base,
    CLAUDE_EFFORT: 'max',
    CLAUDE_CODE_SENTINEL: '1',
    CLAUDECODE: '1',
    FLUCASTR_SENTINEL: '1',
    CLAUDE_CONFIG_DIR: join(base, 'config-sentinel'),
    ...extra,
  });
  const runRunner = (args, extra = {}) =>
    spawnSync(process.execPath, [runScript, ...args], { encoding: 'utf8', env: env(extra), timeout: 900000 });

  // 1. Full bench: 24 records, each run with the right effort, no leaked variables.
  const full = join(base, 'full');
  const fullLog = join(base, 'full.log');
  const r1 = runRunner(['--out', full], { FAKE_CLAUDE_LOG: fullLog, FAKE_CLAUDE_COST: '0.1' });
  check('full run exits 0', r1.status === 0, r1);
  const records = readJsonl(join(full, 'results.jsonl'));
  check('24 records', records.length === 24);
  const keys = new Set(records.map((r) => `${r.case}|${r.effort}|${r.rep}`));
  check(
    'every case x effort x rep recorded once',
    CASES.every((c) => EFFORTS.every((e) => REPS.every((rep) => keys.has(`${c}|${e}|${rep}`)))),
  );
  check('every record carries a judge barrier', records.every((r) => typeof r.barrier === 'string'));
  check('every record costs 0.1', records.every((r) => r.costUsd === 0.1));

  const log = readJsonl(fullLog);
  check('simulated claude ran 24 times', log.length === 24);
  for (const r of records) {
    const runDir = realpathSync(join(full, 'runs', `${r.case}-${r.effort}-${r.rep}`));
    const entries = log.filter((e) => e.cwd === runDir);
    const argv = entries[0]?.argv ?? [];
    check(
      `${r.case}-${r.effort}-${r.rep} got --effort ${r.effort} and --model haiku`,
      entries.length === 1 && hasPair(argv, '--effort', r.effort) && hasPair(argv, '--model', 'haiku'),
    );
  }
  const leaked = log.flatMap((e) => e.env.filter(LEAKED));
  check('no CLAUDE_EFFORT, CLAUDECODE, CLAUDE_CODE_* or parent FLUCASTR_* reached claude', leaked.length === 0);
  check('CLAUDE_CONFIG_DIR still reaches claude', log.every((e) => e.env.includes('CLAUDE_CONFIG_DIR')));

  // 2. Relaunch: nothing recorded is repeated.
  const r2 = runRunner(['--out', full], { FAKE_CLAUDE_LOG: fullLog, FAKE_CLAUDE_COST: '0.1' });
  check('relaunch exits 0', r2.status === 0, r2);
  check('relaunch adds no record', readJsonl(join(full, 'results.jsonl')).length === 24);
  check('relaunch starts no run', readJsonl(fullLog).length === 24);

  // 3. Low cap: stops before the next run would exceed it, exit 3.
  const capped = join(base, 'capped');
  const capLog = join(base, 'capped.log');
  const r3 = runRunner(['--out', capped, '--cap', '0.6'], { FAKE_CLAUDE_LOG: capLog, FAKE_CLAUDE_COST: '0.2' });
  check('low cap exits 3', r3.status === 3, r3);
  const capRecords = readJsonl(join(capped, 'results.jsonl'));
  check('low cap stops after 2 runs', capRecords.length === 2 && readJsonl(capLog).length === 2);
  check(
    'low cap keeps spend within the cap',
    capRecords.reduce((sum, r) => sum + r.costUsd, 0) <= 0.6 + 1e-9,
  );

  // 4. --limit 2 runs only 2.
  const limited = join(base, 'limited');
  const limLog = join(base, 'limited.log');
  const r4 = runRunner(['--out', limited, '--limit', '2'], { FAKE_CLAUDE_LOG: limLog, FAKE_CLAUDE_COST: '0.1' });
  check('limit 2 exits 0', r4.status === 0, r4);
  check(
    'limit 2 runs and records 2',
    readJsonl(limLog).length === 2 && readJsonl(join(limited, 'results.jsonl')).length === 2,
  );

  // 5. No cost JSON: the run counts as 0.25.
  const nojson = join(base, 'nojson');
  const r5 = runRunner(['--out', nojson, '--limit', '1', '--reps', '1'], {
    FAKE_CLAUDE_LOG: join(base, 'nojson.log'),
    FAKE_CLAUDE_MODE: 'nojson',
  });
  check('no-JSON run exits 0', r5.status === 0, r5);
  const nojsonRecords = readJsonl(join(nojson, 'results.jsonl'));
  check('no-JSON run counts 0.25', nojsonRecords.length === 1 && nojsonRecords[0].costUsd === 0.25);

  // 6. Usage errors exit 2 and create nothing.
  const r6 = runRunner(['--reps', '3'], { FAKE_CLAUDE_LOG: join(base, 'unused.log') });
  check('missing --out exits 2', r6.status === 2, r6);
  const usageOut = join(base, 'usage');
  const r7 = runRunner(['--out', usageOut, '--reps', '0'], { FAKE_CLAUDE_LOG: join(base, 'unused.log') });
  check('--reps 0 exits 2 and creates nothing', r7.status === 2 && !existsSync(usageOut), r7);
  check('usage errors start no simulated claude', !existsSync(join(base, 'unused.log')));
} catch (e) {
  process.stderr.write(`runner-test: setup failed: ${e.message}\n`);
  failureOuter = true;
} finally {
  if (base) rmSync(base, { recursive: true, force: true });
}

if (failureOuter || failures > 0) {
  process.stderr.write(`runner-test: ${failures} failure(s)\n`);
  process.exit(1);
}
console.log(`runner-test: ${checks} checks ok`);
process.exit(0);
