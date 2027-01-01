import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B131.2, B169.9: a handoff changes 8 product files and 300 added+deleted product lines at most; more is a large delivery, printed
// by `after` and never refused. Temporary git repositories only; no model and nothing outside them.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');
const wrapperPath = join(kit, 'bin/flucastr-handoff');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-change-size-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const run = (command, args, cwd) => {
  const r = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const scope = (repo, ...args) => run('bash', [scriptPath, ...args], repo);
const wrapper = (repo, ...args) => run('bash', [wrapperPath, ...args], repo);
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const text = (n, tag) => Array.from({ length: n }, (_, i) => `${tag} ${i}`).join('\n') + '\n';
const newRepo = (name) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  write(repo, 'src/base.txt', 'base\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'fixture');
  return repo;
};
const handoffText = (areas) => ['# T1.2 fixture', '', '## Goal', 'Work.', '', '## Areas', ...areas.map((a) => `- \`${a}\``), '', '## Check', '- `true`', ''].join('\n');
// Prepares T1.2 with Areas `src`: the record, and the handoff's ## Check is frozen.
const prepare = (repo) => {
  write(repo, 'docs/handoffs/T1.2.md', handoffText(['src']));
  const r = wrapper(repo, 'prepare', 'T1.2');
  assert.equal(r.code, 0, r.out);
};
const finish = (repo) => {
  write(repo, 'docs/handoffs/T1.2.report.md', '# T1.2 Report\n\n**Status:** completed\n\n## Evidence\n- Scenario: fixture\n  - Result: pass\n');
  return wrapper(repo, 'accept', 'T1.2');
};
const recordPath = (repo) => join(repo, '.git/flucastr-scope/T1.2');
const markPath = (repo) => join(repo, '.git/flucastr-validated/T1.2');
const sizeDirPath = (repo) => join(repo, '.git/flucastr-size');
const nineFiles = (repo) => {
  for (let n = 1; n <= 9; n += 1) write(repo, `src/f${n}.txt`, 'x\n');
};
// Exactly 8 product files and 300 product lines; the test, .md, docs/, lock files and a symlink are not counted as lines.
const eightFiles = (repo) => {
  write(repo, 'src/p1.txt', text(294, 'p1'));
  for (let n = 2; n <= 7; n += 1) write(repo, `src/p${n}.txt`, text(1, `p${n}`));
  symlinkSync('p1.txt', join(repo, 'src/p8.link'));
  write(repo, 'src/large.test.mjs', text(2000, 'test'));
  write(repo, 'src/tests/t.txt', text(500, 'tests'));
  write(repo, 'src/notes.md', text(500, 'notes'));
  write(repo, 'src/docs/guide.txt', text(500, 'guide'));
  write(repo, 'src/yarn.lock', text(500, 'lock'));
  write(repo, 'src/package-lock.json', text(500, 'lock'));
};
const largeLine = (out) => out.split('\n').filter((line) => line.startsWith('flucastr-scope: large delivery, not refused:'));

try {
  // Given 9 changed product files, When accept runs, Then exit 0, one large delivery line with both counts, and the record is cleared.
  const nine = newRepo('nine');
  prepare(nine);
  nineFiles(nine);
  const accepted = finish(nine);
  assert.equal(accepted.code, 0, accepted.out);
  const nineLines = largeLine(accepted.out);
  assert.equal(nineLines.length, 1, accepted.out);
  for (const phrase of ['9 product file(s)', '9 product line(s)']) {
    assert.ok(nineLines[0].includes(phrase), `missing "${phrase}": ${accepted.out}`);
  }
  assert.equal(existsSync(recordPath(nine)), false, 'an accepted handoff clears its record');
  assert.equal(existsSync(markPath(nine)), true, 'an accepted handoff is marked validated');

  // Given 1 changed product file of 301 lines, When accept runs, Then exit 0 and the large delivery line has both counts.
  const long = newRepo('long');
  prepare(long);
  write(long, 'src/big.txt', text(301, 'big'));
  const tooLong = finish(long);
  assert.equal(tooLong.code, 0, tooLong.out);
  assert.ok(largeLine(tooLong.out).some((line) => line.includes('1 product file(s) and 301 product line(s)')), tooLong.out);

  // Given exactly 8 product files and 300 lines plus large test, .md, docs/ and lock files, When accept runs, Then exit 0 with no large delivery line.
  const exact = newRepo('exact');
  prepare(exact);
  eightFiles(exact);
  const passed = finish(exact);
  assert.equal(passed.code, 0, passed.out);
  assert.equal(largeLine(passed.out).length, 0, passed.out);
  assert.equal(existsSync(recordPath(exact)), false, 'an accepted handoff clears its record');

  // Given the same files and one more line in a product file, When accept runs, Then exit 0 with 8 files and 301 lines: the
  // excluded files are not counted (the test alone has 2000 lines).
  const plusOne = newRepo('plus-one');
  prepare(plusOne);
  eightFiles(plusOne);
  appendFileSync(join(plusOne, 'src/p2.txt'), 'extra\n');
  const over = finish(plusOne);
  assert.equal(over.code, 0, over.out);
  assert.ok(over.out.includes('8 product file(s) and 301 product line(s)'), over.out);

  // Given a file uncommitted before prepare (T1.1 recorded first, so the clean-tree check does not apply), When 300 lines are
  // added after prepare, Then only those 300 count: no large delivery line, and accept exits 0.
  const pre = newRepo('pre');
  write(pre, 'docs/handoffs/T1.1.md', handoffText(['src']).replace('T1.2', 'T1.1'));
  assert.equal(wrapper(pre, 'prepare', 'T1.1').code, 0);
  write(pre, 'src/pre.txt', text(500, 'pre'));
  prepare(pre);
  appendFileSync(join(pre, 'src/pre.txt'), text(300, 'new'));
  const preAccepted = finish(pre);
  assert.equal(preAccepted.code, 0, preAccepted.out);
  assert.equal(largeLine(preAccepted.out).length, 0, preAccepted.out);

  // Given a recorded blob missing from git, When accept runs, Then exit 0, the size is not measured, and the change is accepted.
  const missing = newRepo('missing');
  write(missing, 'docs/handoffs/T1.1.md', handoffText(['src']).replace('T1.2', 'T1.1'));
  assert.equal(wrapper(missing, 'prepare', 'T1.1').code, 0);
  write(missing, 'src/keep.txt', text(5, 'keep'));
  prepare(missing);
  const blob = spawnSync('git', ['hash-object', '--', 'src/keep.txt'], { cwd: missing, env, encoding: 'utf8' }).stdout.trim();
  const loose = join(missing, '.git/objects', blob.slice(0, 2), blob.slice(2));
  assert.ok(existsSync(loose), 'before stores the recorded contents in git');
  rmSync(loose);
  appendFileSync(join(missing, 'src/keep.txt'), 'more\n');
  const unmeasured = finish(missing);
  assert.equal(unmeasured.code, 0, unmeasured.out);
  assert.ok(unmeasured.out.includes('flucastr-scope: size not measured for T1.2'), unmeasured.out);
  assert.equal(largeLine(unmeasured.out).length, 0, unmeasured.out);

  // Given 9 product files, When allow runs through flucastr-handoff or flucastr-scope, Then exit 2, a usage line without allow,
  // and nothing changes.
  const noAllow = newRepo('no-allow');
  prepare(noAllow);
  nineFiles(noAllow);
  const recordBefore = readFileSync(recordPath(noAllow), 'utf8');
  for (const r of [wrapper(noAllow, 'allow', 'T1.2'), scope(noAllow, 'allow', 'T1.2')]) {
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('usage:'), r.out);
    assert.ok(!r.out.includes('allow'), `the usage must not list allow: ${r.out}`);
  }
  assert.equal(existsSync(sizeDirPath(noAllow)), false, 'allow writes no size record');
  assert.equal(readFileSync(recordPath(noAllow), 'utf8'), recordBefore, 'a refused allow keeps the record');

  // B131.2b: secret-named files (.env, *.key, *.pem) never reach git objects. Invented contents, in a temporary repository only.
  const blobOf = (repo, path) => spawnSync('git', ['hash-object', '--no-filters', '--', path], { cwd: repo, env, encoding: 'utf8' }).stdout.trim();
  const inGit = (repo, blob) => spawnSync('git', ['cat-file', '-e', blob], { cwd: repo, env, encoding: 'utf8' }).status === 0;
  const secretFiles = (repo, tag) => {
    write(repo, '.env', `INVENTED_${tag}_ENV=1\n`);
    write(repo, 'id.key', `invented ${tag} key\n`);
    write(repo, 'cert.pem', `invented ${tag} certificate\n`);
    write(repo, 'src/plain.txt', `plain ${tag}\n`);
  };
  // T1.1 is prepared on the clean repository first, so the uncommitted files below do not trip the task check (the same task).
  const prepareSecrets = (repo) => {
    write(repo, 'docs/handoffs/T1.1.md', handoffText(['src']).replace('T1.2', 'T1.1'));
    assert.equal(wrapper(repo, 'prepare', 'T1.1').code, 0);
    secretFiles(repo, 'first');
    write(repo, 'docs/handoffs/T1.2.md', handoffText(['src', '.env']));
    const r = wrapper(repo, 'prepare', 'T1.2');
    assert.equal(r.code, 0, r.out);
  };

  // Given untracked .env, id.key, cert.pem and src/plain.txt, When prepare runs with src and .env in Areas, Then the three secret-named
  // blobs are not in git and the control src/plain.txt is.
  const secrets = newRepo('secrets');
  prepareSecrets(secrets);
  for (const f of ['.env', 'id.key', 'cert.pem']) {
    assert.equal(inGit(secrets, blobOf(secrets, f)), false, `${f} is in git objects`);
  }
  assert.equal(inGit(secrets, blobOf(secrets, 'src/plain.txt')), true, 'the control src/plain.txt is not in git objects');

  // Given that record, When .env gets new invented text and accept runs, Then exit 0 and the new .env blob is not in git either.
  write(secrets, '.env', 'INVENTED_second_ENV=2\n');
  const secretAccepted = finish(secrets);
  assert.equal(secretAccepted.code, 0, secretAccepted.out);
  assert.equal(inGit(secrets, blobOf(secrets, '.env')), false, 'the new .env blob is in git objects');

  // Given that record in a fresh repository plus 8 new one-line files in src, When .env also changes and accept runs, Then exit 0
  // with a large delivery line reporting 9 product files and 8 product lines.
  const manyLines = newRepo('secret-lines');
  prepareSecrets(manyLines);
  for (let n = 1; n <= 8; n += 1) write(manyLines, `src/line${n}.txt`, `one line ${n}\n`);
  write(manyLines, '.env', 'INVENTED_fourth_ENV=4\n');
  const manyAccepted = finish(manyLines);
  assert.equal(manyAccepted.code, 0, manyAccepted.out);
  assert.ok(manyAccepted.out.includes('9 product file(s) and 8 product line(s)'), manyAccepted.out);

  console.log('change size passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
