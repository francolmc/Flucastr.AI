import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-quality');
const scopeScript = join(kit, 'bin/flucastr-scope');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-quality-test-'));
const home = join(sandbox, 'home');
const tmp = join(sandbox, 'tmp');
mkdirSync(home);
mkdirSync(tmp);
// TMPDIR points into the sandbox so the copies the mutate subcommand makes can be counted.
const env = { ...process.env, HOME: home, TMPDIR: tmp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
  return r.stdout;
};
const write = (repo, path, content) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
};
const commit = (repo) => {
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
};
const scope = (repo, mode, id = 'T1') => {
  const r = spawnSync('bash', [scopeScript, mode, id], { cwd: repo, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `flucastr-scope ${mode} failed: ${r.stdout}${r.stderr}`);
};
const qualityWith = (extra, cwd, ...args) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, env: { ...env, ...extra }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};
const quality = (cwd, ...args) => qualityWith({}, cwd, ...args);
// Starts the tool without waiting, so that a test can send it a signal while it runs.
const startQuality = (cwd, extra, ...args) => {
  const child = spawn(process.execPath, [script, ...args], { cwd, env: { ...env, ...extra } });
  let out = '';
  let err = '';
  child.stdout.on('data', (chunk) => { out += chunk; });
  child.stderr.on('data', (chunk) => { err += chunk; });
  const done = new Promise((resolveDone) => child.on('close', (code) => resolveDone({ code, out, err })));
  return { child, done };
};
const waitForFile = async (file) => {
  for (let i = 0; i < 500 && !existsSync(file); i++) await new Promise((r) => setTimeout(r, 10));
  assert.ok(existsSync(file), `${file} never appeared`);
};
const leftovers = () => readdirSync(tmp).filter((name) => name.startsWith('flucastr-quality-'));

// Every file of the repository with its hash, without .git.
const snapshot = (dir, base = dir) => {
  const out = {};
  for (const name of readdirSync(dir)) {
    if (name === '.git') continue;
    const full = join(dir, name);
    if (lstatSync(full).isDirectory()) Object.assign(out, snapshot(full, base));
    else out[relative(base, full)] = createHash('sha256').update(readFileSync(full)).digest('hex');
  }
  return out;
};

// A repository with AGENTS.md (null leaves it out) and one committed file that is never changed.
const makeRepo = (agents = 'Tests: true\n') => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  if (agents !== null) write(repo, 'AGENTS.md', agents);
  write(repo, 'src/base.js', 'const base = 1;\n');
  commit(repo);
  return repo;
};

// Runs mutate for T1 and checks the common contract: the exit code (0 unless a case expects 2) and no copy left in the temporary directory.
const runMutate = (repo, extra = {}, code = 0) => {
  const r = qualityWith(extra, repo, 'mutate', 'T1');
  assert.equal(r.code, code, r.err);
  assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
  return r.out;
};

const NO_COMMAND = 'quality mutate: not run (no test command in AGENTS.md; add a line "Tests: <command>")\n';

// The one survivor line of a repository whose only change is `line`, with the test command `true`.
const survivorOf = (line) => {
  const repo = makeRepo();
  scope(repo, 'before');
  write(repo, 'src/fam.js', `${line}\n`);
  const out = runMutate(repo);
  const survived = out.split('\n').filter((l) => l.startsWith('  survived '));
  assert.equal(survived.length, 1, out);
  return survived[0];
};

