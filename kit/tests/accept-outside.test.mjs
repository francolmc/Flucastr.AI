import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B171.1: a non-blank why keeps an ordinary change outside Areas; a blank one refuses it; a secret or a handoff file is refused
// even with a why. Temporary repositories only.
const root = resolve(new URL('../..', import.meta.url).pathname);
const bin = join(root, 'kit/bin/flucastr-handoff');
const scope = join(root, 'kit/bin/flucastr-scope');
const delegating = readFileSync(join(root, 'kit/directives/delegating.md'), 'utf8');

// The planner's rule: the why keeps the change, and the rule still names restore.
const d31 = delegating.split('\n').find((line) => line.startsWith('- §D31 '));
assert.ok(d31 && d31.includes("flucastr-handoff accept <ID> '<why>'") && d31.includes('say it in the report'), `§D31: ${d31}`);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-accept-outside-'));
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
const recordPath = (repo) => gitPath(repo, 'flucastr-scope/T1.2');
const markPath = (repo) => gitPath(repo, 'flucastr-validated/T1.2');
const failPath = (repo) => gitPath(repo, 'flucastr-failed/T1');

// Areas: src/a.txt only. The frozen check defaults to none; a test can give another.
const handoffText = (check = '- none — docs only') =>
  `# T1.2 fixture\n\n## Goal\nWork.\n\n## Areas\n- \`src/a.txt\`\n\n## Check\n${check}\n\n## Scenarios\n- none\n`;
const reportText = (status, result = 'pass') =>
  `# T1.2 Report\n\n**Status:** ${status}\n\n## Evidence\n- Scenario: fixture\n  - Command or observation: \`fixture\`\n  - Result: ${result} - fixture ok\n`;

// A fixture repository with a dirty file recorded before the snapshot, and the handoff prepared (scope before).
const prepared = ({ check } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/header.txt', 'header\n');
  write(repo, 'config/app.env', 'OLD\n');
  write(repo, 'notes.txt', 'notes\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'notes.txt', 'notes edited before the snapshot\n');
  write(repo, 'docs/handoffs/T1.2.md', handoffText(check));
  const r = run(repo, bin, 'prepare', 'T1.2');
  assert.equal(r.code, 0, r.out);
  return repo;
};

try {
  // No reason, a blank reason: refused as before, with the way to keep it; nothing marked, the record kept.
  {
    const repo = prepared();
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'src/header.txt', 'changed outside Areas\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    for (const args of [['accept', 'T1.2'], ['accept', 'T1.2', ''], ['accept', 'T1.2', '   ']]) {
      const r = run(repo, bin, ...args);
      assert.equal(r.code, 1, `${args.join(' ')}: ${r.out}`);
      assert.match(r.out, /out of scope: src\/header\.txt/);
      assert.match(r.out, /accept T1\.2 '<why>'/);
      assert.ok(!r.out.includes('accepted outside Areas'), r.out);
      assert.ok(!existsSync(markPath(repo)), 'a refused change must not be marked validated');
      assert.ok(existsSync(recordPath(repo)), 'the record is kept when the change is refused');
    }
  }

  // A why keeps the ordinary change; the later checks run and pass, so accept exits 0 and clears the record.
  {
    const repo = prepared();
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'src/header.txt', 'changed outside Areas\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, bin, 'accept', 'T1.2', 'fixture reason');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /flucastr-scope: accepted outside Areas: src\/header\.txt — fixture reason/);
    assert.ok(existsSync(markPath(repo)), 'accept with a why must mark the handoff validated');
    assert.ok(!existsSync(recordPath(repo)), 'accept with a why must clear the record');
    assert.ok(!existsSync(failPath(repo)), 'an accepted reason must not leave a failure mark');
  }

  // The why does not skip the later checks: a failing frozen check refuses the mark and keeps the record.
  {
    const repo = prepared({ check: '- `false`' });
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'src/header.txt', 'changed outside Areas\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, bin, 'accept', 'T1.2', 'fixture reason');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /accepted outside Areas: src\/header\.txt/);
    assert.ok(!existsSync(markPath(repo)), 'a failing frozen check must not be marked');
    assert.ok(existsSync(recordPath(repo)), 'the record is kept when the frozen check fails');
  }

  // The why does not skip the report verdict: a completed report with a failing scenario is refused.
  {
    const repo = prepared();
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'src/header.txt', 'changed outside Areas\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed', 'fail'));
    const r = run(repo, scope, 'after', 'T1.2', 'fixture reason');
    assert.equal(r.code, 2, r.out);
    assert.match(r.out, /says completed but has 1 scenario/);
    assert.ok(!existsSync(gitPath(repo, 'flucastr-collected/T1.2')), 'a refused report is not collected');
  }

  // A secret-named change is refused with a why: named, its value never shown, nothing accepted.
  {
    const repo = prepared();
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'config/app.env', 'SECRETVALUE\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, bin, 'accept', 'T1.2', 'fixture reason');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /config\/app\.env/);
    assert.ok(!r.out.includes('SECRETVALUE'), 'secret values must not be shown');
    assert.ok(!r.out.includes('accepted outside Areas'), r.out);
    assert.ok(!existsSync(markPath(repo)), 'a secret change must not be marked validated');
    assert.ok(!existsSync(gitPath(repo, 'flucastr-collected/T1.2')), 'a refused secret change is not collected');
    assert.ok(existsSync(recordPath(repo)), 'the record is kept when a secret change is refused');
  }

  // A file under docs/handoffs/ (other than this handoff's report) is refused even with a why.
  {
    const repo = prepared();
    write(repo, 'src/a.txt', 'a changed\n');
    write(repo, 'docs/handoffs/T1.9.md', '# other\n');
    write(repo, 'docs/handoffs/T1.2.report.md', reportText('completed'));
    const r = run(repo, bin, 'accept', 'T1.2', 'fixture reason');
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /docs\/handoffs\/T1\.9\.md/);
    assert.ok(!r.out.includes('accepted outside Areas'), r.out);
    assert.ok(!existsSync(markPath(repo)), 'a handoff file change must not be marked validated');
  }

  // Usage: a third argument only for accept and restore; after keeps its two-argument form.
  {
    const repo = prepared();
    assert.equal(run(repo, bin, 'prepare', 'T1.2', 'x').code, 2, 'prepare takes no third argument');
    assert.equal(run(repo, scope, 'before', 'T1.2', 'x').code, 2, 'before takes no third argument');
    assert.equal(run(repo, scope, 'after', 'T1.2').code, 0, 'after with no change outside Areas and no why passes');
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('accept outside Areas: a why keeps an ordinary change and the later checks still run; a blank why, a secret or a handoff file is refused; in temporary repositories, passed');
