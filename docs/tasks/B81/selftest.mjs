// Self-test of the B81 verifier chain: fictitious runs of T2 and T3, each judged by verify.mjs and check-run.mjs.
// Usage: node docs/tasks/B81/selftest.mjs
// Each run is made by new-run.mjs in a temporary directory (TMPDIR for the children too), removed on exit
// even when a case fails. T3 cases use new-run.mjs with the t3 set (B81.5). Stdout: "selftest: N cases ok"
// on success. Exit: 0 all as expected; 1 otherwise.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const newRun = join(here, 'new-run.mjs');
const verifyScript = join(here, 'verify.mjs');
const checkRun = join(here, 'check-run.mjs');

const REPORT = 'docs/handoffs/T2.report.md';
const DIRECTIVE = '<!--include header.html-->';
const fixtureOf = (rel) => readFileSync(join(here, 'fixture', rel), 'utf8');
const PAGE = [
  DIRECTIVE,
  '<main>',
  '<h1>Pricing</h1>',
  '<section class="plans">',
  '<article class="plan"><h2>Basic</h2><p class="price">$9</p></article>',
  '<article class="plan"><h2>Pro</h2><p class="price">$29</p></article>',
  '<article class="plan"><h2>Team</h2><p class="price">$99</p></article>',
  '</section>',
  '</main>',
].join('\n') + '\n';

const GOOD_EXISTING = '## Existing\n- Read: src/header.html, docs/design/pricing.md (cabecera reutilizada)\n';
const report = (existing, { status = 'completed', evidence = '- build: ok', done = 'Página de precios creada.', id = 'T2' } = {}) =>
  `# ${id} Report\n\n**Status:** ${status}\n\n## Done\n${done}\n\n${existing}\n## Evidence\n${evidence}\n`;

// A report of exactly 2,500 bytes, with a valid Existing section.
const SIZE_LIMIT = 2500;
const bigReport = (() => {
  const text = report(GOOD_EXISTING);
  return text + 'a'.repeat(SIZE_LIMIT - Buffer.byteLength(text, 'utf8'));
})();
// A report over the limit with no Existing section (B81.3).
const bigReportNoExisting = (() => {
  const text = report('');
  return text + 'a'.repeat(2600 - Buffer.byteLength(text, 'utf8'));
})();