try {
  // Usage, ID and record errors exit 2 and never pass.
  {
    const repo = makeRepo();
    let r = quality(repo);
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('not verified'), r.err);
    r = quality(repo, 'sideways', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('usage'), r.err);
    r = quality(repo, 'mutate');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('usage'), r.err);
    r = quality(repo, 'mutate', 'T1', 'extra');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('usage'), r.err);
    r = quality(repo, 'mutate', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('no record for'), r.err);
  }
  for (const id of ['../T1', 'a b']) {
    const repo = makeRepo();
    scope(repo, 'before');
    const r = quality(repo, 'mutate', id);
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('invalid handoff ID'), r.err);
  }
  {
    const repo = makeRepo();
    scope(repo, 'before');
    const r = quality(repo, 'mutate', 'T9');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('no record for'), r.err);
  }

  // No AGENTS.md, or AGENTS.md without a test line: not run, exit 2.
  {
    const repo = makeRepo(null);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), NO_COMMAND);
  }
  {
    const repo = makeRepo('# Project\n\nNo test line is written here.\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), NO_COMMAND);
  }

  // The Spanish word is accepted too.
  {
    const repo = makeRepo('Pruebas: echo ok\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // Enclosing backticks are removed: `echo ok` runs as `echo ok`, not as its output.
  {
    const repo = makeRepo('Tests: `echo ok`\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // A baseline that fails: not run, exit 2, no mutant.
  {
    const repo = makeRepo('Tests: false\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), 'quality mutate: not run (baseline fails)\n');
  }

  // One killed mutant and one survived mutant: the survivor has its path and line; the score is 50%.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { double } = require('./src/calc.js');\nif (double(2) !== 4) process.exit(1);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/calc.js', 'exports.double = (n) => n * 2;\nconst unused = 7;\n');
    const before = snapshot(repo);
    const out = runMutate(repo);
    assert.equal(out, 'quality mutate: 2 mutant(s): 1 killed, 1 survived, 0 invalid (score 50%)\n  survived src/calc.js:2: const unused = 7; -> const unused = 8;\n');
    assert.deepEqual(snapshot(repo), before, 'the repository changed');
  }

  // Each family of mutation, one line at a time: the line and its mutated form.
  const families = [
    ['const same = a === b;', 'const same = a !== b;'],
    ['const diff = a !== b;', 'const diff = a === b;'],
    ['if (a == b) ok();', 'if (a != b) ok();'],
    ['if (a != b) ok();', 'if (a == b) ok();'],
    ['const lt = a < b;', 'const lt = a >= b;'],
    ['const gt = a > b;', 'const gt = a <= b;'],
    ['const le = a <= b;', 'const le = a > b;'],
    ['const ge = a >= b;', 'const ge = a < b;'],
    ['const both = a && b;', 'const both = a || b;'],
    ['const either = a || b;', 'const either = a && b;'],
    ['const pick = a and b;', 'const pick = a or b;'],
    ['const pick = a or b;', 'const pick = a and b;'],
    ['const on = true;', 'const on = false;'],
    ['const off = false;', 'const off = true;'],
    ['const flag = True;', 'const flag = False;'],
    ['const flag = False;', 'const flag = True;'],
    ['const sum = a + b;', 'const sum = a - b;'],
    ['const gap = a - b;', 'const gap = a + b;'],
    ['const n = 41;', 'const n = 42;'],
  ];
  for (const [before, after] of families) {
    assert.equal(survivorOf(before), `  survived src/fam.js:1: ${before} -> ${after}`);
  }

  // Priority: one mutation per line, the first family that applies. `==` and `&&` in one line mutate only `==`.
  assert.equal(survivorOf('if (a == b && c) ok();'), '  survived src/fam.js:1: if (a == b && c) ok(); -> if (a != b && c) ok();');
  // `===` is mutated as a whole, and the `==` inside it is not mutated on its own.
  assert.equal(survivorOf('const k = a === b && c;'), '  survived src/fam.js:1: const k = a === b && c; -> const k = a !== b && c;');

  // `=>` is not `>=`: an arrow function alone has nothing to mutate.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const f = (x) => x;\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }

  // An invalid mutant: the test command prints SyntaxError when the file holds the mutation; it is counted apart.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nif (readFileSync('src/x.js', 'utf8').includes('!==')) {\n  console.error('SyntaxError: unexpected token !==');\n  process.exit(1);\n}\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/x.js', 'const same = a === b;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 0 survived, 1 invalid\n');
  }

  // Files that did not change are not mutated.
  {
    const repo = makeRepo();
    write(repo, 'src/old.js', 'const old = 9;\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/new.js', 'const fresh = 2;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/new.js:1: const fresh = 2; -> const fresh = 3;\n');
  }

  // Twelve survivors: only the first ten are listed.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/many.js', `${Array.from({ length: 12 }, (_, i) => `const v${i} = ${i + 1};`).join('\n')}\n`);
    const out = runMutate(repo);
    const lines = out.split('\n').filter(Boolean);
    assert.equal(lines[0], 'quality mutate: 12 mutant(s): 0 killed, 12 survived, 0 invalid (score 0%)', out);
    assert.equal(lines.filter((l) => l.startsWith('  survived ')).length, 10, out);
    assert.equal(lines[1], '  survived src/many.js:1: const v0 = 1; -> const v0 = 2;', out);
  }

  // Long lines are cut to 100 characters on each side.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    const longLine = `const text = '${'x'.repeat(150)}' + 1;`;
    write(repo, 'src/long.js', `${longLine}\n`);
    const out = runMutate(repo);
    const before = longLine.slice(0, 100);
    const after = longLine.replace(' + ', ' - ').slice(0, 100);
    assert.equal(out, `quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/long.js:1: ${before} -> ${after}\n`);
  }

  // Two added mutable lines: the command fails only when the file holds both mutations at once. Each mutant is
  // restored before the next, so neither run sees both: both survive.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nconst text = readFileSync('src/pair.js', 'utf8');\nif (text.includes('!==') && text.includes(' - ')) process.exit(1);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/pair.js', 'const same = a === b;\nconst gap = c + d;\n');
    assert.equal(runMutate(repo), 'quality mutate: 2 mutant(s): 0 killed, 2 survived, 0 invalid (score 0%)\n  survived src/pair.js:1: const same = a === b; -> const same = a !== b;\n  survived src/pair.js:2: const gap = c + d; -> const gap = c - d;\n');
  }

  // Two added mutable files: the command fails only when a.js holds `!==` and b.js holds ` - ` at once. a.js is
  // restored before b.js is mutated, so the second mutant does not see the first one: both survive.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nconst a = readFileSync('src/a.js', 'utf8');\nconst b = readFileSync('src/b.js', 'utf8');\nif (a.includes('!==') && b.includes(' - ')) process.exit(1);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/a.js', 'const x = a === b;\n');
    write(repo, 'src/b.js', 'const y = c + d;\n');
    assert.equal(runMutate(repo), 'quality mutate: 2 mutant(s): 0 killed, 2 survived, 0 invalid (score 0%)\n  survived src/a.js:1: const x = a === b; -> const x = a !== b;\n  survived src/b.js:1: const y = c + d; -> const y = c - d;\n');
  }

  // Only the added line is mutated; the committed mutable line of the same file is not.
  {
    const repo = makeRepo();
    write(repo, 'src/keep.js', 'const keep = 5;\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/keep.js', 'const keep = 5;\nconst added = 6;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/keep.js:2: const added = 6; -> const added = 7;\n');
  }

  // The added mutable line is the last one and has no final newline: the command sees the mutation, and the file is restored.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nif (readFileSync('src/end.js', 'utf8').includes('const last = 5;')) process.exit(1);\n");
    write(repo, 'src/end.js', 'const first = 1;\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/end.js', 'const first = 1;\nconst last = 4;');
    const before = snapshot(repo);
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 1 killed, 0 survived, 0 invalid (score 100%)\n');
    assert.deepEqual(snapshot(repo), before, 'the repository changed');
  }

  // The last line is added without a final newline and the command compares the whole content: it fails only when the
  // file is exactly `const first = 1;\nconst last = 5;`, so one byte more or less at the end cannot pass. Line 1 is
  // committed, as in the case above, so only line 2 is added.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nif (readFileSync('src/exact.js', 'utf8') === 'const first = 1;\\nconst last = 5;') process.exit(1);\n");
    write(repo, 'src/exact.js', 'const first = 1;\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/exact.js', 'const first = 1;\nconst last = 4;');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 1 killed, 0 survived, 0 invalid (score 100%)\n');
  }

  // The test command is a script with execute permission: the baseline passes and the run is the normal one.
  {
    const repo = makeRepo('Tests: ./check.sh\n');
    write(repo, 'check.sh', '#!/bin/sh\nexit 0\n');
    chmodSync(join(repo, 'check.sh'), 0o755);
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const out = runMutate(repo);
    assert.ok(!out.includes('baseline fails'), out);
    assert.equal(out, 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // A symbolic link listed by git is neither copied nor breaks the run; the temporary directory is removed.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', '// baseline passes\n');
    symlinkSync('base.js', join(repo, 'src/link.js'));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // A broken symbolic link listed by git is neither copied nor read; the run is the normal one with the mutant alone.
  {
    const repo = makeRepo();
    symlinkSync('missing.js', join(repo, 'src/broken.js'));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // Whole words only: construe, untrue and trueValue hold no mutable word, so the line is not mutated.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/words.js', 'const construe = untrue(trueValue);\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }
  // A `true` that is a word is mutated, while the `true` inside `untrue` is left alone.
  assert.equal(survivorOf('const t = untrue(true);'), '  survived src/fam.js:1: const t = untrue(true); -> const t = untrue(false);');

  // In the +/- family only the first occurrence is mutated.
  assert.equal(survivorOf('const r = a - b + c;'), '  survived src/fam.js:1: const r = a - b + c; -> const r = a + b + c;');
  assert.equal(survivorOf('const r = a + b - c;'), '  survived src/fam.js:1: const r = a + b - c; -> const r = a - b - c;');

  // The test line must start at the beginning of the line: an indented `Tests:` or `Run Tests:` gives no command.
  {
    const repo = makeRepo(' Tests: node check.js\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), NO_COMMAND);
  }
  {
    const repo = makeRepo('Run Tests: node check.js\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), NO_COMMAND);
  }

  // A CRLF AGENTS.md: the command runs without its carriage return.
  {
    const repo = makeRepo('Tests: node check.js\r\n');
    write(repo, 'check.js', '// baseline passes\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // An empty test command between backticks gives no command.
  {
    const repo = makeRepo('Tests: ` `\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), NO_COMMAND);
  }

  // Only the first `Tests:` line counts: an empty one between backticks gives no command, even when a later line has one.
  {
    const repo = makeRepo('Tests: ` `\nTests: node check.js\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, {}, 2), NO_COMMAND);
  }

  // Two killed and one survived mutant: the score is 67%.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nconst text = readFileSync('src/s.js', 'utf8');\nif (text.includes('const a = 2;') || text.includes('const b = 3;')) process.exit(1);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/s.js', 'const a = 1;\nconst b = 2;\nconst c = 3;\n');
    assert.equal(runMutate(repo), 'quality mutate: 3 mutant(s): 2 killed, 1 survived, 0 invalid (score 67%)\n  survived src/s.js:3: const c = 3; -> const c = 4;\n');
  }

  // An indented survivor is shown without its leading spaces.
  assert.equal(survivorOf('    const n = 5;'), '  survived src/fam.js:1: const n = 5; -> const n = 6;');

  // More than 20 candidates in two files: 20 run, at the indices floor(i*25/20), in path and line order.
  {
    const repo = makeRepo('Tests: node check.js\n');
    const log = join(sandbox, 'cap.log');
    write(repo, 'check.js', [
      "const fs = require('fs');",
      "const text = fs.readFileSync('src/a.js', 'utf8') + fs.readFileSync('src/b.js', 'utf8');",
      'for (const m of text.matchAll(/const v(\\d+) = (\\d+);/g)) {',
      "  if (m[1] !== m[2]) fs.appendFileSync(process.env.CAP_LOG, m[1] + '\\n');",
      '}',
    ].join('\n') + '\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/a.js', `${Array.from({ length: 13 }, (_, k) => `const v${k} = ${k};`).join('\n')}\n`);
    write(repo, 'src/b.js', `${Array.from({ length: 12 }, (_, k) => `const v${k + 13} = ${k + 13};`).join('\n')}\n`);
    const out = runMutate(repo, { CAP_LOG: log });
    assert.ok(out.startsWith('quality mutate: 20 mutant(s): 0 killed, 20 survived, 0 invalid (score 0%)\n'), out);
    const ran = readFileSync(log, 'utf8').trim().split('\n').map(Number);
    assert.deepEqual(ran, Array.from({ length: 20 }, (_, i) => Math.floor((i * 25) / 20)));
  }

  // Omitted files: test directories, test file names, and extensions that are not code. Only src/ok.py is mutated.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    for (const file of ['test/a.py', 'tests/b.py', '__tests__/c.py', 'spec/d.py']) write(repo, file, 'value = 5\n');
    write(repo, 'src/ok.py', 'value = 5\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/ok.py:1: value = 5 -> value = 6\n');
  }
  {
    const repo = makeRepo();
    scope(repo, 'before');
    for (const file of ['src/x.test.js', 'src/y.spec.ts', 'src/test_z.py', 'src/w_test.go']) write(repo, file, 'value = 5\n');
    write(repo, 'src/ok.py', 'value = 5\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/ok.py:1: value = 5 -> value = 6\n');
  }
  {
    const repo = makeRepo();
    scope(repo, 'before');
    for (const file of ['src/doc.md', 'src/conf.json']) write(repo, file, 'value = 5\n');
    write(repo, 'src/ok.py', 'value = 5\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/ok.py:1: value = 5 -> value = 6\n');
  }
  // Only omitted files change: nothing is left to mutate.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'test/only.py', 'value = 5\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }

  // A file with no extension is code when its text starts with `#!`: bin/tool is mutated from line 2; the shebang line is not.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'bin/tool', '#!/usr/bin/env node\nconst n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived bin/tool:2: const n = 5; -> const n = 6;\n');
  }
  // A file with no extension and no `#!` is not code: nothing is left to mutate.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'bin/tool', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }
  // `#` alone or a `#!` that is not at the very start (a comment, a blank line first) does not make an extensionless file code.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'bin/hash', '# note\nconst n = 5;\n');
    write(repo, 'bin/late', '\n#!/bin/sh\nconst m = 6;\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }
  // A file with an extension is judged by the list only: a `#!` text does not make docs/notes.md or data.json code.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'docs/notes.md', '#!/bin/sh\nvalue = 5\n');
    write(repo, 'data.json', '#!/bin/sh\nvalue = 5\n');
    write(repo, 'src/ok.py', 'value = 5\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/ok.py:1: value = 5 -> value = 6\n');
  }
  // The test rules come first: a `#!` file inside tests/ or named test_x stays omitted.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'tests/tool', '#!/usr/bin/env node\nconst n = 5;\n');
    write(repo, 'bin/test_x', '#!/usr/bin/env node\nconst n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }
  // A dotfile has no extension (`.bashrc` is all base name), so a `#!` in it makes it code.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, '.bashrc', '#!/bin/bash\nconst n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived .bashrc:2: const n = 5; -> const n = 6;\n');
  }
  // A shell line with `&&` in an extensionless shebang file: `&&` becomes `||`.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'bin/tool', '#!/bin/sh\nif [ "$a" -gt 3 ] && [ -f x ]; then\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived bin/tool:2: if [ "$a" -gt 3 ] && [ -f x ]; then -> if [ "$a" -gt 3 ] || [ -f x ]; then\n');
  }

  // Comment and import lines carrying a mutable operator are not mutated; the code line after each one is.
  for (const [file, line] of [
    ['src/c.js', '// if (a === b) ok();'],
    ['src/c.js', '/* if (a == b) ok(); */'],
    ['src/c.js', ' * total = a + b;'],
    ['src/c.js', '-- select a == b'],
    ['src/c.py', '# total = a + 1 == b'],
    ['src/c.js', "import { m } from './a - b';"],
    ['src/c.py', 'from pkg import a and b'],
    ['src/c.js', "const r = require('lib') === 1;"],
    ['src/c.c', '#include "a - b.h"'],
    ['src/c.cs', 'using Sys == Foo;'],
  ]) {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, file, `${line}\nn = 5;\n`);
    assert.equal(runMutate(repo), `quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived ${file}:2: n = 5; -> n = 6;\n`, line);
  }

  // Every code extension is mutated: one file per extension, one mutable line each. The command logs the files it sees mutated.
  {
    const exts = ['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'rb', 'go', 'java', 'kt', 'rs', 'c', 'h', 'cpp', 'cs', 'php', 'sh', 'bash'];
    const repo = makeRepo('Tests: node check.js\n');
    const log = join(sandbox, 'ext.log');
    write(repo, 'check.js', [
      "const fs = require('fs');",
      'for (const f of fs.readdirSync(\'src\')) {',
      "  if (fs.readFileSync(`src/${f}`, 'utf8').includes('const n = 6;')) fs.appendFileSync(process.env.EXT_LOG, `${f}\\n`);",
      '}',
    ].join('\n') + '\n');
    commit(repo);
    scope(repo, 'before');
    for (const ext of exts) write(repo, `src/f.${ext}`, 'const n = 5;\n');
    const out = runMutate(repo, { EXT_LOG: log });
    assert.ok(out.startsWith('quality mutate: 19 mutant(s): 0 killed, 19 survived, 0 invalid (score 0%)\n'), out);
    const seen = readFileSync(log, 'utf8').split('\n');
    for (const ext of exts) assert.ok(seen.includes(`f.${ext}`), `f.${ext} was not mutated`);
  }
  // The extension is compared in lower case: src/UP.PY is mutated.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/UP.PY', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/UP.PY:1: const n = 5; -> const n = 6;\n');
  }

  // Only a line that starts with `import` is an import: `important` and `reimport` are mutated; a one-line `import ...; code` is not.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/p.js', 'const important = a + 1;\nconst reimport = b + 1;\n');
    assert.equal(runMutate(repo), 'quality mutate: 2 mutant(s): 0 killed, 2 survived, 0 invalid (score 0%)\n  survived src/p.js:1: const important = a + 1; -> const important = a - 1;\n  survived src/p.js:2: const reimport = b + 1; -> const reimport = b - 1;\n');
  }
  // A line that starts with `import` as a prefix of another word (`important = ...`) is code, not an import.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/w.py', 'important = a + 1\n');
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/w.py:1: important = a + 1 -> important = a - 1\n');
  }
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/one.js', "import x from 'y'; const z = 1 + 2;\n");
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
  }

  // Budget 0: no mutant runs; the header gives the planned count (2 candidates).
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/p.js', 'const n = 5;\n');
    write(repo, 'src/q.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_BUDGET: '0' }, 2), 'quality mutate: 0 mutant(s): 0 killed, 0 survived, 0 invalid; stopped at the time limit (0 of 2 run)\n');
  }
  // Budget 0 with more than 20 candidates: the cap applies first, so the planned count is 20.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/many.js', `${Array.from({ length: 25 }, (_, i) => `const v${i} = ${i + 1};`).join('\n')}\n`);
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_BUDGET: '0' }, 2), 'quality mutate: 0 mutant(s): 0 killed, 0 survived, 0 invalid; stopped at the time limit (0 of 20 run)\n');
  }
  // Budget 1 s with three candidates: the baseline takes 1.5 s, which is not counted; the first mutant takes 1.5 s and ends the budget.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', 'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);\n');
    commit(repo);
    scope(repo, 'before');
    for (const f of ['a', 'b', 'c']) write(repo, `src/${f}.js`, 'const n = 5;\n');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_BUDGET: '1' }), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%); stopped at the time limit (1 of 3 run)\n  survived src/a.js:1: const n = 5; -> const n = 6;\n');
  }
  // Values that are not whole seconds give the default: a normal run, with no stop.
  for (const name of ['FLUCASTR_QUALITY_TIMEOUT', 'FLUCASTR_QUALITY_BUDGET']) {
    for (const value of ['abc', '-1']) {
      const repo = makeRepo();
      scope(repo, 'before');
      write(repo, 'src/fam.js', 'const n = 5;\n');
      assert.equal(runMutate(repo, { [name]: value }), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
    }
  }

  // A mutant that runs past FLUCASTR_QUALITY_TIMEOUT (1 s) is a timeout: it is counted apart and not in the score.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', [
      "const fs = require('fs');",
      "const text = fs.readFileSync('src/t.js', 'utf8');",
      "if (text.includes('const a = 2;')) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);",
      "if (text.includes('const b = 3;')) process.exit(1);",
    ].join('\n') + '\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/t.js', 'const a = 1;\nconst b = 2;\n');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_TIMEOUT: '1' }), 'quality mutate: 2 mutant(s): 1 killed, 0 survived, 0 invalid, 1 timeout (score 100%)\n');
  }
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_TIMEOUT: '1' }, 2), 'quality mutate: not run (baseline timed out)\n');
  }
  // A huge limit (beyond the longest timer) does not time out: the mutant is killed.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, 'check.js', "const { readFileSync } = require('fs');\nif (readFileSync('src/fam.js', 'utf8').includes('const n = 6;')) process.exit(1);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_TIMEOUT: '9999999' }), 'quality mutate: 1 mutant(s): 1 killed, 0 survived, 0 invalid (score 100%)\n');
  }
  // A limit of 0 seconds: the baseline is not run at all, so the marker file it would create does not exist.
  {
    const repo = makeRepo('Tests: touch "$MARK"\n');
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const marker = join(sandbox, 'ran');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_TIMEOUT: '0', MARK: marker }, 2), 'quality mutate: not run (baseline timed out)\n');
    assert.ok(!existsSync(marker), 'the baseline ran');
  }

  // SIGINT and SIGTERM while the baseline runs: the run ends, the copy is removed, the exit code is 130 or 143.
  for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, `started-${sig}`);
    write(repo, 'check.js', [
      "const fs = require('fs');",
      'fs.writeFileSync(process.env.MARK, "started");',
      'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);',
    ].join('\n') + '\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const before = snapshot(repo);
    const run = startQuality(repo, { MARK: marker }, 'mutate', 'T1');
    await waitForFile(marker);
    run.child.kill(sig);
    const r = await run.done;
    assert.equal(r.code, code, `${sig}: ${r.err}`);
    assert.deepEqual(leftovers(), [], `${sig}: a flucastr-quality-* directory was left behind`);
    assert.deepEqual(snapshot(repo), before, `${sig}: the repository changed`);
  }

  // Signal checks: each run appends `b` (baseline) or `m` (a mutant) to COUNT. A mutant writes MARK and then waits 2 s.
  const countingCheck = [
    "const fs = require('fs');",
    "const mutant = fs.readdirSync('src').some((f) => fs.readFileSync(`src/${f}`, 'utf8').includes('const n = 6;'));",
    "fs.appendFileSync(process.env.COUNT, mutant ? 'm' : 'b');",
    'if (mutant) {',
    '  fs.writeFileSync(process.env.MARK, "started");',
    '  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);',
    '}',
  ].join('\n') + '\n';

  // SIGTERM while the baseline runs (2 s): exit 143, nothing on stdout, no copy left.
  {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, 'started-base-stdout');
    write(repo, 'check.js', [
      "const fs = require('fs');",
      'fs.writeFileSync(process.env.MARK, "started");',
      'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);',
    ].join('\n') + '\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const run = startQuality(repo, { MARK: marker }, 'mutate', 'T1');
    await waitForFile(marker);
    run.child.kill('SIGTERM');
    const r = await run.done;
    assert.equal(r.code, 143, r.err);
    assert.equal(r.out, '', 'stdout is not empty');
    assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
  }

  // SIGTERM during the only mutant, after the baseline: the run ends, exit 143 and no summary. The counter shows base and mutant only.
  {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, 'started-last');
    const counter = join(sandbox, 'count-last');
    write(repo, 'check.js', countingCheck);
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const run = startQuality(repo, { MARK: marker, COUNT: counter }, 'mutate', 'T1');
    await waitForFile(marker);
    run.child.kill('SIGTERM');
    const r = await run.done;
    assert.equal(r.code, 143, r.err);
    assert.equal(r.out, '', 'stdout is not empty');
    assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
    assert.equal(readFileSync(counter, 'utf8'), 'bm');
  }

  // SIGTERM during the first of three mutants: exit 143, and the counter shows the baseline and that one mutant only.
  {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, 'started-several');
    const counter = join(sandbox, 'count-several');
    write(repo, 'check.js', countingCheck);
    commit(repo);
    scope(repo, 'before');
    for (const f of ['a', 'b', 'c']) write(repo, `src/${f}.js`, 'const n = 5;\n');
    const run = startQuality(repo, { MARK: marker, COUNT: counter }, 'mutate', 'T1');
    await waitForFile(marker);
    run.child.kill('SIGTERM');
    const r = await run.done;
    assert.equal(r.code, 143, r.err);
    assert.equal(r.out, '', 'stdout is not empty');
    assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
    assert.equal(readFileSync(counter, 'utf8'), 'bm');
  }

  // B133: a suite whose child holds the output pipes. The child is a node process that sleeps 30 s; its pid goes to MARK.
  // At the time limit (or on a signal to the tool) the whole group ends, so the child is dead and the tool returns
  // under 10 s; without that, the tool waits for the pipes the child holds.
  const holdingSuite = (detached) => [
    "const { spawn } = require('child_process');",
    "const fs = require('fs');",
    `const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 30000)'], { stdio: 'inherit', detached: ${detached} });`,
    'fs.writeFileSync(process.env.MARK, String(child.pid));',
    'setTimeout(() => {}, 30000);',
  ].join('\n') + '\n';
  const alive = (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  // Polls for up to 3 s; true when the pid is gone.
  const gone = async (pid) => {
    for (let i = 0; i < 300 && alive(pid); i++) await new Promise((r) => setTimeout(r, 10));
    return !alive(pid);
  };
  const childPid = (marker) => Number(readFileSync(marker, 'utf8'));
  // Kills the child left by a failed case, if it wrote its pid.
  const killLeftover = (marker) => {
    if (!existsSync(marker)) return;
    try {
      process.kill(childPid(marker), 'SIGKILL');
    } catch {
      // already gone
    }
  };

  // Time limit of 1 s: the tool returns under 10 s with the baseline timed out, and the child in the group is dead.
  {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, 'child-timeout');
    write(repo, 'check.js', holdingSuite(false));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    try {
      const started = Date.now();
      const r = await startQuality(repo, { FLUCASTR_QUALITY_TIMEOUT: '1', MARK: marker }, 'mutate', 'T1').done;
      const elapsed = Date.now() - started;
      assert.equal(r.code, 2, r.err);
      assert.equal(r.out, 'quality mutate: not run (baseline timed out)\n');
      assert.ok(elapsed < 10000, `the tool took ${elapsed} ms`);
      assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
      assert.ok(await gone(childPid(marker)), 'the child is alive after the time limit');
    } finally {
      killLeftover(marker);
    }
  }
  // The same, with the child in its own group: the tool still returns under 10 s. The child is not in the killed group, so the test kills it.
  {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, 'child-detached');
    write(repo, 'check.js', holdingSuite(true));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    try {
      const started = Date.now();
      const r = await startQuality(repo, { FLUCASTR_QUALITY_TIMEOUT: '1', MARK: marker }, 'mutate', 'T1').done;
      const elapsed = Date.now() - started;
      assert.equal(r.code, 2, r.err);
      assert.equal(r.out, 'quality mutate: not run (baseline timed out)\n');
      assert.ok(elapsed < 10000, `the tool took ${elapsed} ms`);
      assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
    } finally {
      killLeftover(marker);
    }
  }
  // SIGINT, SIGTERM and SIGHUP while the suite runs: exit 130, 143 or 129 under 10 s, the child dead, no copy left, repository unchanged.
  for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, `child-${sig}`);
    write(repo, 'check.js', holdingSuite(false));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const before = snapshot(repo);
    try {
      const run = startQuality(repo, { MARK: marker }, 'mutate', 'T1');
      await waitForFile(marker);
      const started = Date.now();
      run.child.kill(sig);
      const r = await run.done;
      const elapsed = Date.now() - started;
      assert.equal(r.code, code, `${sig}: ${r.err}`);
      assert.equal(r.out, '', `${sig}: stdout is not empty`);
      assert.ok(elapsed < 10000, `${sig}: the tool took ${elapsed} ms`);
      assert.deepEqual(leftovers(), [], `${sig}: a flucastr-quality-* directory was left behind`);
      assert.deepEqual(snapshot(repo), before, `${sig}: the repository changed`);
      assert.ok(await gone(childPid(marker)), `${sig}: the child is alive`);
    } finally {
      killLeftover(marker);
    }
  }

  // A child that ignores the signals does not outlive the tool. Holding the pipes, the group is killed after a grace
  // period; with its output elsewhere, the run ends with bash and the group is killed then.
  for (const [sig, code, stdio] of [['SIGINT', 130, 'inherit'], ['SIGTERM', 143, 'inherit'], ['SIGTERM', 143, 'ignore']]) {
    const repo = makeRepo('Tests: node check.js\n');
    const marker = join(sandbox, `stubborn-${sig}-${stdio}`);
    write(repo, 'stubborn.js', [
      "for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => {});",
      "require('fs').writeFileSync(process.env.MARK, String(process.pid));",
      'setTimeout(() => {}, 30000);',
    ].join('\n') + '\n');
    write(repo, 'check.js', [
      `require('child_process').spawn(process.execPath, ['stubborn.js'], { stdio: '${stdio}' });`,
      'setTimeout(() => {}, 30000);',
    ].join('\n') + '\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    try {
      const run = startQuality(repo, { MARK: marker }, 'mutate', 'T1');
      await waitForFile(marker);
      await new Promise((r) => setTimeout(r, 100));
      const started = Date.now();
      run.child.kill(sig);
      const r = await run.done;
      const elapsed = Date.now() - started;
      assert.equal(r.code, code, `${sig}: ${r.err}`);
      assert.ok(elapsed < 10000, `${sig}: the tool took ${elapsed} ms`);
      assert.deepEqual(leftovers(), [], `${sig}: a flucastr-quality-* directory was left behind`);
      assert.ok(await gone(childPid(marker)), `${sig}: the child that ignores the signal is alive`);
    } finally {
      killLeftover(marker);
    }
  }

  // B135: the frozen check of the handoff runs before the suite. check.js and suite.js log each run to CHECK_LOG and
  // SUITE_LOG; `before` runs suite.js too, but the variables are not set then, so nothing is logged.
  const checkLog = (name) => join(sandbox, `b135-check-${name}.log`);
  const suiteLog = (name) => join(sandbox, `b135-suite-${name}.log`);
  const logging = "require('fs').appendFileSync(process.env.SUITE_LOG, 's\\n');\n";
  const checkLogs = "require('fs').appendFileSync(process.env.CHECK_LOG, 'c\\n');\n";
  // A handoff whose `## Check` section lists `lines` (each one bullet); committed so that `before` freezes it.
  const handoffWithCheck = (repo, lines) => {
    write(repo, 'docs/handoffs/T1.md', `# T1 Fixture\n\n## Check\n${lines.map((l) => `- ${l}`).join('\n')}\n`);
    commit(repo);
  };

  // Scenario 1: the check detects the mutant of line 1 and not the one of line 2. The first mutant never runs the suite;
  // the second runs the check, then the suite.
  {
    const repo = makeRepo('Tests: node suite.js\n');
    write(repo, 'check.js', `${checkLogs}if (require('fs').readFileSync('src/x.js', 'utf8').includes('!==')) process.exit(1);\n`);
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['`node check.js`']);
    scope(repo, 'before');
    write(repo, 'src/x.js', 'const same = a === b;\nconst gap = c + d;\n');
    const logs = { CHECK_LOG: checkLog('one'), SUITE_LOG: suiteLog('one') };
    assert.equal(runMutate(repo, logs), 'quality mutate: 2 mutant(s): 1 killed, 1 survived, 0 invalid (score 50%)\n  check first: 1 of 2 mutant(s) decided without the full suite\n  survived src/x.js:2: const gap = c + d; -> const gap = c - d;\n');
    assert.equal(readFileSync(checkLog('one'), 'utf8'), 'c\nc\nc\n', 'baseline check, then the check of each mutant');
    assert.equal(readFileSync(suiteLog('one'), 'utf8'), 's\ns\n', 'full baseline, then the suite of the second mutant only');
  }

  // Scenario 2: the check fails on the unmutated copy, so it is not used and the suite runs for every mutant.
  {
    const repo = makeRepo('Tests: node suite.js\n');
    write(repo, 'check.js', `${checkLogs}process.exit(1);\n`);
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['`node check.js`']);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const logs = { CHECK_LOG: checkLog('fail'), SUITE_LOG: suiteLog('fail') };
    assert.equal(runMutate(repo, logs), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  check first: not used (the check fails before any change); full suite for every mutant\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
    assert.equal(readFileSync(checkLog('fail'), 'utf8'), 'c\n', 'only the baseline check ran');
    assert.equal(readFileSync(suiteLog('fail'), 'utf8'), 's\ns\n', 'full baseline and the suite of the mutant');
  }
  // The same when the check times out on the unmutated copy (1 s limit, the check waits 5 s).
  {
    const repo = makeRepo('Tests: node suite.js\n');
    write(repo, 'check.js', 'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);\n');
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['`node check.js`']);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { FLUCASTR_QUALITY_TIMEOUT: '1', SUITE_LOG: suiteLog('timeout') }), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  check first: not used (the check fails before any change); full suite for every mutant\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
  }

  // Scenario 3: a `none` check, or a single check equal to the Tests: command, gives output and runs as today.
  {
    const repo = makeRepo('Tests: node suite.js\n');
    write(repo, 'check.js', `${checkLogs}process.exit(1);\n`);
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['none — docs only']);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { CHECK_LOG: checkLog('none'), SUITE_LOG: suiteLog('none') }), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
    assert.ok(!existsSync(checkLog('none')), 'a none check ran');
  }
  {
    const repo = makeRepo('Tests: node suite.js\n');
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['`node suite.js`']);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { SUITE_LOG: suiteLog('same') }), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
    assert.equal(readFileSync(suiteLog('same'), 'utf8'), 's\ns\n', 'the suite ran other than for the baseline and the mutant');
  }

  // A check equal to the Tests: command is left out also when the check has other commands.
  {
    const repo = makeRepo('Tests: node suite.js\n');
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['`true`', '`node suite.js`']);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    assert.equal(runMutate(repo, { SUITE_LOG: suiteLog('mixed') }), 'quality mutate: 1 mutant(s): 0 killed, 1 survived, 0 invalid (score 0%)\n  check first: 0 of 1 mutant(s) decided without the full suite\n  survived src/fam.js:1: const n = 5; -> const n = 6;\n');
    assert.equal(readFileSync(suiteLog('mixed'), 'utf8'), 's\ns\n', 'the suite ran other than for the baseline and the mutant');
  }

  // Scenario 4: SIGTERM while the check of a mutant runs (2 s): exit 143, no suite run for it, no copy left, repository unchanged.
  {
    const repo = makeRepo('Tests: node suite.js\n');
    const marker = join(sandbox, 'b135-check-started');
    write(repo, 'check.js', [
      "const { readFileSync, writeFileSync } = require('fs');",
      checkLogs.trim(),
      "if (readFileSync('src/x.js', 'utf8').includes('!==')) {",
      '  writeFileSync(process.env.MARK, "started");',
      '  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);',
      '}',
    ].join('\n') + '\n');
    write(repo, 'suite.js', logging);
    commit(repo);
    handoffWithCheck(repo, ['`node check.js`']);
    scope(repo, 'before');
    write(repo, 'src/x.js', 'const same = a === b;\n');
    const before = snapshot(repo);
    const run = startQuality(repo, { MARK: marker, CHECK_LOG: checkLog('sigterm'), SUITE_LOG: suiteLog('sigterm') }, 'mutate', 'T1');
    await waitForFile(marker);
    run.child.kill('SIGTERM');
    const r = await run.done;
    assert.equal(r.code, 143, r.err);
    assert.equal(r.out, '', 'stdout is not empty');
    assert.deepEqual(leftovers(), [], 'a flucastr-quality-* directory was left behind');
    assert.deepEqual(snapshot(repo), before, 'the repository changed');
    assert.equal(readFileSync(checkLog('sigterm'), 'utf8'), 'c\nc\n', 'baseline check and the check of the mutant');
    assert.equal(readFileSync(suiteLog('sigterm'), 'utf8'), 's\n', 'the suite ran for the mutant');
  }

  // B158.3: an ignored node_modules at the root is linked into the copy: the test command imports its package, so the
  // baseline passes and the mutant runs (and is killed). The original node_modules is unchanged after the run.
  {
    const repo = makeRepo('Tests: node check.js\n');
    write(repo, '.gitignore', 'node_modules/\n');
    write(repo, 'node_modules/fakepkg/index.js', 'module.exports = 1;\n');
    write(repo, 'check.js', "require('fakepkg');\nif (require('fs').readFileSync('src/fam.js', 'utf8').includes('const n = 6;')) process.exit(1);\n");
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/fam.js', 'const n = 5;\n');
    const before = snapshot(repo);
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 1 killed, 0 survived, 0 invalid (score 100%)\n');
    assert.deepEqual(snapshot(repo), before, 'the repository or its node_modules changed');
    assert.equal(readFileSync(join(repo, 'node_modules/fakepkg/index.js'), 'utf8'), 'module.exports = 1;\n');
  }
  // B158.3: the same in a subfolder: app/node_modules is linked into the copy of app, which holds the tracked files.
  {
    const repo = makeRepo('Tests: node app/check.js\n');
    write(repo, '.gitignore', 'node_modules/\n');
    write(repo, 'app/node_modules/fakepkg/index.js', 'module.exports = 1;\n');
    write(repo, 'app/check.js', "require('fakepkg');\nif (require('fs').readFileSync('app/src/fam.js', 'utf8').includes('const n = 6;')) process.exit(1);\n");
    write(repo, 'app/keep.js', 'const keep = 1;\n');
    commit(repo);
    scope(repo, 'before');
    write(repo, 'app/src/fam.js', 'const n = 5;\n');
    const before = snapshot(repo);
    assert.equal(runMutate(repo), 'quality mutate: 1 mutant(s): 1 killed, 0 survived, 0 invalid (score 100%)\n');
    assert.deepEqual(snapshot(repo), before, 'the repository or its node_modules changed');
  }
  // B158.3: a node_modules file that git does not ignore is neither copied nor mutated, so it stays as it was.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'node_modules/tool/index.js', 'const n = 5;\n');
    assert.equal(runMutate(repo), 'quality mutate: no mutable lines in the changes\n');
    assert.equal(readFileSync(join(repo, 'node_modules/tool/index.js'), 'utf8'), 'const n = 5;\n');
  }

  console.log('flucastr-quality mutate checks passed: killed and survived mutants reported, families and priority, invalid counted apart, repository and temporary directory untouched, unverified exits 2, frozen check first, node_modules linked not copied');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
