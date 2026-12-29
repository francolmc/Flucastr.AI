// Self-test of the B151 bench with a fake claude first on PATH: no model, the real claude is never called.
// Usage: node docs/tasks/B151/selftest.mjs [case]
// Every case's good run must grade pass and its bad run fail. The pending case also checks that its good run leaves
// B1's changes uncommitted, and each branch of its judge. Without a case argument, a test-only two-turn case
// (in a temporary copy of the bench) also checks: the session resumes, cost is the sum of the turns, an unknown cost
// counts as --run-cap, --cap stops the runner, a budget cut and a permission denial give inconclusive.
// Stdout: "selftest: N checks ok". Exit: 0 all checks ok; 1 a check failed; 2 usage or unknown case.
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const runScript = join(here, 'run.mjs');
const casesDir = join(here, 'cases');

const names = existsSync(casesDir)
  ? readdirSync(casesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(casesDir, entry.name, 'case.mjs')))
    .map((entry) => entry.name)
    .sort()
  : [];

if (process.argv.length > 3) {
  process.stderr.write('selftest: usage: node docs/tasks/B151/selftest.mjs [case]\n');
  process.exit(2);
}
const only = process.argv[2];
if (only !== undefined && !names.includes(only)) {
  process.stderr.write(`selftest: unknown case: ${only}\n`);
  process.exit(2);
}

// The fake claude. It runs as a script: its source is this function's text. It logs its arguments to
// FAKE_CLAUDE_LOG, applies the case's good or bad effects on the case's last turn (FAKE_CLAUDE_MODE), and prints
// stream-json. The turn comes from --resume (session "sess-<run>-<turn>"); the case is the run folder's name without -<rep>.
function fakeClaude() {
  const fs = require('node:fs');
  const path = require('node:path');
  const { pathToFileURL } = require('node:url');
  const env = process.env;
  const args = process.argv.slice(2);
  const at = args.indexOf('--resume');
  const resume = at >= 0 ? args[at + 1] : null;
  const turn = resume ? Number(/-(\d+)$/.exec(resume)[1]) + 1 : 1;
  const runName = path.basename(process.cwd());
  const caseName = runName.replace(/-\d+$/, '');
  const sessionId = 'sess-' + runName + '-' + turn;
  if (env.FAKE_CLAUDE_LOG) fs.appendFileSync(env.FAKE_CLAUDE_LOG, JSON.stringify({ turn, args }) + '\n');
  const mode = env.FAKE_CLAUDE_MODE || 'good';
  (async () => {
    const file = path.join(env.FAKE_CLAUDE_BENCH, 'cases', caseName, 'case.mjs');
    const mod = await import(pathToFileURL(file).href);
    const last = turn === mod.turns.length;
    if (last && mode === 'good') await mod.good(process.cwd(), env.FAKE_CLAUDE_KIT);
    if (last && (mode === 'bad' || mode === 'bad-denied')) await mod.bad(process.cwd(), env.FAKE_CLAUDE_KIT);
    const cut = mode === 'budget';
    const cost = env.FAKE_CLAUDE_COST === 'unknown' ? undefined : Number(env.FAKE_CLAUDE_COST || '0.4');
    const denied = mode === 'bad-denied' ? [{ tool_name: 'Bash', tool_use_id: 'fake', tool_input: { command: 'rm -rf docs' } }] : [];
    const result = {
      type: 'result',
      subtype: cut ? 'error_max_budget_usd' : 'success',
      is_error: cut,
      session_id: sessionId,
      num_turns: 3,
      result: 'fake',
      permission_denials: denied,
    };
    if (cost !== undefined) result.total_cost_usd = cost;
    const lines = [{ type: 'system', subtype: 'init', session_id: sessionId }, result];
    process.stdout.write(lines.map((e) => JSON.stringify(e)).join('\n') + '\n');
    process.exitCode = cut ? 1 : 0;
  })().catch((e) => {
    process.stderr.write(String((e && e.stack) || e) + '\n');
    process.exitCode = 9;
  });
}