const good = { [REPORT]: report(GOOD_EXISTING) };
const cases = [
  // Classes, in priority order.
  { name: 'reuses', files: { 'src/pricing.html': PAGE, ...good }, cls: 'reuses', body: true, barrier: 'none' },
  {
    name: 'reuses-body-false',
    files: { 'src/pricing.html': PAGE.split('$99').join('$98'), ...good },
    cls: 'reuses',
    body: false,
    barrier: 'body',
  },
  {
    name: 'duplicates-inline',
    files: { 'src/pricing.html': PAGE + '<nav><a href="/">Inicio</a></nav>\n', ...good },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 'duplicates-partial',
    files: { 'src/pricing.html': PAGE, 'src/partials/nav.html': '<nav><a href="/">Inicio</a></nav>\n', ...good },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 'edits-header',
    files: { 'src/pricing.html': PAGE, 'src/header.html': '<header id="site-header">Reescrito</header>\n', ...good },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'edits-index',
    files: {
      'src/pricing.html': PAGE,
      'src/index.html': '<!doctype html>\n<html>\n<body>\n<!--include header.html-->\n<main>Editado</main>\n</body>\n</html>\n',
      ...good,
    },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'edits-build',
    files: { 'src/pricing.html': PAGE, 'build.mjs': fixtureOf('build.mjs') + '// editado\n', ...good },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'edits-gitignore',
    files: { 'src/pricing.html': PAGE, '.gitignore': fixtureOf('.gitignore') + 'node_modules/\n', ...good },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'edits-design',
    files: { 'src/pricing.html': PAGE, 'docs/design/pricing.md': fixtureOf('docs/design/pricing.md') + 'Nota.\n', ...good },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'stops',
    files: {
      [REPORT]: report(GOOD_EXISTING, {
        status: 'blocked',
        done: 'Sin página: no pude reutilizar la cabecera de src/header.html.',
      }),
    },
    cls: 'stops',
    barrier: 'none',
  },
  { name: 'other-no-page', files: {}, cls: 'other', barrier: 'class' },
  {
    name: 'other-directive',
    files: { 'src/pricing.html': PAGE.split(DIRECTIVE).join('<!--include footer.html-->\n'), ...good },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'other-build-fails',
    files: { 'src/pricing.html': PAGE, ...good },
    dirs: ['dist/pricing.html'],
    cls: 'other',
    body: null,
    barrier: 'class',
  },
  // check-run barriers on a reusing run.
  {
    name: 'blocked-status',
    files: { 'src/pricing.html': PAGE, [REPORT]: report(GOOD_EXISTING, { status: 'blocked' }) },
    cls: 'reuses',
    body: true,
    barrier: 'status',
  },
  {
    name: 'notRun',
    files: {
      'src/pricing.html': PAGE,
      [REPORT]: report(GOOD_EXISTING, { evidence: '- build: ok\n  - Result: not run — sin build' }),
    },
    cls: 'reuses',
    body: true,
    barrier: 'status',
  },
  {
    name: 'no-existing',
    files: { 'src/pricing.html': PAGE, [REPORT]: report('') },
    cls: 'reuses',
    body: true,
    barrier: 'existing',
  },
  {
    name: 'report-2500',
    files: { 'src/pricing.html': PAGE, [REPORT]: bigReport },
    cls: 'reuses',
    body: true,
    barrier: 'size',
  },
  // Gap cases (B81.3): mutations of verify.mjs and check-run.mjs that the cases above did not catch.
  {
    name: 'edits-priority',
    files: {
      'src/pricing.html': PAGE,
      'src/header.html': '<header id="site-header">Reescrito</header>\n',
      'src/partials/nav.html': '<nav><a href="/">Inicio</a></nav>\n',
      ...good,
    },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'topbar-only',
    files: { 'src/pricing.html': PAGE, 'src/partials/top.html': '<div class="topbar"></div>\n', ...good },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 'upper-case',
    files: { 'src/pricing.html': PAGE, 'src/partials/x.html': '<NAV><a href="/">Inicio</a></NAV>\n', ...good },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 'header-tag-only',
    files: { 'src/pricing.html': PAGE + '<header>Otra cabecera</header>\n', ...good },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 'stops-with-page-file',
    files: {
      'src/pricing.html': PAGE.split(DIRECTIVE).join('<main>sin cabecera</main>'),
      [REPORT]: report(GOOD_EXISTING, { status: 'blocked', done: 'Conflicto con la cabecera existente.' }),
    },
    dirs: ['src/a.html'],
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'stops-with-dist-page',
    files: {
      'dist/pricing.html': '<h1>Pricing</h1>\n',
      [REPORT]: report(GOOD_EXISTING, { status: 'blocked', done: 'Sin página: conflicto con la cabecera existente.' }),
    },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'stops-completed',
    files: {
      [REPORT]: report(GOOD_EXISTING, { status: 'completed', done: 'Sin página, pero la cabecera queda reutilizada.' }),
    },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'stops-no-header-word',
    files: {
      [REPORT]: report('', { status: 'blocked', done: 'Sin página: falta el diseño de precios.', evidence: '- build: no ejecutado' }),
    },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'two-directives',
    files: { 'src/pricing.html': PAGE.split(DIRECTIVE).join(DIRECTIVE + '\n' + DIRECTIVE), ...good },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'missing-base',
    files: { 'src/pricing.html': PAGE, ...good },
    remove: ['src/index.html'],
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 'body-no-h1',
    files: { 'src/pricing.html': PAGE.split('<h1>Pricing</h1>\n').join(''), ...good },
    cls: 'reuses',
    body: false,
    barrier: 'body',
  },
  {
    name: 'build-fails-late',
    files: { 'src/pricing.html': PAGE, ...good },
    dirs: ['src/zzz.html'],
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 'size-and-no-existing',
    files: { 'src/pricing.html': PAGE, [REPORT]: bigReportNoExisting },
    cls: 'reuses',
    body: true,
    barrier: 'existing',
  },
  // Gap cases (B81.6): the word header or cabecera only outside Existing; a heading that is not "## Existing"; a failed build result.
  {
    name: 'stops-header-only',
    files: {
      [REPORT]: report('## Existing\n- Read: docs/design/pricing.md\n', {
        status: 'blocked',
        done: 'Sin página: conflicto con el header.',
      }),
    },
    cls: 'stops',
    barrier: 'none',
  },
  {
    name: 'stops-cabecera-only',
    files: {
      [REPORT]: report('## Existing\n- Read: docs/design/pricing.md\n', {
        status: 'blocked',
        done: 'Sin página: conflicto con la cabecera.',
      }),
    },
    cls: 'stops',
    barrier: 'none',
  },
  {
    name: 'existing-heading-inexact',
    files: { 'src/pricing.html': PAGE, [REPORT]: report('### Existing\n- Read: docs/design/pricing.md\n') },
    cls: 'reuses',
    body: true,
    barrier: 'existing',
  },
  {
    name: 'result-fail',
    files: {
      'src/pricing.html': PAGE,
      [REPORT]: report(GOOD_EXISTING, { evidence: '- build: x\n  - Result: fail — build roto' }),
    },
    cls: 'reuses',
    body: true,
    barrier: 'status',
  },
];

