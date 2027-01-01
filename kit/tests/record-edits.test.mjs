import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B169.3: edits to the project records (BACKLOG.md, AGENTS.md, docs/** of the root) are listed by `after`, never refused.
// Every fixture is a temporary git repository.
const root = resolve(new URL('../..', import.meta.url).pathname);
const handoffBin = join(root, 'kit/bin/flucastr-handoff');
const scopeBin = join(root, 'kit/bin/flucastr-scope');
const quality = join(root, 'kit/bin/flucastr-quality');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-record-edits-test-'));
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
const run = (repo, ...args) => {
  const r = spawnSync('bash', [handoffBin, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const scope = (repo, mode) => {
  const r = spawnSync('bash', [scopeBin, mode, 'T1.2'], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, lines: `${r.stdout}${r.stderr}`.split('\n') };
};
const gitPath = (repo, path) => resolve(repo, git(repo, 'rev-parse', '--git-path', path).trim());

const handoffText = (areas) => `# T1.2 fixture\n\n## Goal\nWork.\n\n## Areas\n${areas}\n\n## Check\n- none — docs only\n\n## Scenarios\n- none\n`;
const reportText = `# T1.2 Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: fixture\n  - Command or observation: \`fixture\`\n  - Result: pass - fixture ok\n`;

// A fixture repository with one product file in Areas, one outside, and the handoff committed to nothing (as in the kit).
const makeRepo = (areas = '- `src/a.txt`') => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'a\n');
  write(repo, 'src/header.txt', 'header\n');
  write(repo, 'AGENTS.md', '# Rules\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  write(repo, 'docs/handoffs/T1.2.md', handoffText(areas));
  return repo;
};
// The record edits of Scenario 1: AGENTS.md and BACKLOG.md edited, a new docs/tasks/T1.md, all after `before`.
const editRecords = (repo) => {
  write(repo, 'AGENTS.md', '# Rules\n\nEdited during construction.\n');
  write(repo, 'BACKLOG.md', '## Must\n- [ ] T1 fixture\n');
  write(repo, 'docs/tasks/T1.md', '## State\nProposal.\n');
};
const RECORDS = ['AGENTS.md', 'BACKLOG.md', 'docs/tasks/T1.md'];

try {
  // Scenario 1: record edits and an edit inside Areas; accept exits 0, each record path is listed, nothing is marked failed.
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    editRecords(repo);
    write(repo, 'docs/handoffs/T1.2.report.md', reportText);
    const r = run(repo, 'accept', 'T1.2');
    assert.equal(r.code, 0, r.out);
    for (const p of RECORDS) {
      assert.ok(r.out.includes(`record changed, not refused: ${p}\n`), `missing the line for ${p}: ${r.out}`);
    }
    assert.ok(!r.out.includes('out of scope'), r.out);
    assert.ok(!existsSync(gitPath(repo, 'flucastr-failed')), 'no failure may be recorded for record edits');
  }

  // Scenario 2: the same record edits plus a product file outside Areas; after exits 1 and names only the product file.
  {
    const repo = makeRepo();
    assert.equal(run(repo, 'prepare', 'T1.2').code, 0);
    write(repo, 'src/a.txt', 'a changed\n');
    editRecords(repo);
    write(repo, 'src/header.txt', 'header rewritten\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    const outOfScope = r.lines.filter((l) => l.startsWith('out of scope:'));
    assert.deepEqual(outOfScope, ['out of scope: src/header.txt'], r.out);
    for (const p of RECORDS) {
      assert.ok(!r.out.includes(`out of scope: ${p}`), `a record must not be named out of scope: ${r.out}`);
    }
    assert.ok(existsSync(gitPath(repo, 'flucastr-failed')), 'the out-of-scope product change is recorded as a failure');
  }

  // Scenario 3: a child repository's docs/x.md is not a record; its change outside Areas exits 1 and names it.
  {
    const repo = makeRepo();
    write(repo, 'child/docs/x.md', 'x\n');
    write(repo, 'child/a.js', 'a\n');
    git(join(repo, 'child'), 'init', '-q');
    git(join(repo, 'child'), 'add', '-A');
    git(join(repo, 'child'), 'config', 'user.email', 'fixture@example.invalid');
    git(join(repo, 'child'), 'config', 'user.name', 'fixture');
    git(join(repo, 'child'), 'commit', '-q', '-m', 'child fixture');
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'child/docs/x.md', 'x changed\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 1, r.out);
    assert.ok(r.out.includes('out of scope: child/docs/x.md'), r.out);
  }

  // Scenario 4: a record listed in Areas is a normal allowed change and is not printed.
  {
    const repo = makeRepo('- `BACKLOG.md`');
    assert.equal(scope(repo, 'before').code, 0);
    write(repo, 'BACKLOG.md', '## Must\n- [ ] T1 fixture\n');
    const r = scope(repo, 'after');
    assert.equal(r.code, 0, r.out);
    assert.ok(!r.out.includes('record changed'), `a record in Areas must not be printed: ${r.out}`);
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('record edits: records listed and not refused, product changes still refused, child repositories unchanged');
