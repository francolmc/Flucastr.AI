import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B131.2: a handoff changes at most 8 product files and 300 added+deleted product lines; `accept` refuses more, and only the
// person allows it, in a terminal, after a record. Temporary git repositories only; no model and nothing outside them.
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
// A command run in a pseudo-terminal, as the person runs it.
const terminal = (repo, ...args) => run('script', ['-qec', `bash '${wrapperPath}' ${args.join(' ')}`, '/dev/null'], repo);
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
const allowPath = (repo) => join(repo, '.git/flucastr-size/T1.2');
const bin = join(kit, 'bin');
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

try {
  // Given 9 changed product files, When accept runs, Then exit 1, both counts and the allow command, and the record is kept.
  const nine = newRepo('nine');
  prepare(nine);
  nineFiles(nine);
  const refused = finish(nine);
  assert.equal(refused.code, 1, refused.out);
  for (const phrase of ['9 product file(s)', '9 product line(s)', `${bin}/flucastr-handoff allow T1.2`]) {
    assert.ok(refused.out.includes(phrase), `missing "${phrase}": ${refused.out}`);
  }
  assert.ok(existsSync(recordPath(nine)), 'a refused accept keeps the record');
  assert.equal(existsSync(markPath(nine)), false, 'a refused accept marks nothing');

  // Given 1 changed product file of 301 lines, When accept runs, Then exit 1 with both counts.
  const long = newRepo('long');
  prepare(long);
  write(long, 'src/big.txt', text(301, 'big'));
  const tooLong = finish(long);
  assert.equal(tooLong.code, 1, tooLong.out);
  assert.ok(tooLong.out.includes('1 product file(s) and 301 product line(s)'), tooLong.out);

  // Given exactly 8 product files and 300 lines plus large test, .md, docs/ and lock files, When accept runs, Then exit 0.
  const exact = newRepo('exact');
  prepare(exact);
  eightFiles(exact);
  const passed = finish(exact);
  assert.equal(passed.code, 0, passed.out);
  assert.equal(existsSync(recordPath(exact)), false, 'an accepted handoff clears its record');

  // Given the same files and one more line in a product file, When accept runs, Then exit 1 with 8 files and 301 lines: the
  // excluded files are not counted (the test alone has 2000 lines).
  const plusOne = newRepo('plus-one');
  prepare(plusOne);
  eightFiles(plusOne);
  appendFileSync(join(plusOne, 'src/p2.txt'), 'extra\n');
  const over = finish(plusOne);
  assert.equal(over.code, 1, over.out);
  assert.ok(over.out.includes('8 product file(s) and 301 product line(s)'), over.out);

  // Given a file uncommitted before prepare (T1.1 recorded first, so the clean-tree check does not apply), When 300 lines are
  // added after prepare, Then only those 300 count and accept exits 0.
  const pre = newRepo('pre');
  write(pre, 'docs/handoffs/T1.1.md', handoffText(['src']).replace('T1.2', 'T1.1'));
  assert.equal(wrapper(pre, 'prepare', 'T1.1').code, 0);
  write(pre, 'src/pre.txt', text(500, 'pre'));
  prepare(pre);
  appendFileSync(join(pre, 'src/pre.txt'), text(300, 'new'));
  const preAccepted = finish(pre);
  assert.equal(preAccepted.code, 0, preAccepted.out);

  // Given a recorded blob missing from git, When accept runs, Then exit 2 and nothing is accepted.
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
  const gone = finish(missing);
  assert.equal(gone.code, 2, gone.out);
  assert.ok(gone.out.includes('not in git'), gone.out);

  // Given 9 product files and no terminal, When allow runs through flucastr-handoff or flucastr-scope, Then exit 2 and nothing changes.
  const noTerminal = newRepo('no-terminal');
  prepare(noTerminal);
  nineFiles(noTerminal);
  const recordBefore = readFileSync(recordPath(noTerminal), 'utf8');
  for (const r of [wrapper(noTerminal, 'allow', 'T1.2'), scope(noTerminal, 'allow', 'T1.2')]) {
    assert.equal(r.code, 2, r.out);
    assert.ok(r.out.includes('terminal'), r.out);
  }
  assert.equal(existsSync(allowPath(noTerminal)), false, 'a refused allow writes nothing');
  assert.equal(readFileSync(recordPath(noTerminal), 'utf8'), recordBefore, 'a refused allow keeps the record');

  // Given 9 product files, When allow runs in a terminal, Then accept exits 0 and says the person allowed it.
  const allowed = newRepo('allowed');
  prepare(allowed);
  nineFiles(allowed);
  const allow = terminal(allowed, 'allow', 'T1.2');
  assert.equal(allow.code, 0, allow.out);
  assert.ok(existsSync(allowPath(allowed)), 'allow writes the size allowance');
  const accepted = finish(allowed);
  assert.equal(accepted.code, 0, accepted.out);
  assert.ok(accepted.out.includes('allowed by the person: 9 product file(s) and 9 product line(s)'), accepted.out);
  assert.equal(existsSync(recordPath(allowed)), false, 'an accepted handoff clears its record');
  assert.equal(existsSync(allowPath(allowed)), false, 'clear removes the size allowance');

  // Given an allowance, When clear runs and then before of the same ID, Then the allowance is removed each time.
  const cleared = newRepo('cleared');
  prepare(cleared);
  nineFiles(cleared);
  assert.equal(terminal(cleared, 'allow', 'T1.2').code, 0);
  assert.equal(scope(cleared, 'clear', 'T1.2').code, 0);
  assert.equal(existsSync(allowPath(cleared)), false, 'clear removes the allowance');
  mkdirSync(join(cleared, '.git/flucastr-size'), { recursive: true });
  writeFileSync(allowPath(cleared), 'allowed\n');
  assert.equal(scope(cleared, 'before', 'T1.2').code, 0, 'a new record is taken again');
  assert.equal(existsSync(allowPath(cleared)), false, 'before removes a stale allowance');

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

  // Given that record in a fresh repository plus 8 new one-line files in src, When .env also changes and accept runs, Then exit 1
  // reporting 9 product files and 8 product lines.
  const manyLines = newRepo('secret-lines');
  prepareSecrets(manyLines);
  for (let n = 1; n <= 8; n += 1) write(manyLines, `src/line${n}.txt`, `one line ${n}\n`);
  write(manyLines, '.env', 'INVENTED_fourth_ENV=4\n');
  const manyRefused = finish(manyLines);
  assert.equal(manyRefused.code, 1, manyRefused.out);
  assert.ok(manyRefused.out.includes('9 product file(s) and 8 product line(s)'), manyRefused.out);

  // Given the directives, Then delegating.md states the limits, within 4000 bytes.
  const delegating = readFileSync(join(kit, 'directives/delegating.md'), 'utf8');
  assert.ok(delegating.includes('A handoff changes at most 8 product files and 300 added+deleted product lines'), 'delegating.md lacks the size bullet');
  assert.ok(Buffer.byteLength(delegating) <= 4000, 'delegating.md exceeds 4000 bytes');

  console.log('change size passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
