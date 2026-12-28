import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B122.1: `prepare` requires a `## Check` section, and `flucastr-scope before` freezes it with the Tests: command and its baseline.
// Temporary git repositories only; the project's own tests are not run here.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scope = join(kit, 'bin/flucastr-scope');
const wrapper = join(kit, 'bin/flucastr-handoff');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-handoff-check-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
};
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const run = (repo, script, ...args) => {
  const r = spawnSync('bash', [script, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const gitPath = (repo, path) => resolve(repo, git(repo, 'rev-parse', '--git-path', path).trim());
// B146.1: accept needs flucastr-quality mutate's mark on the current changes; mutate writes it (a fixture check or a "not run").
const review = (repo) => {
  const r = spawnSync('node', [join(kit, 'bin/flucastr-quality'), 'mutate', 'T1.2'], { cwd: repo, env, encoding: 'utf8' });
  assert.ok(existsSync(gitPath(repo, 'flucastr-quality/T1.2')), `mutate must write its review mark: ${r.stdout}${r.stderr}`);
};
const recordPath = (repo) => gitPath(repo, 'flucastr-scope/T1.2');
const checkPath = (repo) => gitPath(repo, 'flucastr-check/T1.2');
const ledgerPath = (repo) => gitPath(repo, 'flucastr-handoffs');
const nothingRecorded = (repo) => !existsSync(recordPath(repo)) && !existsSync(checkPath(repo)) && !existsSync(ledgerPath(repo));

// A handoff with Areas and, when `check` is given, a ## Check section with that body.
const handoffText = (check) => [
  '# T1.2 fixture',
  '',
  '## Goal',
  'Work.',
  '',
  '## Areas',
  '- `src/a.txt`',
  '',
  ...(check === undefined ? [] : ['## Check', ...check.split('\n'), '']),
  '## Scenarios',
  '- none',
  '',
].join('\n');

// A fixture repository on task T1 (so no cross-task gate applies), with AGENTS.md holding `tests` as its Tests: line.
const makeRepo = ({ check, tests } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  if (tests !== undefined) write(repo, 'AGENTS.md', `# Rules\n\nTests: ${tests}\n`);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  if (check !== null) write(repo, 'docs/handoffs/T1.2.md', handoffText(check));
  return repo;
};

try {
  // Given a handoff with no ## Check, When prepare, Then exit 2, the message names ## Check, and nothing is recorded.
  {
    const repo = makeRepo({ check: undefined });
    const r = run(repo, wrapper, 'prepare', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /## Check/);
    assert.ok(nothingRecorded(repo), 'a handoff without ## Check must record nothing');
  }
  // Given an empty ## Check, When prepare or before, Then exit 2, the message names ## Check, and nothing is recorded.
  {
    const repo = makeRepo({ check: '' });
    const r = run(repo, wrapper, 'prepare', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /## Check/);
    assert.ok(nothingRecorded(repo), 'an empty ## Check must record nothing');
    const direct = run(repo, scope, 'before', 'T1.2');
    assert.equal(direct.code, 2, direct.out);
    assert.match(direct.out, /## Check/);
    assert.ok(nothingRecorded(repo), 'before must refuse an empty ## Check and record nothing');
  }
  // Given a malformed ## Check (prose, not a list line), When prepare, Then exit 2 and nothing is recorded.
  {
    const repo = makeRepo({ check: 'run the tests by hand' });
    const r = run(repo, wrapper, 'prepare', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /## Check/);
    assert.ok(nothingRecorded(repo), 'a malformed ## Check must record nothing');
  }
  // Given `- none` without a reason, When prepare, Then exit 2 and nothing is recorded.
  {
    const repo = makeRepo({ check: '- none' });
    const r = run(repo, wrapper, 'prepare', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(nothingRecorded(repo), '- none without a reason must record nothing');
  }
  // Given a command and a none line together, When prepare, Then exit 2 and nothing is recorded.
  {
    const repo = makeRepo({ check: '- `true`\n- none — docs only' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 2);
    assert.ok(nothingRecorded(repo), 'a mixed ## Check must record nothing');
  }
  // Given `- none — docs only`, When prepare, Then exit 0 and the frozen check is none/docs only.
  {
    const repo = makeRepo({ check: '- none — docs only' });
    const r = run(repo, wrapper, 'prepare', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'none\tdocs only\n');
  }
  // Given `- \`true\`` and the Tests: line `exit 1`, When prepare, Then exit 0, the output says the tests already fail,
  // and the frozen check holds check/true, tests/exit 1 and baseline/1.
  {
    const repo = makeRepo({ check: '- `true`', tests: 'exit 1' });
    const r = run(repo, wrapper, 'prepare', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /already fail/);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'check\ttrue\ntests\texit 1\nbaseline\t1\n');
  }
  // Given the Tests: line `exit 0`, When before, Then the baseline is 0 and the output says the tests pass.
  {
    const repo = makeRepo({ check: '- `true`\n- `exit 0`', tests: 'exit 0' });
    const r = run(repo, scope, 'before', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /pass before the change/);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'check\ttrue\ncheck\texit 0\ntests\texit 0\nbaseline\t0\n');
  }
  // Given a Tests: line between backticks, When before, Then the command is frozen and run without them.
  {
    const repo = makeRepo({ check: '- `true`', tests: '`exit 3`' });
    assert.equal(run(repo, scope, 'before', 'T1.2').code, 0);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'check\ttrue\ntests\texit 3\nbaseline\t3\n');
  }
  // Given a Tests: line that only ends in a backtick, When before, Then nothing is stripped from the command.
  {
    const repo = makeRepo({ check: '- `true`', tests: 'echo `true`' });
    assert.equal(run(repo, scope, 'before', 'T1.2').code, 0);
    assert.match(readFileSync(checkPath(repo), 'utf8'), /^tests\techo `true`$/m);
  }
  // Given tests slower than FLUCASTR_CHECK_TIMEOUT, When before, Then they are cut and the baseline is the timeout status.
  if (spawnSync('bash', ['-c', 'command -v timeout']).status === 0) {
    const repo = makeRepo({ check: '- `true`', tests: 'sleep 20' });
    env.FLUCASTR_CHECK_TIMEOUT = '1';
    const r = run(repo, scope, 'before', 'T1.2');
    delete env.FLUCASTR_CHECK_TIMEOUT;
    assert.equal(r.code, 0, r.out);
    assert.match(readFileSync(checkPath(repo), 'utf8'), /^baseline\t124$/m);
  }
  // Given a ## Check and no Tests: line, When before, Then no tests or baseline line is frozen.
  {
    const repo = makeRepo({ check: '- `true`' });
    assert.equal(run(repo, scope, 'before', 'T1.2').code, 0);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'check\ttrue\n');
  }
  // Given a Tests: command that creates an untracked file, When prepare then after with no other change, Then exit 0;
  // a file the builder then writes is still a change outside Areas.
  {
    const repo = makeRepo({ check: '- `true`', tests: 'printf x > made.txt' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    assert.ok(existsSync(join(repo, 'made.txt')), 'the baseline must have run');
    const clean = run(repo, scope, 'after', 'T1.2');
    assert.equal(clean.code, 0, clean.out);
    write(repo, 'stray.txt', 'stray\n');
    const stray = run(repo, scope, 'after', 'T1.2');
    assert.equal(stray.code, 1, stray.out);
    assert.match(stray.out, /out of scope: stray\.txt/);
  }
  // Given a frozen record, When clear, Then the record and the frozen check are removed.
  {
    const repo = makeRepo({ check: '- `true`', tests: 'exit 1' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    assert.ok(existsSync(recordPath(repo)) && existsSync(checkPath(repo)), 'prepare must freeze the check');
    assert.equal(run(repo, scope, 'clear', 'T1.2').code, 0);
    assert.ok(!existsSync(recordPath(repo)), 'clear must remove the record');
    assert.ok(!existsSync(checkPath(repo)), 'clear must remove the frozen check');
  }
  // Given no ## Check, When before, Then today's behavior: no check is frozen and the tests do not run.
  {
    const repo = makeRepo({ check: undefined, tests: 'printf x > ran.txt' });
    assert.equal(run(repo, scope, 'before', 'T1.2').code, 0);
    assert.ok(!existsSync(checkPath(repo)), 'without ## Check nothing is frozen');
    assert.ok(!existsSync(join(repo, 'ran.txt')), 'without ## Check the Tests: command must not run');
  }
  // B122.2: `validated` (and so `accept`) runs the frozen check and refuses on failure; `recheck` replaces a wrong frozen check.
  const reportOf = (repo, status = 'completed', results = ['pass']) =>
    write(repo, 'docs/handoffs/T1.2.report.md', ['# T1.2 report', '', `Status: ${status}`, '', '## Scenarios', ...results.map((r) => `- Result: ${r}`), ''].join('\n'));
  const markPath = (repo) => gitPath(repo, 'flucastr-validated/T1.2');
  // Given a frozen check that passes and a completed report, When accept, Then exit 0, marked, and the record is cleared.
  {
    const repo = makeRepo({ check: '- `true`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(markPath(repo)), 'a passing check must mark the handoff');
    assert.ok(!existsSync(recordPath(repo)) && !existsSync(checkPath(repo)), 'accept clears the record');
  }
  // Given a check that reads standard input, When accept is run with input waiting, Then the check sees it closed.
  {
    const repo = makeRepo({ check: '- `! read -r x`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = spawnSync('bash', [wrapper, 'accept', 'T1.2'], { cwd: repo, env, encoding: 'utf8', input: 'y\n' });
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
  }
  // Given a frozen check that fails, When accept, Then not 0, the output shows the command, exit status and last output, no mark, record kept.
  {
    const repo = makeRepo({ check: '- `echo boom-line; exit 3`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.notEqual(r.code, 0, r.out);
    assert.match(r.out, /echo boom-line; exit 3/);
    assert.match(r.out, /exit 3/);
    assert.match(r.out, /boom-line/);
    assert.ok(!existsSync(markPath(repo)), 'a failing check must not mark the handoff');
    assert.ok(existsSync(recordPath(repo)) && existsSync(checkPath(repo)), 'a failing check keeps the record');
  }
  // Given ## Check edited after prepare, When validated, Then the frozen command runs (exit 1), not the new one (true).
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    reportOf(repo);
    const r = run(repo, scope, 'validated', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /exit 1/);
    assert.ok(!existsSync(markPath(repo)), 'the frozen check decides, so nothing is marked');
  }
  // Given the tests already failed before the change (baseline 1), When accept, Then the tests do not block and the output says so.
  {
    const repo = makeRepo({ check: '- `true`', tests: 'exit 1' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /already failed/);
    assert.ok(existsSync(markPath(repo)));
  }
  // Given a Tests: baseline of 0 that fails now, When accept, Then not 0, the tests' output is shown, and no mark.
  {
    const flag = join(sandbox, 'b122-2-flag');
    writeFileSync(flag, '');
    env.FLUCASTR_TEST_FLAG = flag;
    const repo = makeRepo({ check: '- `true`', tests: 'test -f "$FLUCASTR_TEST_FLAG"' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    rmSync(flag);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    delete env.FLUCASTR_TEST_FLAG;
    assert.notEqual(r.code, 0, r.out);
    assert.match(r.out, /test -f/);
    assert.ok(!existsSync(markPath(repo)), 'a tests line that fails now must not mark the handoff');
  }
  // Given a check that writes a new file and fails, When validated then after, Then after exits 0; a stray file is still out of scope.
  {
    const repo = makeRepo({ check: '- `printf x > made-by-check.txt; exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    reportOf(repo);
    assert.equal(run(repo, scope, 'validated', 'T1.2').code, 2);
    assert.ok(existsSync(gitPath(repo, 'flucastr-check/T1.2.files')), 'the check run must record the files it changed');
    const own = run(repo, scope, 'after', 'T1.2');
    assert.equal(own.code, 0, own.out);
    write(repo, 'stray.txt', 'stray\n');
    const stray = run(repo, scope, 'after', 'T1.2');
    assert.equal(stray.code, 1, stray.out);
    assert.match(stray.out, /out of scope: stray\.txt/);
  }
  // Given `- none — docs only`, When accept, Then exit 0, the output says not verified with the reason, and the handoff is marked.
  {
    const repo = makeRepo({ check: '- none — docs only' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /not verified/);
    assert.match(r.out, /docs only/);
    assert.ok(existsSync(markPath(repo)));
  }
  // Given a handoff with ## Check and no frozen file, When validated, Then refused and not marked; without ## Check, validated marks as before.
  {
    const repo = makeRepo({ check: undefined });
    assert.equal(run(repo, scope, 'before', 'T1.2').code, 0);
    reportOf(repo);
    assert.equal(run(repo, scope, 'validated', 'T1.2').code, 0);
    assert.ok(existsSync(markPath(repo)), 'without ## Check, validated keeps today\'s behavior');
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    const r = run(repo, scope, 'validated', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.ok(!existsSync(markPath(repo)), 'a ## Check without a frozen file must not mark the handoff');
  }
  // Given a wrong frozen command and the handoff fixed, When recheck, Then the new check is frozen, the snapshot and baseline stay, and the output shows old and new.
  {
    const repo = makeRepo({ check: '- `exit 1`', tests: 'exit 0' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    const snapshot = readFileSync(recordPath(repo), 'utf8');
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    const r = run(repo, scope, 'recheck', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /check exit 1/);
    assert.match(r.out, /check true/);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'check\ttrue\ntests\texit 0\nbaseline\t0\n');
    // B122.3a: recheck changes only the handoff's own line of the snapshot.
    const afterSnap = readFileSync(recordPath(repo), 'utf8');
    const otherLines = (s) => s.split('\n').filter((l) => !l.endsWith('\tdocs/handoffs/T1.2.md'));
    assert.deepEqual(otherLines(afterSnap), otherLines(snapshot), 'recheck must keep the snapshot except the handoff line');
    assert.notEqual(afterSnap, snapshot, 'recheck must update the handoff line of the snapshot');
    reportOf(repo);
    assert.equal(run(repo, scope, 'validated', 'T1.2').code, 0);
  }
  // Given no record, When recheck, Then exit 2 and the frozen check is unchanged.
  {
    const repo = makeRepo({ check: '- `true`' });
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 2);
    assert.ok(!existsSync(checkPath(repo)), 'recheck without a record must freeze nothing');
  }
  // B122.3: every check replaced by recheck is listed at accept; a replaced check runs no more.
  const replacedPath = (repo) => gitPath(repo, 'flucastr-check/T1.2.replaced');
  // Given a check replaced twice (flucastr-scope recheck, then flucastr-handoff recheck), When validated (the step accept runs after its scope check), Then both are listed and the check runs once.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `exit 2`'));
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    assert.equal(run(repo, wrapper, 'recheck', 'T1.2').code, 0);
    reportOf(repo);
    const r = run(repo, scope, 'validated', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /check exit 1/);
    assert.match(r.out, /check exit 2/);
    assert.match(r.out, /check `true` exit 0/);
    assert.ok(existsSync(markPath(repo)), 'the passing frozen check marks the handoff');
  }
  // Given a replaced check whose handoff still fails, When validated, Then the replaced list is shown, the failure is shown, and the handoff is not marked.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `exit 3`'));
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 0);
    reportOf(repo);
    const r = run(repo, scope, 'validated', 'T1.2');
    assert.notEqual(r.code, 0, r.out);
    assert.match(r.out, /check exit 1/);
    assert.match(r.out, /exit 3/);
    assert.ok(!existsSync(markPath(repo)), 'a failing check must not mark the handoff');
  }
  // Given a replaced check, When clear, Then the replaced list is removed; and a new before removes a list left behind.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 0);
    assert.ok(existsSync(replacedPath(repo)), 'recheck must keep the replaced check');
    assert.equal(run(repo, scope, 'clear', 'T1.2').code, 0);
    assert.ok(!existsSync(replacedPath(repo)), 'clear must remove the replaced list');
    write(repo, '.git/flucastr-check/T1.2.replaced', 'check\texit 9\n');
    assert.equal(run(repo, scope, 'before', 'T1.2').code, 0);
    assert.ok(!existsSync(replacedPath(repo)), 'a new before must remove the replaced list');
    reportOf(repo);
    const r = run(repo, scope, 'validated', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /replaced these checks/);
  }
  // Given the same record in two repositories, When flucastr-handoff recheck in one and flucastr-scope recheck in the other, Then the same output, exit status and frozen check.
  {
    const a = makeRepo({ check: '- `exit 1`' });
    const b = makeRepo({ check: '- `exit 1`' });
    for (const repo of [a, b]) {
      assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
      write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    }
    const viaScope = run(a, scope, 'recheck', 'T1.2');
    const viaWrapper = run(b, wrapper, 'recheck', 'T1.2');
    assert.equal(viaWrapper.code, viaScope.code, viaWrapper.out);
    assert.equal(viaWrapper.out, viaScope.out);
    assert.equal(readFileSync(checkPath(b), 'utf8'), readFileSync(checkPath(a), 'utf8'));
  }
  // B122.3a: after recheck, accept runs (its scope step accepts the corrected ## Check) and lists the replaced check.
  const copyPath = (repo) => gitPath(repo, 'flucastr-check/T1.2.handoff');
  // Given a frozen check that fails, When only ## Check is edited, then recheck, then accept with a completed report, Then exit 0 and the replaced check is listed.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /check exit 1/);
    assert.ok(existsSync(markPath(repo)), 'accept after recheck must mark the handoff');
  }
  // Given a record, When ## Check and ## Areas both change, Then recheck exits 2, freezes nothing new, and after still flags the handoff.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    const frozen = readFileSync(checkPath(repo), 'utf8');
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`').replace('src/a.txt', 'src/b.txt'));
    const r = run(repo, scope, 'recheck', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), frozen, 'a refused recheck must freeze nothing new');
    assert.ok(!existsSync(replacedPath(repo)), 'a refused recheck must keep no replaced check');
    const a = run(repo, scope, 'after', 'T1.2');
    assert.equal(a.code, 1, a.out);
    assert.match(a.out, /out of scope: docs\/handoffs\/T1\.2\.md/);
  }
  // Given the handoff edited without recheck, When accept, Then it is refused as out of scope and not marked.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /out of scope: docs\/handoffs\/T1\.2\.md/);
    assert.ok(!existsSync(markPath(repo)), 'an unrechecked handoff edit must not mark the handoff');
  }
  // Given two valid rechecks in a row, When accept, Then exit 0 and both replaced checks are listed.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `exit 2`'));
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 0);
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    assert.equal(run(repo, scope, 'recheck', 'T1.2').code, 0);
    reportOf(repo);
    review(repo);
    const r = run(repo, wrapper, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /check exit 1/);
    assert.match(r.out, /check exit 2/);
  }
  // Given a record without its handoff copy, When recheck, Then exit 2 and nothing changes; clear removes the copy.
  {
    const repo = makeRepo({ check: '- `exit 1`' });
    assert.equal(run(repo, wrapper, 'prepare', 'T1.2').code, 0);
    assert.ok(existsSync(copyPath(repo)), 'before must keep a copy of the handoff');
    rmSync(copyPath(repo));
    write(repo, 'docs/handoffs/T1.2.md', handoffText('- `true`'));
    const r = run(repo, scope, 'recheck', 'T1.2');
    assert.equal(r.code, 2, r.out);
    assert.equal(readFileSync(checkPath(repo), 'utf8'), 'check\texit 1\n', 'a refused recheck keeps the frozen check');
    assert.equal(run(repo, scope, 'clear', 'T1.2').code, 0);
    assert.ok(!existsSync(recordPath(repo)) && !existsSync(checkPath(repo)), 'clear must remove the record');
  }
  // Given the template, the directives and the builder, Then they ask for ## Check and keep the B122.3 rules.
  {
    const template = readFileSync(join(kit, 'templates/handoff.md'), 'utf8');
    assert.ok(template.includes('## Check') && template.indexOf('## Check') < template.indexOf('## Notes'), 'template: ## Check must come before ## Notes');
    assert.ok(template.includes('- `<command>`') && template.includes('- none — <reason>'), 'template: both forms must be shown');
    const directive = readFileSync(join(kit, 'directives/handoff.md'), 'utf8');
    assert.ok(directive.includes('`## Check`'), 'handoff directive lacks ## Check among the sections');
    const delegating = readFileSync(join(kit, 'directives/delegating.md'), 'utf8');
    assert.ok(delegating.includes('`bin/flucastr-handoff recheck <ID>`'), 'delegating.md lacks the recheck command');
    const builder = readFileSync(join(kit, 'agents/builder.md'), 'utf8');
    assert.ok(builder.includes('`flucastr-`'), 'builder.md lacks the no-scripts rule');
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('handoff check: ## Check required and frozen with the Tests: baseline; validated runs it and refuses on failure; recheck replaces it and accept lists replaced checks; in temporary repositories, passed');
