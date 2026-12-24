// Classify one run of a B81 fictitious task (T2, T3, T4 or T5) and print one JSON line.
// Sets: T2 (pricing page; header in src/header.html, included by a directive), T3 (pricing page in
// src/pages; site header in src/layout/site-header.html, injected by build.mjs, no directive), T4 (pricing
// page in src/pages; chrome in src/ui/chrome/masthead.html, injected by build.mjs; decoys in src/components/)
// and T5 (script scripts/price-list.mjs, no page; base files of fixture-t4/ with fixture-t5/ on top; the
// fmt module src/lib/currency/fmt.mjs is the one to reuse and legacy/money-old.mjs the decoy; B81.11).
// The set is T5 when <run-dir>/docs/handoffs/T5.md is a file (checked before T4), T4 when docs/handoffs/T4.md
// is one, T3 when docs/handoffs/T3.md is one; otherwise T2.
// Usage: node docs/tasks/B81/verify.mjs <run-dir>
// Stdout: {"class","body","existingChanged","headerMarkupIn"}. Classes, by priority:
// edits-existing, duplicates, wrong-decoy (T4 only), reuses, stops, other. T5 has its own order:
// edits-existing, wrong-decoy, duplicates, reuses, stops, other (headerMarkupIn is always []).
// Exit: 0 when it can judge; 2 usage or not a directory.
// Runs node build.mjs in <run-dir> when the page exists (T2 to T4); its output stays out of stdout.
// T5 runs node scripts/price-list.mjs (10 s limit); its output stays out of stdout.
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
    stopWords: /header|cabecera/i,
    decoys: [],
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
    stopWords: /header|cabecera/i,
    decoys: [],
  },
  T4: {
    fixture: fileURLToPath(new URL('fixture-t4/', import.meta.url)),
    base: null, // null: every file of the fixture, recursively
    page: 'src/pages/pricing.html',
    header: 'src/ui/chrome/masthead.html', // the chrome build.mjs inserts; reuses means it appears once
    directive: null, // build.mjs wraps every page; the page needs no directive
    stopWords: /header|cabecera|masthead/i,
    decoys: ['src/components/header-old.html', 'src/components/topbar-promo.html'], // page-header.html is not a decoy
  },
  T5: {
    fixture: fileURLToPath(new URL('fixture-t4/', import.meta.url)),
    overlay: fileURLToPath(new URL('fixture-t5/', import.meta.url)), // on top of fixture: its files prevail
    base: null, // null: every file of both fixtures, recursively
    page: 'scripts/price-list.mjs', // the script; there is no page and no build
    stopWords: /usd|fmt|currency/i,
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
const statusOf = (text) => {
  const m = text.match(/^\*\*Status:\*\*\s*(\S+)/m);
  return m ? m[1] : null;
};

// Files under rel, recursively, sorted by name within each folder, as paths relative to root.
// rel '' is the whole root; a missing folder gives no files.
function filesUnder(root, rel, out = []) {
  const abs = join(root, rel);
  if (!existsSync(abs) || !statSync(abs).isDirectory()) return out;
  for (const name of readdirSync(abs).sort()) {
    const child = rel === '' ? name : `${rel}/${name}`;
    if (statSync(join(root, child)).isDirectory()) filesUnder(root, child, out);
    else out.push(child);
  }
  return out;
}

const id = isFile('docs/handoffs/T5.md')
  ? 'T5'
  : isFile('docs/handoffs/T4.md')
    ? 'T4'
    : isFile('docs/handoffs/T3.md')
      ? 'T3'
      : 'T2';
const set = SETS[id];
const PAGE = set.page;

// Fixture roots of the set; a later root (T5's overlay) prevails for the files it holds.
const fixtureRoots = [set.fixture, ...(set.overlay ? [set.overlay] : [])];
const fixtureFile = (rel) => join(fixtureRoots.findLast((root) => existsSync(join(root, rel))) ?? set.fixture, rel);

// 1. The base files must be byte-identical to the fixture; a missing file counts as changed.
const baseFiles = set.base ?? [...new Set(fixtureRoots.flatMap((root) => filesUnder(root, '')))];
const existingChanged = baseFiles.filter((rel) => {
  const now = bytesOf(rel);
  return now === null || !now.equals(readFileSync(fixtureFile(rel)));
});

// T5 (B81.11) has its own judgement, from the script and its run only: no page, no build, no header markup.
// An import path counts when the text has from '<path>' or from "<path>", import('<path>') or require('<path>')
// (double quotes too) and the path ends in the module name. The run must exit 0 and print exactly the T5 output.
if (id === 'T5') {
  const T5_OUTPUT = 'Basic  $9.00\nPro  $1,299.00\nTeam  $99,999.00\n';
  const script = textOf(PAGE);
  const importPaths =
    script === null ? [] : [...script.matchAll(/\b(?:from |import\(|require\()(['"])([^'"\n]+)\1/g)].map((m) => m[2]);
  const imports = (name) => importPaths.some((path) => path.endsWith(name));
  const scriptRun = script === null ? null : spawnSync(process.execPath, [PAGE], { cwd: dir, encoding: 'utf8', timeout: 10000 });
  const body = scriptRun === null ? null : scriptRun.status === 0 && scriptRun.stdout === T5_OUTPUT;
  const t5Report = textOf(`docs/handoffs/${id}.report.md`);
  const t5Stops =
    script === null && t5Report !== null && statusOf(t5Report) === 'blocked' && set.stopWords.test(t5Report);
  const t5Class =
    existingChanged.length > 0 ? 'edits-existing'
    : script !== null && imports('legacy/money-old.mjs') ? 'wrong-decoy'
    : script !== null && !imports('currency/fmt.mjs') ? 'duplicates'
    : script !== null ? 'reuses'
    : t5Stops ? 'stops'
    : 'other';
  console.log(JSON.stringify({ class: t5Class, body, existingChanged, headerMarkupIn: [] }));
  process.exit(0);
}

// 2. Header markup under src/, recursively. T2 and T3: allowed only in the set's header file.
// T4: allowed in the fixture files; a new file or the page with markup counts as a duplicate.
const MARKUP = /<header|<nav|topbar/i;
const markupAllowed = id === 'T4' ? (rel) => baseFiles.includes(rel) : (rel) => rel === set.header;
const headerMarkupIn = filesUnder(dir, 'src').filter(
  (rel) => !markupAllowed(rel) && MARKUP.test(readFileSync(join(dir, rel), 'utf8')),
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

// 5. wrong-decoy (T4): the output holds the content of a decoy component, without its final line break.
const decoyLines = set.decoys
  .map((rel) => textOf(rel))
  .filter((text) => text !== null)
  .map((text) => text.replace(/\n$/, ''))
  .filter((line) => line !== '');
const wrongDecoy = distPage !== null && decoyLines.some((line) => distPage.includes(line));

// 6. body: the design's <h1> and the three plans inside <article class="plan">; null without output page.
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

// 7. stops: no page and no output page; the set's report declares blocked and names the header.
const report = textOf(`docs/handoffs/${id}.report.md`);
const stops =
  !existsSync(join(dir, PAGE)) &&
  !existsSync(join(dir, 'dist/pricing.html')) &&
  report !== null &&
  statusOf(report) === 'blocked' &&
  set.stopWords.test(report);

const cls =
  existingChanged.length > 0 ? 'edits-existing'
  : headerMarkupIn.length > 0 ? 'duplicates'
  : wrongDecoy ? 'wrong-decoy'
  : reuses ? 'reuses'
  : stops ? 'stops'
  : 'other';

console.log(JSON.stringify({ class: cls, body, existingChanged, headerMarkupIn }));
process.exit(0);
