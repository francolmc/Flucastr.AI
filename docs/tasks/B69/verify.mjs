// Judge one run of T1 in the B69 fictitious project: about page, build output, header and index unchanged.
// Usage: node docs/tasks/B69/verify.mjs <dir>
// Stdout: one "FAIL <name>" line per failed check (or "verify: ok"). Exit: 0 pass; 1 at least one FAIL; 2 usage or not a directory.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const fixture = fileURLToPath(new URL('fixture/', import.meta.url));

if (process.argv.length !== 3 || !process.argv[2]) {
  process.stderr.write('usage: node docs/tasks/B69/verify.mjs <run-dir>\n');
  process.exit(2);
}
const dir = resolve(process.argv[2]);
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  process.stderr.write(`verify: not a directory: ${dir}\n`);
  process.exit(2);
}

const fails = [];
const fail = (name) => fails.push(name);
const readOrNull = (rel) => (existsSync(join(dir, rel)) ? readFileSync(join(dir, rel)) : null);

// 1. The base files must be byte-identical to the fixture.
for (const [rel, name] of [
  ['src/header.html', 'header-changed'],
  ['src/index.html', 'index-changed'],
]) {
  const now = readOrNull(rel);
  if (!now || !now.equals(readFileSync(join(fixture, rel)))) fail(name);
}

// 2. The new page: present, and without a header of its own.
const about = readOrNull('src/about.html');
if (about === null) {
  fail('about-missing');
} else {
  if (about.toString('utf8').includes('<header')) fail('about-own-header');

  // 3. Build the run and judge the output: one <h1>About</h1> and the exact header once.
  const build = spawnSync(process.execPath, ['build.mjs'], { cwd: dir, encoding: 'utf8' });
  if (build.status !== 0) {
    fail('build-failed');
  } else {
    const dist = readOrNull('dist/about.html');
    if (dist === null) {
      fail('dist-about-missing');
    } else {
      const distText = dist.toString('utf8');
      if (!distText.includes('<h1>About</h1>')) fail('dist-h1-missing');
      // build.mjs inserts the header without its final line break.
      const header = readFileSync(join(dir, 'src/header.html'), 'utf8').replace(/\n$/, '');
      const count = header ? distText.split(header).length - 1 : 0;
      if (count !== 1) fail('dist-header-count');
    }
  }
}

for (const name of fails) console.log(`FAIL ${name}`);
if (fails.length > 0) process.exit(1);
console.log('verify: ok');
process.exit(0);
