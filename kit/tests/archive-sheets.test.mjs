import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pendingSheets } from '../bin/sheets.mjs';

// flucastr-archive with invented projects. Every folder is temporary; the repository is never touched.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-archive');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-archive-'));

const FIXTURE = {
  'BACKLOG.md': '# Backlog\n\n- [ ] B2 Open; docs/tasks/B2.md\n- [ ] B3 Open; docs/tasks/B3.md\n',
  'docs/backlog-archive.md': [
    '# Backlog archive',
    '',
    '- [x] B1 Done one; docs/tasks/B1.md',
    '- [x] B10 Done ten; docs/tasks/B10.md',
    '- [ ] B6 Named only; docs/tasks/B6.md',
    '- [x] B3 Done three; docs/tasks/B3.md',
    '',
  ].join('\n'),
  'docs/project.md': '# Project\n',
  'README.md': [
    '# Flucastr',
    '',
    '- [plan](docs/tasks/B1.md#steps)',
    '- [ten](docs/tasks/B10.md)',
    '- [open](docs/tasks/B2.md)',
    '- [twelve](docs/tasks/B12.md)',
    '- [notes](docs/tasks/B1/notes.md)',
    '- [url](https://example.com/docs/tasks/B1.md)',
    '- [abs](/docs/tasks/B1.md)',
    '- [guide](docs/guide.md)',
    '',
    'Plain: docs/tasks/B1.md, docs/tasks/B1/ and docs/tasks/B10.md; docs/tasks/B12.md stays.',
    '',
  ].join('\n'),
  'docs/guide.md': [
    '# Guide',
    '',
    '- [sheet](tasks/B1.md#x)',
    '- [b12](tasks/B12.md)',
    '- [h](handoffs/B1.md)',
    '- [old](archive/old.md)',
    '',
    'Plain: docs/tasks/B10.md',
    '',
  ].join('\n'),
  'docs/archive/old.md': '# Old\n\n[t](../tasks/B1.md) and docs/tasks/B1.md\n',
  'docs/handoffs/B1.md': '# B1 handoff\n\ndocs/tasks/B1.md\n',
  'docs/tasks/B1.md': '# B1\n\nSee [notes](B1/notes.md), [b12](B12.md), [self](#top), [ten](B10.md), [project](../project.md#x).\n',
  'docs/tasks/B1/notes.md': '# Notes\n\n[up](../B1.md) and [b12](../B12.md)\n',
  'docs/tasks/B1/img.txt': 'pixels\n',
  'docs/tasks/B10.md': '# B10\n\nSee [b1](B1.md), [b12](B12.md), and docs/tasks/B1.md.\n',
  'docs/tasks/B12.md': '# B12\n\nSee [b1](B1.md) and [ten](B10.md).\n',
  'docs/tasks/B2.md': '# B2\n',
  'docs/tasks/B3.md': '# B3\n',
  'docs/tasks/B6.md': '# B6\n',
  'docs/tasks/B8.md': '# B8\n',
};

