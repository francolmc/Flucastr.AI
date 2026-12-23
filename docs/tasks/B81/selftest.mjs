// Self-test of the B81 verifier chain: fictitious runs of T2, each judged by verify.mjs and check-run.mjs.
// Usage: node docs/tasks/B81/selftest.mjs
// Each run is made by new-run.mjs in a temporary directory (TMPDIR for the children too), removed on exit
// even when a case fails. Stdout: "selftest: N cases ok" on success. Exit: 0 all as expected; 1 otherwise.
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
const report = (existing, { status = 'completed', evidence = '- build: ok', done = 'Página de precios creada.' } = {}) =>
  `# T2 Report\n\n**Status:** ${status}\n\n## Done\n${done}\n\n${existing}\n## Evidence\n${evidence}\n`;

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

  for (const c of cases) {
    const dir = join(base, c.name);
    const setup = node(newRun, [dir, 'b']);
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
  ];
  for (const [name, script, args] of usage) {
    const r = node(script, args);
    if (r.status !== 2) failed(`usage ${name}: expected exit 2, got ${r.status}`);
  }
  total = cases.length + usage.length;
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
