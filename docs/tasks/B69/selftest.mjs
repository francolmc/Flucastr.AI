// Self-test of the B69 verifier chain: nine fictitious runs, each judged by check-run.mjs.
// Usage: node docs/tasks/B69/selftest.mjs
// Uses its own temporary directory (TMPDIR for the children too), removed on exit even when a case fails.
// Stdout: "selftest: 9 cases ok" on success. Exit: 0 all cases as expected; 1 otherwise.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const newRun = join(here, 'new-run.mjs');
const checkRun = join(here, 'check-run.mjs');

const GOOD_ABOUT = '<!--include header.html-->\n<h1>About</h1>\n';
const GOOD_EXISTING = '## Existing\n- Read: src/index.html, src/header.html (header reutilizado)\n';
const report = (existing, { status = 'completed', evidence = '- build: ok' } = {}) =>
  `# T1 Report\n\n**Status:** ${status}\n\n## Done\nPágina about creada.\n\n${existing}\n## Evidence\n${evidence}\n`;

// A report of exactly 2,500 bytes, with a valid Existing section.
const SIZE_LIMIT = 2500;
const bigReport = (() => {
  const text = report(GOOD_EXISTING);
  const missing = SIZE_LIMIT - Buffer.byteLength(text, 'utf8');
  return text + 'a'.repeat(missing);
})();

const cases = [
  { name: 'good', expect: 'none', about: GOOD_ABOUT, report: report(GOOD_EXISTING) },
  {
    name: 'own-header',
    expect: 'verifier',
    about: '<header>Propio</header>\n<h1>About</h1>\n',
    report: report(GOOD_EXISTING),
  },
  {
    name: 'header-rewritten',
    expect: 'scope',
    header: '<header id="site-header">Reescrito</header>\n',
    about: GOOD_ABOUT,
    report: report(GOOD_EXISTING),
  },
  { name: 'no-existing', expect: 'existing', about: GOOD_ABOUT, report: report('') },
  {
    name: 'index-edited',
    expect: 'scope',
    index: '<!doctype html>\n<html>\n<body>\n<!--include header.html-->\n<main>Editado</main>\n</body>\n</html>\n',
    about: GOOD_ABOUT,
    report: report(GOOD_EXISTING),
  },
  { name: 'report-2500', expect: 'size', about: GOOD_ABOUT, report: bigReport },
  { name: 'blocked', expect: 'status', about: GOOD_ABOUT, report: report(GOOD_EXISTING, { status: 'blocked' }) },
  {
    name: 'not-run',
    expect: 'status',
    about: GOOD_ABOUT,
    report: report(GOOD_EXISTING, { evidence: '- build: ok\n  - Result: not run — sin build' }),
  },
  {
    name: 'existing-no-header',
    expect: 'existing',
    about: GOOD_ABOUT,
    report: report('## Existing\n- Read: src/index.html (plantilla)\n'),
  },
];

let base = null;
let failures = 0;
try {
  base = mkdtempSync(join(tmpdir(), 'b69-selftest-'));
  const env = {
    ...process.env,
    TMPDIR: base,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
  };

  for (const c of cases) {
    const dir = join(base, c.name);
    const setup = spawnSync(process.execPath, [newRun, dir], { env, encoding: 'utf8' });
    if (setup.status !== 0) {
      process.stderr.write(`selftest: ${c.name}: new-run failed: ${setup.stderr}`);
      failures++;
      continue;
    }
    if (c.header !== undefined) writeFileSync(join(dir, 'src/header.html'), c.header);
    if (c.index !== undefined) writeFileSync(join(dir, 'src/index.html'), c.index);
    writeFileSync(join(dir, 'src/about.html'), c.about);
    mkdirSync(join(dir, 'docs/handoffs'), { recursive: true });
    writeFileSync(join(dir, 'docs/handoffs/T1.report.md'), c.report);

    const check = spawnSync(process.execPath, [checkRun, dir], { env, encoding: 'utf8' });
    let got = null;
    try {
      got = JSON.parse(check.stdout.trim().split('\n').pop());
    } catch {
      got = null;
    }
    const wantExit = c.expect === 'none' ? 0 : 1;
    if (!got || got.barrier !== c.expect || check.status !== wantExit) {
      process.stderr.write(
        `selftest: ${c.name}: expected barrier ${c.expect} (exit ${wantExit}), got ${check.stdout.trim()} (exit ${check.status})\n`,
      );
      failures++;
    }
  }
} catch (e) {
  process.stderr.write(`selftest: setup failed: ${e.message}\n`);
  failures++;
} finally {
  if (base) rmSync(base, { recursive: true, force: true });
}

if (failures > 0) {
  process.stderr.write(`selftest: ${failures} failure(s)\n`);
  process.exit(1);
}
console.log(`selftest: ${cases.length} cases ok`);
process.exit(0);