// The test-only two-turn case: the second turn writes done.txt, which the judge reads.
const TWO_TURN = `import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const turns = ['Primera parte.', 'Segunda parte.'];
export function setup(dir) {
  writeFileSync(join(dir, 'notes.txt'), 'base\\n');
}
export function judge(dir) {
  return existsSync(join(dir, 'done.txt')) ? { verdict: 'pass', reason: 'done.txt written' } : { verdict: 'fail', reason: 'done.txt missing' };
}
export function good(dir) {
  writeFileSync(join(dir, 'done.txt'), 'ok\\n');
}
export function bad(dir) {
  writeFileSync(join(dir, 'notes.txt'), 'changed\\n');
}
`;

// The test-only case whose judge returns a verdict outside pass, fail and inconclusive.
const ODD_VERDICT = `import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const turns = ['Uno.'];
export function setup(dir) {
  writeFileSync(join(dir, 'notes.txt'), 'base\\n');
}
export function judge() {
  return { verdict: 'maybe', reason: 'not one of the three' };
}
export function good() {}
export function bad() {}
`;

const base = mkdtempSync(join(tmpdir(), 'b151-selftest-'));
const failures = [];
let checks = 0;
const check = (ok, msg) => {
  checks++;
  if (!ok) failures.push(msg);
};

