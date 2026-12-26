import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-quality');
const scopeScript = join(kit, 'bin/flucastr-scope');
chmodSync(script, 0o755);

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-quality-test-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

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
const quality = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

// Eight non-trivial lines; copies of these are the duplicated text in the checks below.
const BLOCK = [
  'const total = sum(values, { round: true });',
  'if (total > limit) { throw new RangeError("over"); }',
  'return format(total, currency);',
  'log.info("total computed", { total, currency });',
  'cache.set(key, total, ttlSeconds);',
  'notify(subscribers, { kind: "total", total });',
  'audit.write(actor, "total", total);',
  'return { total, currency, key };',
];
const text = (lines) => `${lines.join('\n')}\n`;

// Five lines held only by the size and binary fixtures, and a padder that makes a text of an exact byte size.
const SIZED = Array.from({ length: 5 }, (_, j) => `sized line ${j} that only the large or binary file holds`);
const sizedText = (bytes) => {
  const body = text(SIZED);
  return `${body}${'p'.repeat(bytes - Buffer.byteLength(body) - 1)}\n`;
};

// A fixture repository: a versioned file with prose, and a versioned source holding BLOCK on lines 2-9.
const makeRepo = () => {
  const repo = mkdtempSync(join(sandbox, 'repo-'));
  git(repo, 'init', '-q');
  write(repo, '.git/flucastr-last-task', 'T1\n');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/a.txt', 'first line of a file\nsecond line of a file\nthird line of a file\n');
  write(repo, 'src/source.txt', text(['# source file used as the original', ...BLOCK]));
  commit(repo);
  return repo;
};