const write = (root, rel, content) => {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

let counter = 0;
const freshFixture = (extra = {}) => {
  const root = join(temp, `case-${counter++}`);
  for (const [rel, content] of Object.entries({ ...FIXTURE, ...extra })) write(root, rel, content);
  return root;
};

const run = (args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

// Every file under root as relative path -> content, for before/after comparison.
const snapshot = (root) => {
  const out = {};
  const walk = (rel) => {
    for (const name of readdirSync(join(root, rel))) {
      const path = join(rel, name);
      if (statSync(join(root, path)).isDirectory()) walk(path);
      else out[path] = readFileSync(join(root, path), 'utf8');
    }
  };
  walk('.');
  return out;
};

const read = (root, rel) => readFileSync(join(root, rel), 'utf8');

// Pending names: the archived sheets, nothing else.
{
  const root = freshFixture();
  assert.deepEqual(pendingSheets(root), ['B1.md', 'B10.md', 'B6.md']);
}

// Dry run: lists the moves, writes nothing.
{
  const root = freshFixture();
  const before = snapshot(root);
  const result = run(['--dry-run', root]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /move docs\/tasks\/B1\.md -> docs\/archive\/tasks\/B1\.md/);
  assert.match(result.stdout, /move docs\/tasks\/B1 -> docs\/archive\/tasks\/B1/);
  assert.match(result.stdout, /rewrite README\.md/);
  assert.match(result.stdout, /dry run: nothing written/);
  assert.deepEqual(snapshot(root), before);
}

// Real run: moves, folders, and every reference rewritten as the scenarios require.
{
  const root = freshFixture();
  const result = run([root]);
  assert.equal(result.status, 0, result.stderr);

  for (const rel of ['docs/archive/tasks/B1.md', 'docs/archive/tasks/B1/notes.md', 'docs/archive/tasks/B1/img.txt',
    'docs/archive/tasks/B10.md', 'docs/archive/tasks/B6.md',
    'docs/tasks/B2.md', 'docs/tasks/B3.md', 'docs/tasks/B8.md', 'docs/tasks/B12.md']) {
    assert.ok(existsSync(join(root, rel)), `${rel} should exist`);
  }
  for (const rel of ['docs/tasks/B1.md', 'docs/tasks/B1', 'docs/tasks/B10.md', 'docs/tasks/B6.md']) {
    assert.ok(!existsSync(join(root, rel)), `${rel} should have moved`);
  }

  // Repository-level links: anchors kept, plain text rewritten, URLs and absolute paths untouched.
  assert.equal(read(root, 'README.md'), [
    '# Flucastr',
    '',
    '- [plan](docs/archive/tasks/B1.md#steps)',
    '- [ten](docs/archive/tasks/B10.md)',
    '- [open](docs/tasks/B2.md)',
    '- [twelve](docs/tasks/B12.md)',
    '- [notes](docs/archive/tasks/B1/notes.md)',
    '- [url](https://example.com/docs/tasks/B1.md)',
    '- [abs](/docs/tasks/B1.md)',
    '- [guide](docs/guide.md)',
    '',
    'Plain: docs/archive/tasks/B1.md, docs/archive/tasks/B1/ and docs/archive/tasks/B10.md; docs/tasks/B12.md stays.',
    '',
  ].join('\n'));

  // Links from another docs file, computed from its own folder.
  assert.equal(read(root, 'docs/guide.md'), [
    '# Guide',
    '',
    '- [sheet](archive/tasks/B1.md#x)',
    '- [b12](tasks/B12.md)',
    '- [h](handoffs/B1.md)',
    '- [old](archive/old.md)',
    '',
    'Plain: docs/archive/tasks/B10.md',
    '',
  ].join('\n'));

  // Relative links inside moved sheets still resolve from the new place.
  assert.equal(read(root, 'docs/archive/tasks/B1.md'), '# B1\n\nSee [notes](B1/notes.md), [b12](../../tasks/B12.md), [self](#top), [ten](B10.md), [project](../../project.md#x).\n');
  assert.equal(read(root, 'docs/archive/tasks/B1/notes.md'), '# Notes\n\n[up](../B1.md) and [b12](../../../tasks/B12.md)\n');
  assert.equal(read(root, 'docs/archive/tasks/B10.md'), '# B10\n\nSee [b1](B1.md), [b12](../../tasks/B12.md), and docs/archive/tasks/B1.md.\n');

  // Unmoved sheets linking to moved ones.
  assert.equal(read(root, 'docs/tasks/B12.md'), '# B12\n\nSee [b1](../archive/tasks/B1.md) and [ten](../archive/tasks/B10.md).\n');

  // Backlog archive is a docs file: its references move too. BACKLOG.md names nothing moved.
  assert.equal(read(root, 'docs/backlog-archive.md'), [
    '# Backlog archive',
    '',
    '- [x] B1 Done one; docs/archive/tasks/B1.md',
    '- [x] B10 Done ten; docs/archive/tasks/B10.md',
    '- [ ] B6 Named only; docs/archive/tasks/B6.md',
    '- [x] B3 Done three; docs/tasks/B3.md',
    '',
  ].join('\n'));
  assert.equal(read(root, 'BACKLOG.md'), FIXTURE['BACKLOG.md']);

  // Protected places: old archive files and handoffs stay byte for byte.
  assert.equal(read(root, 'docs/archive/old.md'), FIXTURE['docs/archive/old.md']);
  assert.equal(read(root, 'docs/handoffs/B1.md'), FIXTURE['docs/handoffs/B1.md']);

  // A second run does nothing.
  const after = snapshot(root);
  const second = run([root]);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stdout.trim(), 'nothing to archive');
  assert.deepEqual(snapshot(root), after);
}

// A task whose folder holds code stays whole (scripts read the sheet by relative path).
{
  const root = freshFixture({ 'docs/tasks/B1/run.mjs': "const sheet = '../B1.md';\n" });
  assert.deepEqual(pendingSheets(root), ['B10.md', 'B6.md']);
  const result = run([root]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /keep docs\/tasks\/B1\.md and docs\/tasks\/B1\/: the folder holds more than documents/);
  assert.ok(existsSync(join(root, 'docs/tasks/B1.md')), 'the sheet stays with its code');
  assert.ok(existsSync(join(root, 'docs/tasks/B1/run.mjs')), 'the folder stays');
  assert.ok(existsSync(join(root, 'docs/archive/tasks/B10.md')), 'other sheets still move');
  assert.match(read(root, 'README.md'), /\[plan\]\(docs\/tasks\/B1\.md#steps\)/);
}

// An existing destination is skipped with a message; nothing is overwritten or deleted.
{
  const root = freshFixture({ 'docs/archive/tasks/B10.md': 'old copy\n' });
  const result = run([root]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /skip docs\/tasks\/B10\.md: destination exists/);
  // B10 stays where it is; only its reference to the moved B1 is rewritten.
  assert.equal(read(root, 'docs/tasks/B10.md'), '# B10\n\nSee [b1](../archive/tasks/B1.md), [b12](B12.md), and docs/archive/tasks/B1.md.\n');
  assert.equal(read(root, 'docs/archive/tasks/B10.md'), 'old copy\n');
  assert.ok(existsSync(join(root, 'docs/archive/tasks/B1.md')), 'other sheets still move');
}

// A folder with only the given files, for cases that need their own BACKLOG.md.
const bare = (files) => {
  const root = join(temp, `case-${counter++}`);
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
  return root;
};

// Closed by BACKLOG.md alone: a line under Done or Won't, with or without [ ], and no archive file.
{
  const backlogText = '# Backlog\n\n## Must\n\n## Done\n\n- [x] C1 hecha; docs/tasks/C1.md\n\n## Won\'t\n\n- [ ] C2 descartada; docs/tasks/C2.md\n';
  const root = bare({ 'BACKLOG.md': backlogText, 'docs/tasks/C1.md': '# C1\n', 'docs/tasks/C2.md': '# C2\n' });
  assert.deepEqual(pendingSheets(root), ['C1.md', 'C2.md']);
  const result = run([root]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(root, 'docs/archive/tasks/C1.md')), 'C1 is archived');
  assert.ok(existsSync(join(root, 'docs/archive/tasks/C2.md')), 'C2 is archived');
  assert.ok(!existsSync(join(root, 'docs/tasks/C1.md')) && !existsSync(join(root, 'docs/tasks/C2.md')));
  assert.equal(read(root, 'BACKLOG.md'), backlogText.replace(/docs\/tasks\//g, 'docs/archive/tasks/'));
}

// Kept: an open line outside Done and Won't keeps its sheet, even [x]; so do a subtask line, a sheet named by
// an open line, and a line before any heading.
for (const [label, backlogText, archive] of [
  ['open [x] line under Must', '# Backlog\n\n## Must\n\n- [x] C3 abierta; docs/tasks/C3.md\n', '# Archive\n\n- [x] C3 abierta; docs/tasks/C3.md\n'],
  ['subtask line outside Done', '# Backlog\n\n## Done\n\n- [x] C4 cerrada; docs/tasks/C4.md\n\n## Should\n\n- [ ] C4.1 subtarea abierta\n', undefined],
  ['open line names a closed sheet', '# Backlog\n\n## Done\n\n- [x] C5 cerrada\n\n## Could\n\n- [ ] C6 abierta; docs/tasks/C5.md\n', undefined],
  ['line before any heading', '# Backlog\n\n- [ ] C7 antes de secciones\n\n## Done\n\n- [x] C7 cerrada; docs/tasks/C7.md\n', undefined],
]) {
  const sheet = backlogText.match(/docs\/tasks\/(C\d)\.md/)[1];
  const files = { 'BACKLOG.md': backlogText, [`docs/tasks/${sheet}.md`]: `# ${sheet}\n` };
  if (archive !== undefined) files['docs/backlog-archive.md'] = archive;
  const root = bare(files);
  assert.deepEqual(pendingSheets(root), [], `${label}: nothing pending`);
  const result = run([root]);
  assert.equal(result.status, 0, `${label}: ${result.stderr}`);
  assert.equal(result.stdout.trim(), 'nothing to archive', label);
  assert.ok(existsSync(join(root, `docs/tasks/${sheet}.md`)), `${label}: the sheet stays`);
  assert.equal(read(root, 'BACKLOG.md'), backlogText, `${label}: BACKLOG.md unchanged`);
}

// Bad usage and a missing folder exit 2.
{
  const root = freshFixture();
  const unknown = run(['--bogus', root]);
  assert.equal(unknown.status, 2);
  const two = run([root, root]);
  assert.equal(two.status, 2);
  const missing = run([join(temp, 'does-not-exist')]);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /missing folder/);
  assert.ok(existsSync(join(root, 'docs/tasks/B1.md')), 'bad usage moves nothing');
}

// The executable is runnable (mode 755 with a node shebang).
{
  const mode = statSync(script).mode & 0o777;
  assert.equal(mode, 0o755);
  assert.match(readFileSync(script, 'utf8'), /^#!\/usr\/bin\/env node\n/);
  assert.equal(relative(kit, script), 'bin/flucastr-archive');
}

rmSync(temp, { recursive: true, force: true });
console.log('archive-sheets: ok');