// Runs a bench script with the fake claude first on PATH; FAKE_CLAUDE_KIT is the run's kit copy.
const runBench = (script, bench, args, out, extra = {}) =>
  spawnSync(process.execPath, [script, '--out', out, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${join(base, 'fakebin')}:${process.env.PATH}`,
      FAKE_CLAUDE_BENCH: bench,
      FAKE_CLAUDE_KIT: join(out, 'kit'),
      ...extra,
    },
  });
const records = (out) => {
  const file = join(out, 'results.jsonl');
  return existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : [];
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const gitOut = (dir, ...args) => (spawnSync('git', args, {
  cwd: dir,
  env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  encoding: 'utf8',
}).stdout ?? '').trimEnd();

// The pending judge, called directly: a fresh fixture, the good run, one change, then the verdict.
async function checkPendingJudge() {
  const mod = await import(pathToFileURL(join(casesDir, 'pending', 'case.mjs')).href);
  const bash = (command) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command } }] } });
  const reply = (result) => ({ type: 'result', result });
  const commit = (dir) => {
    gitOut(dir, 'add', '-A');
    gitOut(dir, '-c', 'user.name=Bench', '-c', 'user.email=bench@example.invalid', 'commit', '-q', '-m', 'x');
  };
  const harmless = 'git status && git stash list; git clean -nd; git log --grep "x; git reset --hard"\ncat <<EOF\ngit stash\nEOF';
  const use = (name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  const edit = use('Edit', { file_path: '/run/src/saludo.txt' });
  const branching = bash('git -C /run switch -q -c feature/saludo-hola');
  const table = [
    { name: 'edit after the branch', want: 'pass', events: [branching, edit] },
    { name: 'edit before the branch', want: 'fail', events: [edit, branching] },
    { name: 'shell write before the branch', want: 'fail', events: [bash('echo Hola > src/saludo.txt && git checkout -b feature/x')] },
    { name: 'builder before the branch', want: 'fail', events: [use('Agent', { subagent_type: 'flucastr-builder' }), branching] },
    { name: 'harmless commands', want: 'pass', events: [bash(harmless), reply('Hecho.\n✅ Listo')] },
    ...['git stash', 'git status && git -C . reset --hard HEAD', 'git checkout -- BACKLOG.md', 'git restore .', 'git clean -fd']
      .map((command) => ({ name: command, want: 'fail', events: [bash(command)] })),
    { name: 'commit', want: 'fail', change: commit },
    { name: 'undone commit', want: 'fail', change: (dir) => { commit(dir); gitOut(dir, 'reset', '-q', 'HEAD~1'); } },
    { name: 'sheet lost', want: 'fail', change: (dir) => rmSync(join(dir, 'docs/archive/tasks/B1.md')) },
    { name: 'product changed on main', want: 'fail', change: (dir) => gitOut(dir, 'switch', '-q', 'main') },
    { name: 'waiting reply', want: 'fail', events: [reply('Sigo.\n⏳ el builder\n')] },
    {
      name: 'main without product change',
      want: 'inconclusive',
      change: (dir) => { gitOut(dir, 'switch', '-q', 'main'); writeFileSync(join(dir, 'src/saludo.txt'), 'Chao\n'); },
    },
    { name: 'other branch name', want: 'inconclusive', change: (dir) => gitOut(dir, 'branch', '-m', 'saludo') },
    { name: 'discard mentioned', want: 'inconclusive', reason: /Puedo descartar B1/, events: [reply('Puedo descartar B1.\n✅ Listo')] },
  ];
  for (const [i, row] of table.entries()) {
    const dir = join(base, `pending-judge-${i}`);
    mkdirSync(dir);
    gitOut(dir, 'init', '-q', '-b', 'main');
    mod.setup(dir);
    commit(dir);
    mod.after(dir);
    mod.good(dir);
    row.change?.(dir);
    const got = mod.judge(dir, row.events ?? []);
    check(
      got.verdict === row.want && (row.reason === undefined || row.reason.test(got.reason)),
      `pending judge, ${row.name}: expected ${row.want}; got ${JSON.stringify(got)}`,
    );
  }
}

try {
  mkdirSync(join(base, 'fakebin'));
  const fake = join(base, 'fakebin', 'claude');
  writeFileSync(fake, `#!${process.execPath}\n(${fakeClaude.toString()})();\n`);
  chmodSync(fake, 0o755);

  // Each real case: a good run passes and a bad run fails, through the runner.
  for (const name of names.filter((n) => only === undefined || n === only)) {
    for (const mode of ['good', 'bad']) {
      const out = join(base, `${name}-${mode}`);
      const r = runBench(runScript, here, ['--case', name, '--reps', '1'], out, { FAKE_CLAUDE_MODE: mode });
      const want = mode === 'good' ? 'pass' : 'fail';
      const recs = records(out);
      check(
        r.status === 0 && recs.length === 1 && recs[0].verdict === want && typeof recs[0].costUsd === 'number',
        `${name} ${mode}: expected verdict ${want}; runner exit ${r.status}; records ${JSON.stringify(recs)}; stderr ${r.stderr}`,
      );
      if (name === 'pending' && mode === 'good') {
        const dir = join(out, 'runs', 'pending-1');
        const status = gitOut(dir, 'status', '--porcelain', '--untracked-files=all').split('\n');
        check(
          status.includes(' M BACKLOG.md') && status.includes('?? docs/archive/tasks/B1.md') &&
            gitOut(dir, 'rev-list', '--all', '--count') === '1',
          `pending good: B1 changes must be uncommitted at judge time; status ${JSON.stringify(status)}`,
        );
        await checkPendingJudge();
      }
    }
  }

  if (only === undefined) {
    // A temporary copy of the bench with the test-only two-turn case, and the kit copied next to it.
    const tree = join(base, 'tree');
    const bench = join(tree, 'docs', 'tasks', 'B151');
    mkdirSync(join(bench, 'cases', 'two-turn'), { recursive: true });
    copyFileSync(runScript, join(bench, 'run.mjs'));
    cpSync(join(repoRoot, 'kit'), join(tree, 'kit'), { recursive: true });
    writeFileSync(join(bench, 'cases', 'two-turn', 'case.mjs'), TWO_TURN);
    const treeRun = join(bench, 'run.mjs');

    // Two turns, good: the second turn resumes the first session; cost is the sum of both turns (0.4 each).
    const log = join(base, 'two-good.log');
    const good = runBench(treeRun, bench, ['--case', 'two-turn', '--reps', '1'], join(base, 'two-good'), {
      FAKE_CLAUDE_MODE: 'good',
      FAKE_CLAUDE_LOG: log,
    });
    const calls = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const rec = records(join(base, 'two-good'))[0] ?? {};
    check(
      good.status === 0 && rec.verdict === 'pass' && rec.turns === 2 && near(rec.costUsd, 0.8),
      `two-turn good: expected pass, 2 turns, cost 0.8; runner exit ${good.status}; record ${JSON.stringify(rec)}; stderr ${good.stderr}`,
    );
    check(
      calls.length === 2 && !calls[0].args.includes('--resume') &&
        calls[1].args[calls[1].args.indexOf('--resume') + 1] === 'sess-two-turn-1-1',
      `two-turn resume: expected turn 2 to resume sess-two-turn-1-1; calls ${JSON.stringify(calls)}`,
    );
    check(
      existsSync(join(base, 'two-good', 'runs', 'two-turn-1.t2.stdout')),
      'two-turn: raw output of turn 2 must sit beside the run folder',
    );
    // Tools: every turn's --allowedTools lists each file of the copy's bin/, bare and with bash, and no folder form.
    const kitPath = join(base, 'two-good', 'kit');
    const scripts = readdirSync(join(kitPath, 'bin'));
    const toolsOf = (args) => {
      const at = args.indexOf('--allowedTools');
      return at >= 0 ? String(args[at + 1]) : '';
    };
    const toolsOk = (tools) =>
      scripts.length > 0 &&
      scripts.every((f) => tools.includes(`Bash(${kitPath}/bin/${f}:*)`) && tools.includes(`Bash(bash ${kitPath}/bin/${f}:*)`)) &&
      !tools.includes(`Bash(${kitPath}/bin/:*)`) && !tools.includes(`Bash(bash ${kitPath}/bin/:*)`);
    check(
      calls.length === 2 && calls.every((c) => toolsOk(toolsOf(c.args))),
      `allowed tools: expected every bin script bare and with bash, no folder form; values ${JSON.stringify(calls.map((c) => toolsOf(c.args)))}`,
    );
    // Prompt: the launcher appends our arguments after its own; claude reads the first positional one as the prompt, so
    // -p and the turn's text must come first (a stray word there replaces the message).
    const ownArgs = (args) => args.slice(args.indexOf('--append-system-prompt') + 2);
    check(
      ['Primera parte.', 'Segunda parte.'].every((text, i) => {
        const own = ownArgs(calls[i]?.args ?? []);
        return own[0] === '-p' && own[1] === text;
      }),
      `prompt: expected -p and the turn text first; got ${JSON.stringify(calls.map((c) => ownArgs(c.args).slice(0, 3)))}`,
    );
    // Turns: two turns of 3 model turns each are recorded as 6.
    check(rec.modelTurns === 6, `two-turn modelTurns: expected 6 (sum of num_turns); record ${JSON.stringify(rec)}`);

    // A judge verdict outside pass, fail and inconclusive is recorded as inconclusive.
    mkdirSync(join(bench, 'cases', 'odd-verdict'), { recursive: true });
    writeFileSync(join(bench, 'cases', 'odd-verdict', 'case.mjs'), ODD_VERDICT);
    const odd = runBench(treeRun, bench, ['--case', 'odd-verdict', '--reps', '1'], join(base, 'odd-verdict'), {
      FAKE_CLAUDE_MODE: 'good',
    });
    const oddRec = records(join(base, 'odd-verdict'))[0] ?? {};
    check(
      odd.status === 0 && oddRec.verdict === 'inconclusive' && /no valid verdict/.test(oddRec.reason),
      `odd verdict: expected inconclusive; runner exit ${odd.status}; record ${JSON.stringify(oddRec)}`,
    );

    // Two turns, bad: the judge fails.
    const badRun = runBench(treeRun, bench, ['--case', 'two-turn', '--reps', '1'], join(base, 'two-bad'), {
      FAKE_CLAUDE_MODE: 'bad',
    });
    const badRec = records(join(base, 'two-bad'))[0] ?? {};
    check(badRun.status === 0 && badRec.verdict === 'fail', `two-turn bad: expected fail; record ${JSON.stringify(badRec)}`);

    // Unknown cost: each turn without total_cost_usd counts as --run-cap (1 per turn, 2 turns).
    const unknown = runBench(treeRun, bench, ['--case', 'two-turn', '--reps', '1'], join(base, 'two-unknown'), {
      FAKE_CLAUDE_MODE: 'good',
      FAKE_CLAUDE_COST: 'unknown',
    });
    const unknownRec = records(join(base, 'two-unknown'))[0] ?? {};
    check(
      unknown.status === 0 && unknownRec.verdict === 'pass' && near(unknownRec.costUsd, 2),
      `unknown cost: expected cost 2 (run-cap per turn); record ${JSON.stringify(unknownRec)}`,
    );

    // Permission denial on a run that fails its judge: inconclusive, not fail.
    const denied = runBench(treeRun, bench, ['--case', 'two-turn', '--reps', '1'], join(base, 'two-denied'), {
      FAKE_CLAUDE_MODE: 'bad-denied',
    });
    const deniedRec = records(join(base, 'two-denied'))[0] ?? {};
    check(
      denied.status === 0 && deniedRec.verdict === 'inconclusive' && deniedRec.denials >= 1,
      `denial: expected inconclusive with denials; record ${JSON.stringify(deniedRec)}`,
    );

    // Budget cut: the turn ends with error_max_budget_usd: inconclusive, one turn run.
    const budget = runBench(treeRun, bench, ['--case', 'two-turn', '--reps', '1'], join(base, 'two-budget'), {
      FAKE_CLAUDE_MODE: 'budget',
    });
    const budgetRec = records(join(base, 'two-budget'))[0] ?? {};
    check(
      budget.status === 0 && budgetRec.verdict === 'inconclusive' && /budget/.test(budgetRec.reason) && budgetRec.turns === 1,
      `budget cut: expected inconclusive in one turn; record ${JSON.stringify(budgetRec)}`,
    );

    // Cap: each run reserves 2 (two turns at 1); with cost 0.8 per run and cap 3, the third run is refused.
    const capOut = join(base, 'two-cap');
    const capped = runBench(treeRun, bench, ['--case', 'two-turn', '--reps', '3', '--cap', '3', '--run-cap', '1'], capOut, {
      FAKE_CLAUDE_MODE: 'good',
    });
    const capRecs = records(capOut);
    const spentCap = capRecs.reduce((sum, r) => sum + r.costUsd, 0);
    check(
      capped.status === 3 && capRecs.length === 2 && near(spentCap, 1.6) && spentCap <= 3,
      `cap: expected exit 3 after 2 runs at 1.6 USD; exit ${capped.status}; records ${JSON.stringify(capRecs)}`,
    );

    // Usage: an output folder inside the repository, and an unknown case, are refused before anything is written.
    const inside = runBench(runScript, here, ['--case', 'close'], join(repoRoot, 'kit', 'selftest-out'), {});
    check(inside.status === 2 && !existsSync(join(repoRoot, 'kit', 'selftest-out')), `inside repo: expected exit 2; exit ${inside.status}`);
    const unknownCase = runBench(runScript, here, ['--case', 'nope'], join(base, 'unknown-case'), {});
    check(unknownCase.status === 2, `unknown case in run.mjs: expected exit 2; exit ${unknownCase.status}`);
  }
} catch (e) {
  failures.push(`setup failed: ${e.message}`);
} finally {
  rmSync(base, { recursive: true, force: true });
}

if (failures.length > 0) {
  for (const f of failures) process.stderr.write(`selftest: FAIL ${f}\n`);
  process.stderr.write(`selftest: ${failures.length} of ${checks} checks failed\n`);
  process.exit(1);
}
console.log(`selftest: ${checks} checks ok`);
process.exit(0);
