import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname);
const bin = join(root, 'kit/bin/flucastr-handoff');

// Behavior of `flucastr-handoff close <TASK>` (B121.2), in invented git projects under a temp folder only.
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-handoff-close-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const run = (repo, ...args) => {
  const r = spawnSync('bash', [bin, ...args], { cwd: repo, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, stdout: r.stdout };
};
// Names left in docs/handoffs, sorted; empty when the folder is missing.
const handoffsOf = (repo) => {
  const dir = join(repo, 'docs/handoffs');
  return existsSync(dir) ? readdirSync(dir).sort() : [];
};

// BACKLOG.md with the given task lines per section.
const backlog = ({ must = [], should = [], could = [], wont = [], done = [] } = {}) =>
  [
    '# Backlog',
    '',
    '## Must',
    ...must,
    '',
    '## Should',
    ...should,
    '',
    '## Could',
    ...could,
    '',
    "## Won't",
    ...wont,
    '',
    '## Done',
    ...done,
    '',
  ].join('\n');

// A git project: BACKLOG.md (null for none), docs/backlog-archive.md (when given), and handoff files.
const makeRepo = ({ backlogText = backlog(), archive, files = [] } = {}) => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  const init = spawnSync('git', ['init', '-q'], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  if (backlogText !== null) write(repo, 'BACKLOG.md', backlogText);
  if (archive !== undefined) write(repo, 'docs/backlog-archive.md', archive);
  for (const name of files) write(repo, `docs/handoffs/${name}`, `content of ${name}\n`);
  return repo;
};

const commit = (repo) => {
  for (const args of [['add', '-A'], ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', 'commit', '-qm', 'x']]) {
    const r = spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  }
};

const ALL_B1 = ['B1.md', 'B1.report.md', 'B1.2b.md', 'B1.2b.report.md', 'B1.10.md', 'B1a.md'];
const OTHERS = ['B10.md', 'B2.md'];

try {
  // Done: the encargos and reports of B1 are deleted, one line each; other tasks stay and are not listed.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Primera tarea'] }), files: [...ALL_B1, ...OTHERS] });
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    for (const name of ALL_B1) {
      assert.ok(!existsSync(join(repo, 'docs/handoffs', name)), `${name} must be deleted`);
      assert.ok(r.stdout.split('\n').includes(`delete docs/handoffs/${name}`), `stdout must list delete ${name}`);
    }
    assert.deepEqual(handoffsOf(repo), OTHERS);
    assert.ok(!r.stdout.includes('nothing to delete'), r.stdout);
    assert.equal(r.stdout.split('\n').filter((l) => l.startsWith('delete ')).length, ALL_B1.length);
    assert.ok(!r.stdout.includes('B10.md') && !r.stdout.includes('B2.md'), 'other tasks must not be listed');
  }

  // Kept: a PNG, another .md, a folder and a symlink stay and get a keep line.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Primera tarea'] }), files: ['B1.md', 'B1-shot.png', 'B1.approach.md'] });
    mkdirSync(join(repo, 'docs/handoffs/evidence'));
    write(repo, 'docs/handoffs/evidence/log.txt', 'log\n');
    symlinkSync(join(repo, 'docs/handoffs/B1.md'), join(repo, 'docs/handoffs/B1b.md'));
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    assert.ok(r.stdout.split('\n').includes('delete docs/handoffs/B1.md'));
    assert.deepEqual(handoffsOf(repo), ['B1-shot.png', 'B1.approach.md', 'B1b.md', 'evidence']);
    assert.ok(lstatSync(join(repo, 'docs/handoffs/B1b.md')).isSymbolicLink(), 'the symlink must remain');
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/log.txt')), 'the evidence folder content must remain');
    for (const name of ['B1-shot.png', 'B1.approach.md', 'B1b.md', 'evidence']) {
      assert.ok(r.stdout.split('\n').includes(`keep docs/handoffs/${name}`), `stdout must list keep ${name}`);
    }
  }

  // Sheet (B169.7): deleted with its folder when git can give it back; other tasks' sheets stay.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Primera tarea'] }), files: ['B1.md'] });
    write(repo, 'docs/tasks/B1.md', '# B1\n');
    write(repo, 'docs/tasks/B1/shot.png', 'png\n');
    write(repo, 'docs/tasks/B10.md', '# B10\n');
    commit(repo);
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    for (const path of ['docs/tasks/B1.md', 'docs/tasks/B1']) {
      assert.ok(!existsSync(join(repo, path)), `${path} must be deleted`);
      assert.ok(r.stdout.split('\n').includes(`delete ${path}`), r.stdout);
    }
    assert.ok(existsSync(join(repo, 'docs/tasks/B10.md')), 'another sheet stays');
    assert.ok(!existsSync(join(repo, 'docs/archive')), 'nothing is archived');
  }

  // Sheet not recoverable from git: untracked, changed after the commit, or with an ignored file in its folder.
  for (const [label, prepare] of [
    ['untracked', (repo) => write(repo, 'docs/tasks/B1.md', '# B1\n')],
    ['changed', (repo) => { write(repo, 'docs/tasks/B1.md', '# B1\n'); commit(repo); write(repo, 'docs/tasks/B1.md', '# B1\nnew\n'); }],
    ['ignored file', (repo) => {
      write(repo, '.gitignore', '*.log\n'); write(repo, 'docs/tasks/B1.md', '# B1\n'); commit(repo);
      write(repo, 'docs/tasks/B1/run.log', 'log\n');
    }],
  ]) {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Primera tarea'] }), files: ['B1.md'] });
    prepare(repo);
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, `${label}: ${r.out}`);
    assert.ok(existsSync(join(repo, 'docs/tasks/B1.md')), `${label}: the sheet stays`);
    assert.match(r.stdout, /^keep docs\/tasks\/B1\.md.*not saved in git/m, label);
  }

  // Won't: a task line under Won't closes it, with or without [ ].
  {
    const repo = makeRepo({ backlogText: backlog({ wont: ['- [ ] B1 Descartada'] }), files: ['B1.md', 'B1.2.report.md', 'B2.md'] });
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    assert.ok(r.stdout.includes('delete docs/handoffs/B1.md'));
    assert.ok(r.stdout.includes('delete docs/handoffs/B1.2.report.md'));
    assert.deepEqual(handoffsOf(repo), ['B2.md']);
  }

  // Archive: [x] B1 in docs/backlog-archive.md, with B1 absent from BACKLOG.md.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B2 Otra'] }), archive: '# Archive\n\n- [x] B1 Archivada\n', files: ['B1.md', 'B2.md'] });
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    assert.ok(r.stdout.includes('delete docs/handoffs/B1.md'));
    assert.deepEqual(handoffsOf(repo), ['B2.md']);
  }

  // Open: a line of B1 or of a subtask under Must, Should or Could blocks, even when [x] or under Done too.
  for (const [label, text] of [
    ['Must [x] with a Done copy', backlog({ must: ['- [x] B1 Abierta'], done: ['- [x] B1 Otra copia'] })],
    ['Should subtask', backlog({ should: ['  - [ ] B1.2 Subtarea abierta'], done: ['- [x] B1 Cerrada'] })],
    ['Could open', backlog({ could: ['- [ ] B1 Duda'] })],
  ]) {
    const repo = makeRepo({ backlogText: text, archive: '- [x] B1 Archivada\n', files: ['B1.md', 'B1.report.md'] });
    write(repo, 'docs/tasks/B1.md', '# B1\n');
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 2, `${label}: ${r.out}`);
    assert.equal(r.stdout, '', `${label}: nothing on stdout`);
    assert.deepEqual(handoffsOf(repo), ['B1.md', 'B1.report.md'], `${label}: nothing deleted`);
    assert.ok(existsSync(join(repo, 'docs/tasks/B1.md')), `${label}: the sheet stays`);
  }

  // Not closed: no B1 line anywhere, only B10 or B1x, only a subtask, or no BACKLOG.md. Nothing deleted.
  for (const [label, repo] of [
    ['no B1 line', makeRepo({ backlogText: backlog({ done: ['- [x] B10 Otra'] }), files: ['B1.md'] })],
    ['B1x only', makeRepo({ backlogText: backlog({ done: ['- [x] B1x Otra'] }), files: ['B1.md'] })],
    ['subtask only under Done', makeRepo({ backlogText: backlog({ done: ['- [x] B1.2 Sub'] }), files: ['B1.md'] })],
    ['no BACKLOG.md', makeRepo({ backlogText: null, files: ['B1.md'] })],
    ['archive without [x] B1', makeRepo({ archive: '# Archive\n\n- [x] B10 Otra\n- [ ] B1 Nombrada\n', files: ['B1.md'] })],
  ]) {
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 2, `${label}: ${r.out}`);
    assert.deepEqual(handoffsOf(repo), ['B1.md'], `${label}: nothing deleted`);
  }

  // Not a task: a subtask ID and a path. Nothing is deleted.
  for (const id of ['B1.2', '../x']) {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Cerrada'] }), files: ['B1.md'] });
    const r = run(repo, 'close', id);
    assert.equal(r.code, 2, `${id}: ${r.out}`);
    assert.deepEqual(handoffsOf(repo), ['B1.md'], `${id}: nothing deleted`);
  }

  // Nothing to delete: exit 0 and the line, with or without a docs/handoffs folder.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Cerrada'] }), files: ['B2.md'] });
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    assert.ok(r.stdout.includes('nothing to delete'), r.stdout);
  }
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Cerrada'] }) });
    const r = run(repo, 'close', 'B1');
    assert.equal(r.code, 0, r.out);
    assert.ok(r.stdout.includes('nothing to delete'), r.stdout);
  }

  // Captures (B169.12): folders evidence/B7 and evidence/B7.1b are deleted with the closed task, one line each;
  // evidence/B70 and evidence/B8 are other tasks and stay.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B7 Cerrada'] }), files: ['B7.md'] });
    write(repo, 'docs/handoffs/evidence/B7/shot.png', 'png\n');
    write(repo, 'docs/handoffs/evidence/B7.1b/shot.png', 'png\n');
    write(repo, 'docs/handoffs/evidence/B70/shot.png', 'png\n');
    write(repo, 'docs/handoffs/evidence/B8/shot.png', 'png\n');
    const r = run(repo, 'close', 'B7');
    assert.equal(r.code, 0, r.out);
    const lines = r.stdout.split('\n');
    assert.ok(lines.includes('delete docs/handoffs/evidence/B7'), r.stdout);
    assert.ok(lines.includes('delete docs/handoffs/evidence/B7.1b'), r.stdout);
    assert.ok(!existsSync(join(repo, 'docs/handoffs/evidence/B7')), 'evidence/B7 must be deleted');
    assert.ok(!existsSync(join(repo, 'docs/handoffs/evidence/B7.1b')), 'evidence/B7.1b must be deleted');
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/B70/shot.png')), 'evidence/B70 stays');
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/B8/shot.png')), 'evidence/B8 stays');
  }

  // Captures: a symbolic link named like the task stays, outside files stay, and a folder with a link inside stays.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B7 Cerrada'] }) });
    const outside = mkdtempSync(join(sandbox, 'outside-'));
    writeFileSync(join(outside, 'file.txt'), 'outside\n');
    write(repo, 'docs/handoffs/evidence/B70/shot.png', 'png\n');
    write(repo, 'docs/handoffs/evidence/B8/shot.png', 'png\n');
    write(repo, 'docs/handoffs/evidence/B7.3/shot.png', 'png\n');
    symlinkSync(join(repo, 'docs/handoffs/evidence/B8'), join(repo, 'docs/handoffs/evidence/B7.3/link'));
    symlinkSync(outside, join(repo, 'docs/handoffs/evidence/B7.2'));
    const r = run(repo, 'close', 'B7');
    assert.equal(r.code, 0, r.out);
    assert.ok(lstatSync(join(repo, 'docs/handoffs/evidence/B7.2')).isSymbolicLink(), 'the linked B7.2 stays');
    assert.ok(existsSync(join(outside, 'file.txt')), 'outside files stay');
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/B7.3/shot.png')), 'a folder with a link inside stays');
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/B70/shot.png')), 'evidence/B70 stays');
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/B8/shot.png')), 'evidence/B8 stays');
    assert.ok(r.stdout.includes('keep docs/handoffs/evidence/B7.2'), r.stdout);
    assert.ok(r.stdout.includes('keep docs/handoffs/evidence/B7.3'), r.stdout);
    assert.ok(!r.stdout.includes('delete docs/handoffs/evidence/'), r.stdout);
  }

  // Captures behind a linked docs/handoffs folder are kept; nothing is deleted through the link.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B7 Cerrada'] }) });
    write(repo, 'outside-handoffs/evidence/B7/shot.png', 'png\n');
    mkdirSync(join(repo, 'docs'), { recursive: true });
    symlinkSync(join(repo, 'outside-handoffs'), join(repo, 'docs/handoffs'));
    const r = run(repo, 'close', 'B7');
    assert.equal(r.code, 0, r.out);
    assert.ok(existsSync(join(repo, 'outside-handoffs/evidence/B7/shot.png')), 'the capture behind the link stays');
    assert.match(r.stdout, /^keep docs\/handoffs\/evidence: a symbolic link/m);
  }

  // Captures of an open task: nothing is deleted (close refuses first).
  {
    const repo = makeRepo({ backlogText: backlog({ must: ['- [ ] B7 Abierta'] }) });
    write(repo, 'docs/handoffs/evidence/B7/shot.png', 'png\n');
    const r = run(repo, 'close', 'B7');
    assert.equal(r.code, 2, r.out);
    assert.ok(existsSync(join(repo, 'docs/handoffs/evidence/B7/shot.png')), 'the open task keeps its captures');
  }

  // Usage: close needs its ID.
  {
    const repo = makeRepo({ backlogText: backlog({ done: ['- [x] B1 Cerrada'] }), files: ['B1.md'] });
    assert.equal(run(repo, 'close').code, 2);
    assert.deepEqual(handoffsOf(repo), ['B1.md']);
  }

  // The usage message lists close with the other modes.
  {
    const repo = makeRepo({ files: [] });
    const r = run(repo, 'bogus', 'B1');
    assert.equal(r.code, 2);
    assert.match(r.out, /prepare\|collect\|accept\|close <ID>/);
  }

  console.log('handoff-close: ok');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
