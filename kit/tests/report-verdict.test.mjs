import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B91: a report that says `completed` with a scenario `Result: fail` is not verified; the planner's texts are fixed.
const kit = resolve(new URL('..', import.meta.url).pathname);
const root = resolve(kit, '..');
const script = join(kit, 'bin/flucastr-scope');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-report-verdict-'));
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
const scope = (repo, mode) => {
  const r = spawnSync('bash', [script, mode, 'T1'], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};

// Fixture: Areas is src/a.txt; `before` is recorded, then src/a.txt changes (inside Areas).
const makeRepo = () => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/b.txt', 'b\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/T1.md', '# T1 fixture\n\n## Goal\nWork.\n\n## Areas\n- `src/a.txt`\n\n## Scenarios\n- none\n');
  assert.equal(scope(repo, 'before').code, 0);
  return repo;
};
const report = (repo, body) => write(repo, 'docs/handoffs/T1.report.md', body);
const editInside = (repo) => write(repo, 'src/a.txt', 'a changed\n');

try {
  // Completed with a failed scenario: not verified (2), and the message names the cause.
  {
    const repo = makeRepo();
    editInside(repo);
    report(repo, '# T1 Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: x\n  - Result: fail — x\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('not verified'), r.out);
    assert.ok(r.out.includes('completed') && r.out.includes('Result: fail'), r.out);
    assert.ok(!r.out.includes('all within Areas'), r.out);
  }
  // Completed with a failed scenario, in every spelling of Status and Result: 2.
  for (const status of ['**Status:** completed (con nota)', '**Status:** **completed**', 'Status: completed']) {
    for (const result of ['- Result: fail (motivo)', '- Result: **fail**', 'Result: Fail', '- Result: failed']) {
      const repo = makeRepo();
      editInside(repo);
      report(repo, `# T1 Report\n\n${status}\n\n## Evidence\n- Scenario: x\n  ${result}\n`);
      const r = scope(repo, 'after');
      assert.equal(r.code, 2, `${status} / ${result}\n${r.out}`);
    }
  }
  // Blocked or interrupted with a failed scenario: today's result (0 inside Areas).
  for (const status of ['**Status:** blocked', '**Status:** interrupted']) {
    const repo = makeRepo();
    editInside(repo);
    report(repo, `${status}\n- Result: fail — x\n`);
    assert.equal(scope(repo, 'after').code, 0);
  }
  // Completed without a fail line: pass, not run, the template's own lines: 0.
  for (const body of [
    '**Status:** completed\n  - Result: pass — ok\n',
    '**Status:** completed\n  - Result: not run — no browser\n',
    '**Status:** completed\n  - Result: pass — 0 fail\n',
    '**Status:** completed\n  - Result: pass | fail | not run — <concise outcome>\n',
    '**Status:** completed | blocked | interrupted\n  - Result: fail — x\n',
    '**Status:** blocked\n  - Result: fail — x\n',
  ]) {
    const repo = makeRepo();
    editInside(repo);
    report(repo, body);
    const r = scope(repo, 'after');
    assert.equal(r.code, 0, `${body}\n${r.out}`);
  }
  // Notes and punctuation after the words do not dodge the check.
  for (const body of [
    'Status: completed — todo ok\n- Result: fail.\n',
    'Status: completed, con nota\n- Result: fail, ver abajo\n',
    '**Status:** completed.\n- Result: fail sin detalle\n',
  ]) {
    const repo = makeRepo();
    editInside(repo);
    report(repo, body);
    const r = scope(repo, 'after');
    assert.equal(r.code, 2, `${body}\n${r.out}`);
  }
  // No report: 0 inside Areas.
  {
    const repo = makeRepo();
    editInside(repo);
    assert.equal(scope(repo, 'after').code, 0);
  }
  // A change outside Areas still exits 1, even when the report contradicts itself.
  {
    const repo = makeRepo();
    write(repo, 'src/b.txt', 'b changed\n');
    report(repo, '**Status:** completed\n  - Result: fail — x\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('out of scope: src/b.txt'), r.out);
  }

  // The fixed texts of B91 are in place (text only; size caps are in budget.test.mjs).
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const template = read('kit/templates/report.md');
  const handoff = read('kit/directives/handoff.md');
  const planner = read('kit/directives/planner.md');
  const autonomy = read('kit/directives/autonomy.md');
  assert.ok(template.includes('Unasked choices: `Ruling: what — why — cost if wrong`.'), 'report template lacks the Ruling line');
  assert.ok(handoff.includes('`bin/flucastr-quality mutate <ID>`'), 'handoff lacks the quality command');
  assert.ok(!planner.includes('others are builder work unless asked.'), 'planner keeps the replaced phrase');
  assert.ok(autonomy.includes('## Small changes\n'), 'autonomy lacks the Small changes section');
  assert.ok(autonomy.indexOf('## Small changes') < autonomy.indexOf('## Stop and ask only when'), 'Small changes must come before Stop and ask');

  console.log('report verdict checks passed: completed with Result: fail exits 2; fixed B91 texts present');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