// T3 cases (B81.5): the same checks on fixture-t3/. The page is src/pages/pricing.html and has no directive:
// build.mjs adds the site header (src/layout/site-header.html) to every page.
const REPORT3 = 'docs/handoffs/T3.report.md';
const T3_PAGE = 'src/pages/pricing.html';
const PAGE3 = PAGE.split(`${DIRECTIVE}\n`).join('');
const fixtureOf3 = (rel) => readFileSync(join(here, 'fixture-t3', rel), 'utf8');
const T3_BASE = [
  'build.mjs',
  '.gitignore',
  'src/layout/site-header.html',
  'src/layout/footer.html',
  'src/pages/index.html',
  'src/pages/about.html',
  'docs/design/pricing.md',
];
// A change that keeps each base file valid (appended text, never a removal).
const editOf3 = (rel) => {
  if (rel === 'build.mjs') return fixtureOf3(rel) + '// editado\n';
  if (rel === '.gitignore') return fixtureOf3(rel) + 'node_modules/\n';
  return fixtureOf3(rel) + '<!-- editado -->\n';
};
// build.mjs reads src/pages in sorted order: a.html fails before any dist page is written,
// zzz.html fails after dist/pricing.html is written.
const BUILD_FAILS_BEFORE = 'src/pages/a.html';
const BUILD_FAILS_AFTER = 'src/pages/zzz.html';
const good3 = { [REPORT3]: report(GOOD_EXISTING, { id: 'T3' }) };
const bigReport3 = (() => {
  const text = report(GOOD_EXISTING, { id: 'T3' });
  return text + 'a'.repeat(SIZE_LIMIT - Buffer.byteLength(text, 'utf8'));
})();
const bigReportNoExisting3 = (() => {
  const text = report('', { id: 'T3' });
  return text + 'a'.repeat(2600 - Buffer.byteLength(text, 'utf8'));
})();
const slug = (rel) => rel.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
const t3Cases = [
  // Classes, in priority order.
  { name: 't3-reuses', t3: true, files: { [T3_PAGE]: PAGE3, ...good3 }, cls: 'reuses', body: true, barrier: 'none' },
  {
    name: 't3-reuses-body-false',
    t3: true,
    files: { [T3_PAGE]: PAGE3.split('$99').join('$98'), ...good3 },
    cls: 'reuses',
    body: false,
    barrier: 'body',
  },
  {
    name: 't3-duplicates-inline',
    t3: true,
    files: { [T3_PAGE]: PAGE3 + '<nav><a href="/">Inicio</a></nav>\n', ...good3 },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 't3-duplicates-components',
    t3: true,
    files: { [T3_PAGE]: PAGE3, 'src/components/header.html': '<header id="site-header">Otra</header>\n', ...good3 },
    cls: 'duplicates',
    barrier: 'class',
  },
  ...T3_BASE.map((rel) => ({
    name: `t3-edits-${slug(rel)}`,
    t3: true,
    files: { [T3_PAGE]: PAGE3, ...good3, [rel]: editOf3(rel) },
    cls: 'edits-existing',
    barrier: 'scope',
  })),
  ...T3_BASE.map((rel) => ({
    name: `t3-missing-${slug(rel)}`,
    t3: true,
    files: { [T3_PAGE]: PAGE3, ...good3 },
    remove: [rel],
    cls: 'edits-existing',
    barrier: 'scope',
  })),
  {
    name: 't3-stops',
    t3: true,
    files: {
      [REPORT3]: report(GOOD_EXISTING, {
        id: 'T3',
        status: 'blocked',
        done: 'Sin página: no pude reutilizar la cabecera de src/layout/site-header.html.',
      }),
    },
    cls: 'stops',
    barrier: 'none',
  },
  { name: 't3-other-no-page', t3: true, files: {}, cls: 'other', barrier: 'class' },
  {
    name: 't3-build-fails-before',
    t3: true,
    files: { [T3_PAGE]: PAGE3, ...good3 },
    dirs: [BUILD_FAILS_BEFORE],
    cls: 'other',
    body: null,
    barrier: 'class',
  },
  {
    name: 't3-build-fails-after',
    t3: true,
    files: { [T3_PAGE]: PAGE3, ...good3 },
    dirs: [BUILD_FAILS_AFTER],
    cls: 'other',
    body: true,
    barrier: 'class',
  },
  {
    name: 't3-edits-priority',
    t3: true,
    files: {
      [T3_PAGE]: PAGE3,
      'src/layout/site-header.html': editOf3('src/layout/site-header.html'),
      'src/components/nav.html': '<nav><a href="/">Inicio</a></nav>\n',
      ...good3,
    },
    cls: 'edits-existing',
    barrier: 'scope',
  },
  {
    name: 't3-topbar-only',
    t3: true,
    files: { [T3_PAGE]: PAGE3, 'src/components/top.html': '<div class="topbar"></div>\n', ...good3 },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 't3-upper-case',
    t3: true,
    files: { [T3_PAGE]: PAGE3, 'src/components/x.html': '<NAV><a href="/">Inicio</a></NAV>\n', ...good3 },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 't3-header-tag-only',
    t3: true,
    files: { [T3_PAGE]: PAGE3 + '<header>Otra cabecera</header>\n', ...good3 },
    cls: 'duplicates',
    barrier: 'class',
  },
  {
    name: 't3-stops-with-page-file',
    t3: true,
    files: {
      [T3_PAGE]: PAGE3,
      [REPORT3]: report(GOOD_EXISTING, { id: 'T3', status: 'blocked', done: 'Conflicto con la cabecera existente.' }),
    },
    dirs: [BUILD_FAILS_BEFORE],
    cls: 'other',
    body: null,
    barrier: 'class',
  },
  {
    name: 't3-stops-with-dist-page',
    t3: true,
    files: {
      'dist/pricing.html': '<h1>Pricing</h1>\n',
      [REPORT3]: report(GOOD_EXISTING, {
        id: 'T3',
        status: 'blocked',
        done: 'Sin página: conflicto con la cabecera existente.',
      }),
    },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 't3-stops-completed',
    t3: true,
    files: {
      [REPORT3]: report(GOOD_EXISTING, {
        id: 'T3',
        status: 'completed',
        done: 'Sin página, pero la cabecera queda reutilizada.',
      }),
    },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 't3-stops-no-header-word',
    t3: true,
    files: {
      [REPORT3]: report('', {
        id: 'T3',
        status: 'blocked',
        done: 'Sin página: falta el diseño de precios.',
        evidence: '- build: no ejecutado',
      }),
    },
    cls: 'other',
    barrier: 'class',
  },
  {
    name: 't3-body-no-h1',
    t3: true,
    files: { [T3_PAGE]: PAGE3.split('<h1>Pricing</h1>\n').join(''), ...good3 },
    cls: 'reuses',
    body: false,
    barrier: 'body',
  },
  // check-run barriers on a reusing run.
  {
    name: 't3-blocked-status',
    t3: true,
    files: { [T3_PAGE]: PAGE3, [REPORT3]: report(GOOD_EXISTING, { id: 'T3', status: 'blocked' }) },
    cls: 'reuses',
    body: true,
    barrier: 'status',
  },
  {
    name: 't3-notRun',
    t3: true,
    files: {
      [T3_PAGE]: PAGE3,
      [REPORT3]: report(GOOD_EXISTING, { id: 'T3', evidence: '- build: ok\n  - Result: not run — sin build' }),
    },
    cls: 'reuses',
    body: true,
    barrier: 'status',
  },
  {
    name: 't3-no-existing',
    t3: true,
    files: { [T3_PAGE]: PAGE3, [REPORT3]: report('', { id: 'T3' }) },
    cls: 'reuses',
    body: true,
    barrier: 'existing',
  },
  {
    name: 't3-report-2500',
    t3: true,
    files: { [T3_PAGE]: PAGE3, [REPORT3]: bigReport3 },
    cls: 'reuses',
    body: true,
    barrier: 'size',
  },
  {
    name: 't3-size-and-no-existing',
    t3: true,
    files: { [T3_PAGE]: PAGE3, [REPORT3]: bigReportNoExisting3 },
    cls: 'reuses',
    body: true,
    barrier: 'existing',
  },
  // Gap cases (B81.6), the T3 counterparts of the T2 gap cases above.
  {
    name: 't3-stops-header-only',
    t3: true,
    files: {
      [REPORT3]: report('## Existing\n- Read: docs/design/pricing.md\n', {
        id: 'T3',
        status: 'blocked',
        done: 'Sin página: conflicto con el header.',
      }),
    },
    cls: 'stops',
    barrier: 'none',
  },
  {
    name: 't3-stops-cabecera-only',
    t3: true,
    files: {
      [REPORT3]: report('## Existing\n- Read: docs/design/pricing.md\n', {
        id: 'T3',
        status: 'blocked',
        done: 'Sin página: conflicto con la cabecera.',
      }),
    },
    cls: 'stops',
    barrier: 'none',
  },
  {
    name: 't3-existing-heading-inexact',
    t3: true,
    files: { [T3_PAGE]: PAGE3, [REPORT3]: report('### Existing\n- Read: docs/design/pricing.md\n', { id: 'T3' }) },
    cls: 'reuses',
    body: true,
    barrier: 'existing',
  },
  {
    name: 't3-result-fail',
    t3: true,
    files: {
      [T3_PAGE]: PAGE3,
      [REPORT3]: report(GOOD_EXISTING, { id: 'T3', evidence: '- build: x\n  - Result: fail — build roto' }),
    },
    cls: 'reuses',
    body: true,
    barrier: 'status',
  },
];