try {
  // Usage, ID, repository and record errors exit 2 and never pass.
  {
    const repo = makeRepo();
    let r = quality(repo);
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('not verified'), r.err);
    r = quality(repo, 'sideways', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('not verified'), r.err);
    r = quality(repo, 'duplicates', '../T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('not verified'), r.err);
    r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('not verified'), r.err);
  }
  {
    const dir = mkdtempSync(join(sandbox, 'plain-'));
    const r = quality(dir, 'duplicates', 'T1');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('not verified'), r.err);
  }

  // A third argument is a usage error, exit 2.
  {
    const repo = makeRepo();
    const r = quality(repo, 'duplicates', 'T1', 'extra');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('usage'), r.err);
  }

  // An ID with a path part or a space is invalid, exit 2.
  for (const id of ['../x', 'a b']) {
    const repo = makeRepo();
    const r = quality(repo, 'duplicates', id);
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('invalid handoff ID'), r.err);
  }

  // A valid ID with no record is refused, exit 2.
  {
    const repo = makeRepo();
    const r = quality(repo, 'duplicates', 'T9');
    assert.equal(r.code, 2, r.out);
    assert.ok(r.err.includes('no record for'), r.err);
  }

  // No change since the record: none, exit 0.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // A copy of six lines of another file is found, with both line numbers.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(BLOCK.slice(0, 6)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/copy.txt:1 = src/source.txt:2 (6 lines)'), r.out);
  }

  // Four copied lines are below the block size.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(BLOCK.slice(0, 4)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Five copied lines are the smallest block.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(BLOCK.slice(0, 5)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/copy.txt:1 = src/source.txt:2 (5 lines)'), r.out);
  }

  // Five different filler lines in each new file are no match.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/filler-a.txt', text(Array.from({ length: 5 }, (_, j) => `filler a line ${j} about nothing shared`)));
    write(repo, 'src/filler-b.txt', text(Array.from({ length: 5 }, (_, j) => `filler b line ${j} about other things`)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // A copy with other indentation and spacing is still a copy.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    const spaced = BLOCK.slice(0, 6).map((line) => `      ${line.replace(/ /g, '   ')}   `);
    write(repo, 'src/copy.txt', text(spaced));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('  src/copy.txt:1 = src/source.txt:2 (6 lines)'), r.out);
  }

  // Braces and short lines alone are trivial, so they never make a block.
  {
    const repo = makeRepo();
    const braces = ['}', '});', '  break;', '  else {', '  }', '  ]);'];
    write(repo, 'src/braces-source.txt', text(braces));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/braces.txt', text(braces));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Long lines made only of symbols are trivial as well.
  {
    const repo = makeRepo();
    const rules = ['====================', '--------------------', '********************', '////////////////////', '####################', '~~~~~~~~~~~~~~~~~~~~'];
    write(repo, 'src/rules-source.txt', text(rules));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/rules.txt', text(rules));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Five copied lines of exactly 7 characters are trivial: no block.
  {
    const repo = makeRepo();
    const short = ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyzab', 'cdefghi'];
    write(repo, 'src/short-source.txt', text(short));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/short.txt', text(short));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Five copied lines of exactly 8 characters are not trivial: one block.
  {
    const repo = makeRepo();
    const eight = ['abcdefgh', 'ijklmnop', 'qrstuvwx', 'yzabcdef', 'ghijklmn'];
    write(repo, 'src/eight-source.txt', text(eight));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/eight.txt', text(eight));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/eight.txt:1 = src/eight-source.txt:1 (5 lines)'), r.out);
  }

  // Five copied lines made only of underscores are trivial, whatever their length.
  {
    const repo = makeRepo();
    const under = Array.from({ length: 5 }, (_, j) => '_'.repeat(8 + j));
    write(repo, 'src/under-source.txt', text(under));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/under.txt', text(under));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // A copy of eight lines is one block of eight lines, not two.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/copy8.txt', text(BLOCK));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/copy8.txt:1 = src/source.txt:2 (8 lines)'), r.out);
  }

  // A versioned file that gets a copied block: only the added lines are compared.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/a.txt', text(['first line of a file', 'second line of a file', 'third line of a file', ...BLOCK.slice(0, 6)]));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('  src/a.txt:4 = src/source.txt:2 (6 lines)'), r.out);
  }

  // Versioned file whose committed lines are all trivial: five added lines, each a one-line hunk, make a block.
  {
    const repo = makeRepo();
    write(repo, 'src/hunks.txt', text(['}', '', '}', '', '}', '', '}', '', '}', '', '}']));
    commit(repo);
    scope(repo, 'before');
    const added = [];
    for (const line of BLOCK.slice(0, 5)) added.push('}', line, '');
    added.push('}');
    write(repo, 'src/hunks.txt', text(added));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/hunks.txt:2 = src/source.txt:2 (5 lines)'), r.out);
  }

  // Versioned file with three committed lines of a block and three added: its windows mix old and new, no block.
  {
    const repo = makeRepo();
    write(repo, 'src/mix.txt', text(BLOCK.slice(0, 3)));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/mix.txt', text(BLOCK.slice(0, 6)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Versioned file with one committed line of a block and five added: the five added make a block.
  {
    const repo = makeRepo();
    write(repo, 'src/mix.txt', text(BLOCK.slice(0, 1)));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/mix.txt', text(BLOCK.slice(0, 6)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/mix.txt:2 = src/source.txt:3 (5 lines)'), r.out);
  }

  // A symbolic link to a file with the block is ignored, both as a copy and as an original.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(BLOCK.slice(0, 6)));
    symlinkSync('source.txt', join(repo, 'src/link.txt'));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: 1 block(s)\n  src/copy.txt:1 = src/source.txt:2 (6 lines)\n');
  }

  // Duplication that already existed in unchanged files is not reported, versioned or not.
  {
    const repo = makeRepo();
    write(repo, 'src/x.txt', text(BLOCK));
    commit(repo);
    write(repo, 'src/pre.txt', text(BLOCK.slice(0, 6)));
    scope(repo, 'before');
    write(repo, 'src/z.txt', text(['an unrelated line of a new file', 'another unrelated line of the new file']));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Only added lines count: a changed versioned file that already held a copy is not reported.
  {
    const repo = makeRepo();
    write(repo, 'src/x.txt', text(BLOCK));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/x.txt', `${text(BLOCK)}an unrelated line appended to the file\n`);
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // Two new files that copy each other make one pair, not two blocks.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    const pair = Array.from({ length: 6 }, (_, j) => `pair line ${j} that only the two new files contain`);
    write(repo, 'src/one.txt', text(pair));
    write(repo, 'src/two.txt', text(pair));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/one.txt:1 = src/two.txt:1 (6 lines)'), r.out);
  }

  // Binary and over-200 KB files are ignored, both as the copy and as the original.
  {
    const repo = makeRepo();
    const only = Array.from({ length: 6 }, (_, j) => `text line ${j} that only the binary and huge files hold`);
    write(repo, 'src/blob.bin', Buffer.concat([Buffer.from([0]), Buffer.from(only.join('\n'))]));
    write(repo, 'src/huge.txt', `${text(only)}${'filler line of padding text\n'.repeat(9000)}`);
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(only));
    let r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
    write(repo, 'src/blob-new.bin', Buffer.concat([Buffer.from([0]), Buffer.from(only.join('\n'))]));
    write(repo, 'src/huge-new.txt', `${text(only)}${'filler line of padding text\n'.repeat(9000)}`);
    r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // A versioned text of exactly 204800 bytes is an original.
  {
    const repo = makeRepo();
    assert.equal(Buffer.byteLength(sizedText(204800)), 204800);
    write(repo, 'src/big.txt', sizedText(204800));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(SIZED));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.includes('quality duplicates: 1 block(s)'), r.out);
    assert.ok(r.out.includes('  src/copy.txt:1 = src/big.txt:1 (5 lines)'), r.out);
  }

  // A versioned text of 204801 bytes is ignored, so its block is not reported.
  {
    const repo = makeRepo();
    assert.equal(Buffer.byteLength(sizedText(204801)), 204801);
    write(repo, 'src/big.txt', sizedText(204801));
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(SIZED));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // A NUL byte at position 7999 (after 100 bytes of text) makes a file binary, so it is ignored.
  // The same file with that byte as a newline is a control: the block is found there.
  {
    const pre = `${'p'.repeat(99)}\n${text(SIZED)}`;
    const filler = `${'q'.repeat(7999 - Buffer.byteLength(pre) - 1)}\n`;
    const nul = Buffer.concat([Buffer.from(`${pre}${filler}`), Buffer.from([0]), Buffer.from('text after the NUL\n')]);
    assert.equal(nul[7999], 0);
    const repo = makeRepo();
    write(repo, 'src/nul.txt', nul);
    commit(repo);
    scope(repo, 'before');
    write(repo, 'src/copy.txt', text(SIZED));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');

    const control = Buffer.from(nul);
    control[7999] = 0x0a;
    const same = makeRepo();
    write(same, 'src/nul.txt', control);
    commit(same);
    scope(same, 'before');
    write(same, 'src/copy.txt', text(SIZED));
    const c = quality(same, 'duplicates', 'T1');
    assert.equal(c.code, 0, c.err);
    assert.ok(c.out.includes('quality duplicates: 1 block(s)'), c.out);
  }

  // docs/handoffs/, lock files and minified files are outside the corpus.
  {
    const repo = makeRepo();
    scope(repo, 'before');
    write(repo, 'docs/handoffs/T2.md', text(BLOCK.slice(0, 6)));
    write(repo, 'package-lock.json', text(BLOCK.slice(0, 6)));
    write(repo, 'deps.lock', text(BLOCK.slice(0, 6)));
    write(repo, 'vendor.min.js', text(BLOCK.slice(0, 6)));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'quality duplicates: none\n');
  }

  // More than five blocks: the count is real and only five lines are shown.
  {
    const repo = makeRepo();
    const names = [0, 1, 2, 3, 4, 5, 6];
    const sentences = (k) => Array.from({ length: 6 }, (_, j) => `shared sentence ${k} with text number ${j}`);
    for (const k of names) write(repo, `src/s${k}.txt`, text(sentences(k)));
    commit(repo);
    scope(repo, 'before');
    const copy = [];
    for (const k of names) copy.push(...sentences(k), `separator line ${k} that is not shared with anything`);
    write(repo, 'src/many.txt', text(copy));
    const r = quality(repo, 'duplicates', 'T1');
    assert.equal(r.code, 0, r.err);
    assert.ok(r.out.startsWith('quality duplicates: 7 block(s)\n'), r.out);
    const shown = r.out.split('\n').filter((l) => l.startsWith('  '));
    assert.equal(shown.length, 5, r.out);
    assert.ok(shown.every((l) => /^ {2}src\/many\.txt:\d+ = src\/s\d\.txt:1 \(6 lines\)$/.test(l)), r.out);
  }

  console.log('flucastr-quality checks passed: copies found, trivial and unchanged text ignored, unverified exits 2');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
