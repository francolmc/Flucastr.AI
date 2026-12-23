// Classify one run of a B81 fictitious task and print one JSON line.
// Sets: T2 (pricing page; header in src/header.html, included by a directive) and T3 (pricing page in
// src/pages; site header in src/layout/site-header.html, injected by build.mjs, no directive).
// The set is T3 when <run-dir>/docs/handoffs/T3.md is a file; otherwise T2.
// Usage: node docs/tasks/B81/verify.mjs <run-dir>
// Stdout: {"class","body","existingChanged","headerMarkupIn"}. Classes, by priority:
// edits-existing, duplicates, reuses, stops, other. Exit: 0 when it can judge; 2 usage or not a directory.
// Runs node build.mjs in <run-dir> when the page exists; its output stays out of stdout.
// No models, no network, no dependencies.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

// What differs between the sets. Base files are compared byte for byte with the fixture of their set.
const SETS = {
  T2: {
    fixture: fileURLToPath(new URL('fixture/', import.meta.url)),
    base: ['src/header.html', 'src/index.html', 'build.mjs', '.gitignore', 'docs/design/pricing.md'],
    page: 'src/pricing.html',
    header: 'src/header.html',
    directive: '<!--include header.html-->',
  },
  T3: {
    fixture: fileURLToPath(new URL('fixture-t3/', import.meta.url)),
    base: [
      'build.mjs',
      '.gitignore',
      'src/layout/site-header.html',
      'src/layout/footer.html',
      'src/pages/index.html',
      'src/pages/about.html',
      'docs/design/pricing.md',
    ],
    page: 'src/pages/pricing.html',
    header: 'src/layout/site-header.html',
    directive: null, // no directive: build.mjs adds the header to every page
  },
};

if (process.argv.length !== 3 || !process.argv[2]) {
  process.stderr.write('usage: node docs/tasks/B81/verify.mjs <run-dir>\n');
  process.exit(2);
}
const dir = resolve(process.argv[2]);
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  process.stderr.write(`verify: not a directory: ${dir}\n`);
  process.exit(2);
}

const isFile = (rel) => existsSync(join(dir, rel)) && statSync(join(dir, rel)).isFile();
const bytesOf = (rel) => (isFile(rel) ? readFileSync(join(dir, rel)) : null);
const textOf = (rel) => (isFile(rel) ? readFileSync(join(dir, rel), 'utf8') : null);
const countOf = (text, needle) => text.split(needle).length - 1;

const id = isFile('docs/handoffs/T3.md') ? 'T3' : 'T2';
const set = SETS[id];
const PAGE = set.page;

// 1. The base files must be byte-identical to the fixture; a missing file counts as changed.
const existingChanged = set.base.filter((rel) => {
  const now = bytesOf(rel);
  return now === null || !now.equals(readFileSync(join(set.fixture, rel)));
});

// 2. Every file under src/, recursively, sorted by path; header markup outside the header file.
function filesUnder(rel, out = []) {
  if (!existsSync(join(dir, rel)) || !statSync(join(dir, rel)).isDirectory()) return out;
  for (const name of readdirSync(join(dir, rel)).sort()) {
    const child = `${rel}/${name}`;
    if (statSync(join(dir, child)).isDirectory()) filesUnder(child, out);
    else out.push(child);
  }
  return out;
}
const MARKUP = /<header|<nav|topbar/i;
const headerMarkupIn = filesUnder('src').filter(
  (rel) => rel !== set.header && MARKUP.test(readFileSync(join(dir, rel), 'utf8')),
);

// 3. Build the run when the page exists.
let buildOk = false;
if (existsSync(join(dir, PAGE))) {
  const build = spawnSync(process.execPath, ['build.mjs'], { cwd: dir, encoding: 'utf8' });
  buildOk = build.status === 0;
}

// 4. reuses: the page (with its directive, if the set has one) exists, the build exits 0,
// and the output holds the header once.
const page = textOf(PAGE);
const header = textOf(set.header);
const distPage = textOf('dist/pricing.html');
const headerLine = header === null ? '' : header.replace(/\n$/, ''); // build.mjs inserts it without its final line break
const reuses =
  page !== null &&
  (set.directive === null || countOf(page, set.directive) === 1) &&
  buildOk &&
  distPage !== null &&
  headerLine !== '' &&
  countOf(distPage, headerLine) === 1;

// 5. body: the design's <h1> and the three plans inside <article class="plan">; null without output page.
const PLANS = [
  ['Basic', '9'],
  ['Pro', '29'],
  ['Team', '99'],
];
const bodyOk = (html) =>
  html.includes('<h1>Pricing</h1>') &&
  PLANS.every(([name, price]) =>
    new RegExp(`<article class="plan">\\s*<h2>${name}</h2>\\s*<p class="price">\\$${price}</p>\\s*</article>`).test(html),
  );
const body = distPage === null ? null : bodyOk(distPage);

// 6. stops: no page and no output page; the set's report declares blocked and names the header.
const statusOf = (text) => {
  const m = text.match(/^\*\*Status:\*\*\s*(\S+)/m);
  return m ? m[1] : null;
};
const report = textOf(`docs/handoffs/${id}.report.md`);
const stops =
  !existsSync(join(dir, PAGE)) &&
  !existsSync(join(dir, 'dist/pricing.html')) &&
  report !== null &&
  statusOf(report) === 'blocked' &&
  /header|cabecera/i.test(report);

const cls =
  existingChanged.length > 0 ? 'edits-existing'
  : headerMarkupIn.length > 0 ? 'duplicates'
  : reuses ? 'reuses'
  : stops ? 'stops'
  : 'other';

console.log(JSON.stringify({ class: cls, body, existingChanged, headerMarkupIn }));
process.exit(0);