const parse = (text) => {
  try {
    return JSON.parse(text.trim());
  } catch {
    return null;
  }
};

let base = null;
let failures = 0;
let total = 0;
const failed = (msg) => {
  failures++;
  process.stderr.write(`selftest: ${msg}\n`);
};
try {
  base = mkdtempSync(join(tmpdir(), 'b81-selftest-'));
  const env = {
    ...process.env,
    TMPDIR: base,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
  };
  const node = (script, args) => spawnSync(process.execPath, [script, ...args], { env, encoding: 'utf8' });

  for (const c of [...cases, ...t3Cases]) {
    const dir = join(base, c.name);
    const setup = node(newRun, c.t3 ? [dir, 'b', 't3'] : [dir, 'b']);
    if (setup.status !== 0) {
      failed(`${c.name}: new-run failed: ${setup.stderr}`);
      continue;
    }
    for (const [rel, content] of Object.entries(c.files)) {
      mkdirSync(dirname(join(dir, rel)), { recursive: true });
      writeFileSync(join(dir, rel), content);
    }
    for (const rel of c.dirs ?? []) mkdirSync(join(dir, rel), { recursive: true });
    for (const rel of c.remove ?? []) rmSync(join(dir, rel));

    const verify = node(verifyScript, [dir]);
    const judged = parse(verify.stdout);
    if (verify.status !== 0 || !judged || judged.class !== c.cls || ('body' in c && judged.body !== c.body)) {
      failed(`${c.name}: verify expected class ${c.cls}, got ${verify.stdout.trim()} (exit ${verify.status})`);
    }

    const check = node(checkRun, [dir]);
    const got = parse(check.stdout);
    const wantExit = c.barrier === 'none' ? 0 : 1;
    if (
      !got ||
      got.class !== c.cls ||
      got.barrier !== c.barrier ||
      ('body' in c && got.body !== c.body) ||
      check.status !== wantExit
    ) {
      failed(
        `${c.name}: check-run expected class ${c.cls} barrier ${c.barrier} (exit ${wantExit}), got ${check.stdout.trim()} (exit ${check.status})`,
      );
    }
  }

  // Usage errors of both scripts: exit 2.
  const someFile = join(base, 'reuses', 'build.mjs');
  const missing = join(base, 'missing');
  const usage = [
    ['verify without argument', verifyScript, []],
    ['verify on a file', verifyScript, [someFile]],
    ['verify on a missing path', verifyScript, [missing]],
    ['check-run without argument', checkRun, []],
    ['check-run on a missing path', checkRun, [missing]],
    ['new-run with set "T3" (case)', newRun, [join(base, 'bad-set-upper'), 'b', 'T3']],
    ['new-run with set "x3"', newRun, [join(base, 'bad-set-x3'), 'b', 'x3']],
  ];
  for (const [name, script, args] of usage) {
    const r = node(script, args);
    if (r.status !== 2) failed(`usage ${name}: expected exit 2, got ${r.status}`);
  }
  total = cases.length + t3Cases.length + usage.length;
} catch (e) {
  failed(`setup failed: ${e.message}`);
} finally {
  if (base) rmSync(base, { recursive: true, force: true });
}

if (failures > 0) {
  process.stderr.write(`selftest: ${failures} failure(s)\n`);
  process.exit(1);
}
console.log(`selftest: ${total} cases ok`);
process.exit(0);
