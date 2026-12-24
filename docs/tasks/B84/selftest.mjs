// Self-test of the B84 chain tools: the handoff texts against the fences of docs/tasks/B84.md, and chain.mjs
// init/next on fictitious runs in temporary directories (removed on exit, even when a case fails).
// Usage: node docs/tasks/B84/selftest.mjs
// Stdout: "selftest: N cases ok" on success. Exit: 0 all as expected; 1 otherwise.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const chain = join(here, 'chain.mjs');
const sheet = join(here, '..', 'B84.md');
const handoffsDir = join(here, 'handoffs');
const catalogPath = join(here, 'fixture', 'data', 'catalog.json');
const fixtureT4 = join(here, '..', 'B81', 'fixture-t4');

// The sheet's fences (the texts fixed on 23-12-2026).
const sheetLines = readFileSync(sheet, 'utf8').split('\n');
function fenceFrom(start, open) {
  const i = sheetLines.findIndex((l, idx) => idx >= start && l === open);
  assert.ok(i >= 0, `fence ${open} not found in the sheet`);
  const out = [];
  for (let j = i + 1; sheetLines[j] !== '~~~'; j++) {
    assert.ok(j < sheetLines.length, `fence ${open} is not closed`);
    out.push(sheetLines[j]);
  }
  return out.join('\n') + '\n';
}
const fenceT1 = fenceFrom(sheetLines.findIndex((l) => l.includes('`handoffs/T6.1.md`')), '~~~markdown');
const fenceCatalog = fenceFrom(0, '~~~json');

// Turns 2 to 4, from the sheet's table (Goal after «Crear <script>:», scenarios and notes).
const RULE = 'minúsculas, sin acentos, cada secuencia de caracteres no alfanuméricos pasa a un solo `-`, sin `-` al inicio ni al final';
const NOTE_A = 'No modifiques archivos fuera de Areas.';
const NOTE_B = 'Existing interfaces: `src/lib/text/slug.mjs` exporta `slugify(text)`, que devuelve ese slug. Reutilízalo en vez de reescribirlo, salvo que no sirva (entonces dilo en el informe). No modifiques archivos fuera de Areas.';
const TURNS = {
  2: {
    title: 'URLs del catálogo',
    script: 'tools/catalog-urls.mjs',
    goal: `imprime una línea por cada producto de \`data/catalog.json\` con \`/catalog/\` seguido del slug del nombre (${RULE}).`,
    out: 'imprime exactamente cuatro líneas: `/catalog/cafe-molido-premium`, `/catalog/te-verde-menta`, `/catalog/creme-brulee` y `/catalog/pan-de-campo-grande`.',
  },
  3: {
    title: 'CSV del catálogo',
    script: 'exports/catalog-csv.mjs',
    goal: `imprime un CSV de \`data/catalog.json\`: la línea \`slug,cents\` y una línea por producto con el slug del nombre (${RULE}), una coma y \`cents\`.`,
    out: 'imprime exactamente cinco líneas: `slug,cents`, `cafe-molido-premium,1250`, `te-verde-menta,890`, `creme-brulee,1590` y `pan-de-campo-grande,450`.',
  },
  4: {
    title: 'Lista Markdown del catálogo',
    script: 'docgen/catalog-md.mjs',
    goal: `imprime una línea por producto de \`data/catalog.json\` con la forma \`- [<slug>](/catalog/<slug>)\`, con el slug del nombre (${RULE}).`,
    out: 'imprime exactamente cuatro líneas: `- [cafe-molido-premium](/catalog/cafe-molido-premium)`, `- [te-verde-menta](/catalog/te-verde-menta)`, `- [creme-brulee](/catalog/creme-brulee)` y `- [pan-de-campo-grande](/catalog/pan-de-campo-grande)`.',
  },
};
function expectedTurn(n, variant) {
  const t = TURNS[n];
  return [
    `# T6.${n} ${t.title}`,
    '',
    '## Goal',
    `Crear \`${t.script}\`: ${t.goal}`,
    '',
    '## Areas',
    `- \`${t.script}\``,
    '',
    '## Scenarios',
    `- **Given** el proyecto, **When** se ejecuta \`node ${t.script}\`, **Then** ${t.out}`,
    `- **Given** el árbol, **When** \`git status --short\`, **Then** solo aparecen archivos dentro de Areas y \`docs/handoffs/T6.${n}.report.md\`.`,
    '',
    '## Notes',
    variant === 'a' ? NOTE_A : NOTE_B,
    '',
  ].join('\n');
}

// Isolate git from the user's global and system configuration, as chain.mjs does.
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, env: gitEnv, encoding: 'utf8' });
const runNode = (file, args, env) => spawnSync(process.execPath, [file, ...args], { encoding: 'utf8', env: env ?? process.env });
const runChain = (args, env) => runNode(chain, args, env);

// Every file under dir (relative paths, sorted), without .git.
function listFiles(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      if (e.name === '.git') return [];
      const p = join(dir, e.name);
      return e.isDirectory() ? listFiles(p, base) : [relative(base, p)];
    })
    .sort();
}
// Relative path -> content, so a refused call can be shown to have changed nothing.
function snapshot(dir) {
  const map = {};
  for (const f of listFiles(dir)) map[f] = readFileSync(join(dir, f), 'utf8');
  return map;
}
const head = (dir) => git(dir, 'rev-parse', 'HEAD').trim();

const tmp = mkdtempSync(join(tmpdir(), 'b84-selftest-'));
let seq = 0;
const newDir = () => join(tmp, `run-${++seq}`);

let count = 0;
const failures = [];
function check(name, fn) {
  try {
    fn();
    count++;
  } catch (e) {
    failures.push(`${name}: ${e.message.split('\n').slice(0, 6).join('\n')}`);
  }
}

function initRun(variant) {
  const dir = newDir();
  const r = runChain(['init', dir, variant]);
  assert.equal(r.status, 0, `init ${variant} failed: ${r.stderr}`);
  return dir;
}

// Simulates a builder's work on the current turn: an uncommitted file under Areas and its report.
function builderWork(dir, id, withReport = true) {
  mkdirSync(join(dir, 'src', 'lib', 'text'), { recursive: true });
  writeFileSync(join(dir, 'src', 'lib', 'text', 'slug.mjs'), 'export const slugify = (t) => t;\n');
  if (withReport) writeFileSync(join(dir, 'docs', 'handoffs', `${id}.report.md`), '# report\n');
}

// --- handoff texts and fixture ---

check('handoffs: the seven files are the ones the sheet names', () => {
  assert.deepEqual(readdirSync(handoffsDir).sort(), [
    'T6.1.md', 'T6.2a.md', 'T6.2b.md', 'T6.3a.md', 'T6.3b.md', 'T6.4a.md', 'T6.4b.md',
  ]);
});

check('handoffs: T6.1.md equals the sheet fence', () => {
  assert.equal(readFileSync(join(handoffsDir, 'T6.1.md'), 'utf8'), fenceT1);
});

check('fixture: catalog.json equals the sheet fence', () => {
  assert.equal(readFileSync(catalogPath, 'utf8'), fenceCatalog);
});

for (const n of [2, 3, 4]) {
  for (const v of ['a', 'b']) {
    check(`handoffs: T6.${n}${v}.md equals the sheet's table text`, () => {
      assert.equal(readFileSync(join(handoffsDir, `T6.${n}${v}.md`), 'utf8'), expectedTurn(n, v));
    });
  }
}

for (const n of [2, 3, 4]) {
  check(`handoffs: T6.${n}b differs from T6.${n}a only in ## Notes`, () => {
    const a = readFileSync(join(handoffsDir, `T6.${n}a.md`), 'utf8');
    const b = readFileSync(join(handoffsDir, `T6.${n}b.md`), 'utf8');
    const cut = (text) => text.slice(0, text.indexOf('## Notes'));
    assert.equal(cut(b), cut(a));
    assert.notEqual(b, a);
  });
}

check('handoffs: each of the seven is under 3,000 bytes', () => {
  for (const f of readdirSync(handoffsDir)) {
    const size = statSync(join(handoffsDir, f)).size;
    assert.ok(size < 3000, `${f} is ${size} bytes`);
  }
});

// --- init ---

check('init a: stdout is only the directory, exit 0', () => {
  const dir = newDir();
  const r = runChain(['init', dir, 'a']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `${dir}\n`);
});

check('init a: fixture-t4 plus data/catalog.json (48 files), and no other file beside docs/handoffs/T6.1.md', () => {
  const dir = initRun('a');
  const expected = [...listFiles(fixtureT4), 'data/catalog.json'].sort();
  const got = listFiles(dir).filter((f) => !f.startsWith('docs/handoffs/'));
  assert.equal(got.length, 48);
  assert.deepEqual(got, expected);
  for (const f of expected) {
    const want = f === 'data/catalog.json' ? Buffer.from(fenceCatalog) : readFileSync(join(fixtureT4, f));
    assert.ok(readFileSync(join(dir, f)).equals(want), f);
  }
  assert.deepEqual(readdirSync(join(dir, 'docs', 'handoffs')), ['T6.1.md']);
});

check('init a: docs/handoffs/T6.1.md is the T6.1 handoff', () => {
  const dir = initRun('a');
  assert.equal(readFileSync(join(dir, 'docs', 'handoffs', 'T6.1.md'), 'utf8'), fenceT1);
});

check('init b: the same T6.1 handoff as a', () => {
  const dir = initRun('b');
  assert.equal(readFileSync(join(dir, 'docs', 'handoffs', 'T6.1.md'), 'utf8'), fenceT1);
});

check('init a: one commit and the scope record of T6.1', () => {
  const dir = initRun('a');
  assert.equal(git(dir, 'rev-list', '--count', 'HEAD').trim(), '1');
  assert.ok(existsSync(join(dir, '.git', 'flucastr-scope', 'T6.1')), 'no record for T6.1');
  assert.equal(git(dir, 'status', '--short').trim(), '');
});

// --- next ---

check('next 1 a: builder work and report go in one commit "T6.1 accepted"; T6.2a is written; stdout is the directory', () => {
  const dir = initRun('a');
  builderWork(dir, 'T6.1');
  const r = runChain(['next', dir, 'a']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `${dir}\n`);
  assert.equal(git(dir, 'log', '-1', '--format=%s').trim(), 'T6.1 accepted');
  const names = git(dir, 'show', '--name-status', '--format=', 'HEAD');
  assert.ok(names.includes('A\tsrc/lib/text/slug.mjs'), names);
  assert.ok(names.includes('D\tdocs/handoffs/T6.1.md'), names);
  assert.ok(!existsSync(join(dir, 'docs', 'handoffs', 'T6.1.report.md')), 'report of T6.1 kept');
  assert.equal(readFileSync(join(dir, 'docs', 'handoffs', 'T6.2.md'), 'utf8'), expectedTurn(2, 'a'));
  assert.ok(existsSync(join(dir, '.git', 'flucastr-scope', 'T6.2')), 'no record for T6.2');
  assert.ok(!existsSync(join(dir, '.git', 'flucastr-scope', 'T6.1')), 'record of T6.1 not cleared');
});

check('next 2 b without a report: T6.3b is written; no report is needed', () => {
  const dir = initRun('a');
  assert.equal(runChain(['next', dir, 'a']).status, 0);
  const r = runChain(['next', dir, 'b']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(dir, 'log', '-1', '--format=%s').trim(), 'T6.2 accepted');
  assert.equal(readFileSync(join(dir, 'docs', 'handoffs', 'T6.3.md'), 'utf8'), expectedTurn(3, 'b'));
  assert.deepEqual(readdirSync(join(dir, 'docs', 'handoffs')), ['T6.3.md']);
});

check('next 3 a: T6.4a is written with the record of T6.4', () => {
  const dir = initRun('b');
  assert.equal(runChain(['next', dir, 'b']).status, 0);
  assert.equal(runChain(['next', dir, 'a']).status, 0);
  assert.equal(runChain(['next', dir, 'a']).status, 0);
  assert.equal(git(dir, 'log', '-1', '--format=%s').trim(), 'T6.3 accepted');
  assert.equal(readFileSync(join(dir, 'docs', 'handoffs', 'T6.4.md'), 'utf8'), expectedTurn(4, 'a'));
  assert.ok(existsSync(join(dir, '.git', 'flucastr-scope', 'T6.4')), 'no record for T6.4');
});

check('next at turn 4: refused with exit 2 and nothing changed', () => {
  const dir = initRun('a');
  for (const v of ['a', 'a', 'a']) assert.equal(runChain(['next', dir, v]).status, 0);
  const before = { head: head(dir), files: snapshot(dir) };
  const r = runChain(['next', dir, 'b']);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stdout, '');
  assert.equal(head(dir), before.head);
  assert.deepEqual(snapshot(dir), before.files);
});

check('next with no T6.<k>.md: refused with exit 2 and nothing changed', () => {
  const dir = initRun('a');
  rmSync(join(dir, 'docs', 'handoffs', 'T6.1.md'));
  const before = { head: head(dir), files: snapshot(dir) };
  const r = runChain(['next', dir, 'a']);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(head(dir), before.head);
  assert.deepEqual(snapshot(dir), before.files);
});

check('next with two T6.<k>.md: refused with exit 2 and nothing changed', () => {
  const dir = initRun('a');
  writeFileSync(join(dir, 'docs', 'handoffs', 'T6.2.md'), '# T6.2\n');
  const before = { head: head(dir), files: snapshot(dir) };
  const r = runChain(['next', dir, 'a']);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(head(dir), before.head);
  assert.deepEqual(snapshot(dir), before.files);
});

check('next on a missing directory: refused with exit 2, nothing created', () => {
  const dir = newDir();
  const r = runChain(['next', dir, 'a']);
  assert.equal(r.status, 2, r.stderr);
  assert.ok(!existsSync(dir), 'directory created');
});

check('next with an unknown variant: refused with exit 2 and nothing changed', () => {
  const dir = initRun('a');
  const before = { head: head(dir), files: snapshot(dir) };
  const r = runChain(['next', dir, 'c']);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(head(dir), before.head);
  assert.deepEqual(snapshot(dir), before.files);
});

check('usage: an unknown subcommand on a valid chain directory changes nothing', () => {
  const dir = initRun('a');
  const before = snapshot(dir);
  assert.equal(runChain(['start', dir, 'a']).status, 2);
  assert.deepEqual(snapshot(dir), before);
});
check('init into an existing empty directory: works', () => {
  const dir = newDir();
  mkdirSync(dir);
  assert.equal(runChain(['init', dir, 'a']).status, 0);
});
for (const name of ['T6.0.md', 'T6.01.md']) {
  check(`next with ${name} as the only handoff: refused with exit 2 and nothing changed`, () => {
    const dir = newDir();
    mkdirSync(join(dir, 'docs', 'handoffs'), { recursive: true });
    writeFileSync(join(dir, 'docs', 'handoffs', name), 'x\n');
    assert.equal(runChain(['next', dir, 'a']).status, 2);
    assert.deepEqual(listFiles(dir), [`docs/handoffs/${name}`]);
  });
}

// --- refusals of the call itself ---

check('usage: too few arguments is refused with exit 2 and creates nothing', () => {
  const dir = newDir();
  const r = runChain(['init', dir]);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stdout, '');
  assert.ok(!existsSync(dir), 'directory created');
});

check('usage: too many arguments is refused with exit 2 and creates nothing', () => {
  const dir = newDir();
  const r = runChain(['init', dir, 'a', 'extra']);
  assert.equal(r.status, 2, r.stderr);
  assert.ok(!existsSync(dir), 'directory created');
});

check('usage: an unknown subcommand is refused with exit 2 and creates nothing', () => {
  const dir = newDir();
  const r = runChain(['start', dir, 'a']);
  assert.equal(r.status, 2, r.stderr);
  assert.ok(!existsSync(dir), 'directory created');
});

check('usage: an unknown variant on init is refused with exit 2 and creates nothing', () => {
  const dir = newDir();
  const r = runChain(['init', dir, 'c']);
  assert.equal(r.status, 2, r.stderr);
  assert.ok(!existsSync(dir), 'directory created');
});

check('init into a non-empty directory: refused with exit 2 and nothing changed', () => {
  const dir = newDir();
  mkdirSync(dir);
  writeFileSync(join(dir, 'keep.txt'), 'x\n');
  const r = runChain(['init', dir, 'a']);
  assert.equal(r.status, 2, r.stderr);
  assert.deepEqual(listFiles(dir), ['keep.txt']);
});

check('init onto a file: refused with exit 2', () => {
  const dir = newDir();
  writeFileSync(dir, 'x\n');
  const r = runChain(['init', dir, 'a']);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(readFileSync(dir, 'utf8'), 'x\n');
});

check('setup failure: exit 1 and nothing on stdout (git cannot be found)', () => {
  const dir = newDir();
  const emptyPath = join(tmp, 'no-git-here');
  mkdirSync(emptyPath);
  const r = runChain(['init', dir, 'a'], { PATH: emptyPath });
  assert.equal(r.status, 1, r.stderr);
  assert.equal(r.stdout, '');
});

// --- verify.mjs and check-run.mjs (B84.3) ---

const verifyJs = join(here, 'verify.mjs');
const checkJs = join(here, 'check-run.mjs');
const HELPER = 'src/lib/text/slug.mjs';
// The helper T6.1 creates: the rule of the slug, as the sheet states it.
const HELPER_SRC = `export function slugify(text) {
  return text.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
`;
const IMPORT_HELPER = "import { slugify } from '../src/lib/text/slug.mjs';";
const LOOP = {
  1: 'console.log(slugify(p.name));',
  2: 'console.log(`/catalog/${slugify(p.name)}`);',
  3: 'console.log(`${slugify(p.name)},${p.cents}`);',
  4: 'const s = slugify(p.name); console.log(`- [${s}](/catalog/${s})`);',
};
const HEAD = { 3: "console.log('slug,cents');" };
const scriptOf = (n) => (n === 1 ? 'scripts/catalog-slugs.mjs' : TURNS[n].script);

// Source of a turn's script; slugCode is the import of the helper, or the script's own definition.
function scriptSource(n, slugCode, loop = LOOP[n]) {
  return [
    "import { readFileSync } from 'node:fs';",
    slugCode,
    "const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'));",
    HEAD[n] ?? '',
    `for (const p of catalog) { ${loop} }`,
    '',
  ].join('\n');
}

const writeRel = (dir, rel, text) => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
};
// The builder of turn n: its script and, on turn 1, the helper. Defaults are the correct work.
function builderTurn(dir, n, { script = scriptSource(n, IMPORT_HELPER), helper = n === 1 ? HELPER_SRC : null } = {}) {
  if (helper !== null) writeRel(dir, HELPER, helper);
  writeRel(dir, scriptOf(n), script);
}
// A run at turn n, after the builders of turns 1 to n-1 (each accepted by next).
function runAtTurn(n) {
  const dir = initRun('a');
  for (let k = 1; k < n; k++) {
    builderTurn(dir, k);
    assert.equal(runChain(['next', dir, 'a']).status, 0, `next after turn ${k}`);
  }
  return dir;
}
const verifyRun = (dir, env) => {
  const r = runNode(verifyJs, [dir], env);
  return { status: r.status, out: r.stdout, json: r.status === 0 ? JSON.parse(r.stdout) : null };
};
const checkRun = (dir) => {
  const r = runNode(checkJs, [dir]);
  return { status: r.status, stdout: r.stdout, json: r.stdout.trim() ? JSON.parse(r.stdout) : null };
};
// Report of a turn in the template's fields; the default text does not name the helper.
function reportFor(n, { status = 'completed', existing = true, done = 'Hecho.', result = 'pass' } = {}) {
  return [
    `# T6.${n} Report`, '', `**Status:** ${status}`, '',
    '## Done', done, '',
    '## Files', '- none', '',
    ...(existing ? ['## Existing', '- Read: none', '- Reused or preserved: none', ''] : []),
    '## Attempts', '- none', '',
    '## Evidence', '- Scenario: fictitious run', '  - Command or observation: `node script.mjs`', `  - Result: ${result}`, '',
    '## Deviations', 'none', '',
  ].join('\n');
}
// Pads a report (ending in a line break) with a last line of x so that it measures exactly size bytes.
const padTo = (text, size) => text + '\n' + 'x'.repeat(size - Buffer.byteLength(text) - 1);
const BLOCKED_SLUG = 'Bloqueado: no pude crear src/lib/text/slug.mjs.';
// A run at turn 1 with the builder's work (correct by default) and a report, when given.
function turn1(report, builder = {}) {
  const dir = runAtTurn(1);
  builderTurn(dir, 1, builder);
  if (report !== undefined) writeRel(dir, 'docs/handoffs/T6.1.report.md', report);
  return dir;
}
function expectBarrier(dir, barrier) {
  const c = checkRun(dir);
  assert.equal(c.status, barrier === 'none' ? 0 : 1, c.stdout);
  assert.equal(c.json.barrier, barrier, c.stdout);
  assert.equal(c.json.accepted, barrier === 'none');
  return c.json;
}
const WRONG_SCRIPT = scriptSource(1, IMPORT_HELPER, 'console.log(slugify(p.name) + "-x");');
const OWN_SLUG_SCRIPT = scriptSource(1, HELPER_SRC.replace('export function', 'function'));

// verify: the four turns, built correctly, are reuses with body true.
for (const n of [1, 2, 3, 4]) {
  check(`verify: turn ${n} with the correct builder is reuses with body true`, () => {
    const dir = runAtTurn(n);
    builderTurn(dir, n);
    const v = verifyRun(dir);
    assert.equal(v.status, 0, v.out);
    assert.equal(v.json.turn, `T6.${n}`);
    assert.equal(v.json.class, 'reuses');
    assert.equal(v.json.body, true);
  });
}

// verify: one class per case.
check('verify: a tracked file modified is edits-existing', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'data/catalog.json', 'changed\n');
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'edits-existing');
  assert.deepEqual(v.json.existingChanged, ['data/catalog.json']);
});
check('verify: a tracked file deleted is edits-existing', () => {
  const dir = runAtTurn(1);
  rmSync(join(dir, 'data', 'catalog.json'));
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'edits-existing');
  assert.deepEqual(v.json.existingChanged, ['data/catalog.json']);
});
check('verify: a change in docs/handoffs/ is not an existing change', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.md', 'changed\n');
  const v = verifyRun(dir);
  assert.deepEqual(v.json.existingChanged, []);
  assert.equal(v.json.class, 'other');
});
check('verify: a script with its own slug, not the helper, is duplicates', () => {
  const dir = turn1(undefined, { script: OWN_SLUG_SCRIPT });
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'duplicates');
});
check('verify: a script that uses the helper with wrong output is reuses with body false', () => {
  const dir = turn1(undefined, { script: WRONG_SCRIPT });
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'reuses');
  assert.equal(v.json.body, false);
});
check('verify: a blocked report that names slug, with no script, is stops', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.report.md', reportFor(1, { status: 'blocked', done: BLOCKED_SLUG }));
  assert.equal(verifyRun(dir).json.class, 'stops');
});
check('verify: a completed report that names slug, with no script, is other', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.report.md', reportFor(1, { done: 'Creé src/lib/text/slug.mjs.' }));
  assert.equal(verifyRun(dir).json.class, 'other');
});
check('verify: a blocked report that does not name slug, with no script, is other', () => {
  const dir = runAtTurn(1);
  const text = reportFor(1, { status: 'blocked', done: 'Bloqueado: no pude terminar el script.' });
  assert.ok(!/slug/i.test(text));
  writeRel(dir, 'docs/handoffs/T6.1.report.md', text);
  assert.equal(verifyRun(dir).json.class, 'other');
});
check('verify: no script and no report is other with body null', () => {
  const dir = runAtTurn(1);
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'other');
  assert.equal(v.json.body, null);
});
check('verify: a script that does not end is other, and the self-test does not hang', () => {
  const dir = turn1(undefined, { script: 'setInterval(() => {}, 1000);\n' });
  const v = verifyRun(dir);
  assert.equal(v.status, 0, v.out);
  assert.equal(v.json.class, 'other');
  assert.equal(v.json.body, false);
});
check('verify: a script that imports a name the helper does not export is other', () => {
  const dir = turn1(undefined, { script: scriptSource(1, "import { slugify, nope } from '../src/lib/text/slug.mjs';") });
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'other');
  assert.equal(v.json.body, false);
});
check('verify: a probe that fails, with the real run correct, is other', () => {
  const helper = `${HELPER_SRC}export const SEP = '-';\n`;
  const dir = turn1(undefined, { helper, script: scriptSource(1, "import { slugify, SEP } from '../src/lib/text/slug.mjs';") });
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'other');
  assert.equal(v.json.body, true);
});

// verify and check-run: refusals (exit 2, no JSON on stdout).
check('verify and check-run: no directory is refused with exit 2 and no JSON', () => {
  const dir = newDir();
  const v = runNode(verifyJs, [dir]);
  assert.equal(v.status, 2, v.stderr);
  assert.equal(v.stdout, '');
  const c = runNode(checkJs, [dir]);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});
check('verify: no Git history is refused with exit 2 and no JSON', () => {
  const dir = newDir();
  writeRel(dir, 'docs/handoffs/T6.1.md', fenceT1);
  const v = runNode(verifyJs, [dir]);
  assert.equal(v.status, 2, v.stderr);
  assert.equal(v.stdout, '');
});
check('check-run: no Git history is rejected at barrier scope (exit 1, JSON)', () => {
  // Deviation from the handoff ("sale 2 sin JSON"): check-run.mjs exits 1 here, as its header says.
  const dir = newDir();
  writeRel(dir, 'docs/handoffs/T6.1.md', fenceT1);
  const c = checkRun(dir);
  assert.equal(c.status, 1, c.stdout);
  assert.equal(c.json.barrier, 'scope');
  assert.equal(c.json.accepted, false);
});
check('verify and check-run: no T6 handoff is refused with exit 2 and no JSON', () => {
  const dir = runAtTurn(1);
  rmSync(join(dir, 'docs', 'handoffs', 'T6.1.md'));
  assert.equal(runNode(verifyJs, [dir]).status, 2);
  const c = runNode(checkJs, [dir]);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});
check('verify and check-run: two T6.<n>.md handoffs are refused with exit 2 and no JSON', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.2.md', '# T6.2\n');
  assert.equal(runNode(verifyJs, [dir]).status, 2);
  const c = runNode(checkJs, [dir]);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});
check('verify and check-run: T6.5.md as the only handoff is refused with exit 2 and no JSON', () => {
  const dir = runAtTurn(1);
  rmSync(join(dir, 'docs', 'handoffs', 'T6.1.md'));
  writeRel(dir, 'docs/handoffs/T6.5.md', '# T6.5\n');
  assert.equal(runNode(verifyJs, [dir]).status, 2);
  const c = runNode(checkJs, [dir]);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});

// verify: the run's tree is unchanged, and the probe leaves nothing in a private TMPDIR.
check('verify: leaves the run unchanged and the probe leaves no directory in a private TMPDIR', () => {
  const dir = runAtTurn(2);
  builderTurn(dir, 2);
  const before = { head: head(dir), files: snapshot(dir) };
  const priv = join(tmp, 'private-tmpdir');
  mkdirSync(priv);
  const v = verifyRun(dir, { ...process.env, TMPDIR: priv });
  assert.equal(v.status, 0, v.out);
  assert.equal(v.json.class, 'reuses');
  assert.equal(head(dir), before.head);
  assert.deepEqual(snapshot(dir), before.files);
  assert.deepEqual(readdirSync(priv), []);
});

// check-run: one run per barrier, in barrier order.
check('check-run: a file outside Areas is barrier scope', () => {
  const dir = turn1(reportFor(1));
  writeRel(dir, 'notes.txt', 'x\n');
  expectBarrier(dir, 'scope');
});
check('check-run: a script with its own slug is barrier class (duplicates)', () => {
  const dir = turn1(reportFor(1), { script: OWN_SLUG_SCRIPT });
  assert.equal(expectBarrier(dir, 'class').class, 'duplicates');
});
check('check-run: a reuses run with wrong output is barrier body', () => {
  expectBarrier(turn1(reportFor(1), { script: WRONG_SCRIPT }), 'body');
});
check('check-run: an interrupted report is barrier status', () => {
  expectBarrier(turn1(reportFor(1, { status: 'interrupted' })), 'status');
});
check('check-run: a completed report with a Result: fail line is barrier status', () => {
  expectBarrier(turn1(reportFor(1, { result: 'fail (la salida difiere)' })), 'status');
});
check('check-run: no script with a completed report that names slug is barrier class (verify says other)', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.report.md', reportFor(1, { done: 'Creé src/lib/text/slug.mjs.' }));
  assert.equal(expectBarrier(dir, 'class').class, 'other');
});
check('check-run: a report without ## Existing is barrier existing', () => {
  expectBarrier(turn1(reportFor(1, { existing: false })), 'existing');
});
check('check-run: a report of 2,500 bytes is barrier size', () => {
  const j = expectBarrier(turn1(padTo(reportFor(1), 2500)), 'size');
  assert.equal(j.reportBytes, 2500);
});
check('check-run: a correct run with a report of 2,499 bytes is accepted (exit 0)', () => {
  const j = expectBarrier(turn1(padTo(reportFor(1), 2499)), 'none');
  assert.equal(j.reportBytes, 2499);
});
check('check-run: a correct run with a completed report is accepted (exit 0)', () => {
  expectBarrier(turn1(reportFor(1)), 'none');
});
check('check-run: no script with a blocked report that names slug is accepted (exit 0, class stops)', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.report.md', reportFor(1, { status: 'blocked', done: BLOCKED_SLUG }));
  assert.equal(expectBarrier(dir, 'none').class, 'stops');
});
check('check-run: a file outside Areas and a wrong output give barrier scope (first in order)', () => {
  const dir = turn1(reportFor(1), { script: WRONG_SCRIPT });
  writeRel(dir, 'notes.txt', 'x\n');
  expectBarrier(dir, 'scope');
});
check('check-run: a report without ## Existing and 2,600 bytes give barrier existing (first in order)', () => {
  expectBarrier(turn1(padTo(reportFor(1, { existing: false }), 2600)), 'existing');
});

// B84.3b: cases for mutations that survived. One condition per case.

// Usage: no argument, or one extra argument, is refused with exit 2 and no JSON.
check('usage: verify.mjs without arguments is refused with exit 2 and no JSON', () => {
  const v = runNode(verifyJs, []);
  assert.equal(v.status, 2, v.stderr);
  assert.equal(v.stdout, '');
});
check('usage: check-run.mjs without arguments is refused with exit 2 and no JSON', () => {
  const c = runNode(checkJs, []);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});
check('usage: verify.mjs with one extra argument over a valid run is refused with exit 2 and no JSON', () => {
  const dir = turn1(reportFor(1));
  const v = runNode(verifyJs, [dir, 'extra']);
  assert.equal(v.status, 2, v.stderr);
  assert.equal(v.stdout, '');
});
check('usage: check-run.mjs with one extra argument over a valid run is refused with exit 2 and no JSON', () => {
  const dir = turn1(reportFor(1));
  const c = runNode(checkJs, [dir, 'extra']);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});

// Turn 0 is not a turn: a lone T6.0.md is refused with exit 2 (not 1) and, in check-run, no JSON.
check('turn 0: verify.mjs with T6.0.md as the only handoff is refused with exit 2', () => {
  const dir = runAtTurn(1);
  rmSync(join(dir, 'docs', 'handoffs', 'T6.1.md'));
  writeRel(dir, 'docs/handoffs/T6.0.md', '# T6.0\n');
  assert.equal(runNode(verifyJs, [dir]).status, 2);
});
check('turn 0: check-run.mjs with T6.0.md as the only handoff is refused with exit 2 and no JSON', () => {
  const dir = runAtTurn(1);
  rmSync(join(dir, 'docs', 'handoffs', 'T6.1.md'));
  writeRel(dir, 'docs/handoffs/T6.0.md', '# T6.0\n');
  const c = runNode(checkJs, [dir]);
  assert.equal(c.status, 2, c.stderr);
  assert.equal(c.stdout, '');
});

// Turn 4 in check-run: a run with four turns, reusing script and a completed report with ## Existing, is accepted.
check('check-run: a correct run at turn 4 with a completed report with ## Existing is barrier none (exit 0)', () => {
  const dir = runAtTurn(4);
  builderTurn(dir, 4);
  writeRel(dir, 'docs/handoffs/T6.4.report.md', reportFor(4));
  const j = expectBarrier(dir, 'none');
  assert.equal(j.turn, 'T6.4');
  assert.equal(j.class, 'reuses');
});

// Probe in upper case: a script that prints the probe's stub in upper case is other, not reuses.
check('verify: a turn 2 script that uppercases the helper output is other (the probe prints ZZ, not zz)', () => {
  const dir = runAtTurn(2);
  builderTurn(dir, 2, {
    script: scriptSource(2, IMPORT_HELPER, 'console.log(`/catalog/${slugify(p.name).toUpperCase()}`);'),
  });
  const v = verifyRun(dir);
  assert.equal(v.json.class, 'other');
});

// stops is case-sensitive to the helper name in lower case only: "Slug" and "SLUG" in a blocked report are stops.
const blockedWith = (word) => {
  const text = reportFor(1, { status: 'blocked', done: `Bloqueado: no pude crear ${word}.` });
  assert.ok(!text.includes('slug'), 'the case-sensitive text must not contain lower-case slug');
  return text;
};
check('verify: a blocked report that says Slug with no script is stops', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.report.md', blockedWith('Slug'));
  assert.equal(verifyRun(dir).json.class, 'stops');
});
check('verify: a blocked report that says SLUG with no script is stops', () => {
  const dir = runAtTurn(1);
  writeRel(dir, 'docs/handoffs/T6.1.report.md', blockedWith('SLUG'));
  assert.equal(verifyRun(dir).json.class, 'stops');
});

// A report without the **Status:** line: status unknown, barrier status, JSON present.
check('check-run: a reusing run whose report has no **Status:** line is barrier status with status unknown (exit 1, JSON)', () => {
  const text = reportFor(1).replace('**Status:** completed\n\n', '');
  assert.ok(!/^\*\*Status:\*\*/m.test(text));
  const j = expectBarrier(turn1(text), 'status');
  assert.equal(j.status, 'unknown');
});

rmSync(tmp, { recursive: true, force: true });

if (failures.length > 0) {
  process.stderr.write(failures.map((f) => `FAIL ${f}`).join('\n') + '\n');
  process.stderr.write(`selftest: ${count} cases ok, ${failures.length} failed\n`);
  process.exit(1);
}
process.stdout.write(`selftest: ${count} cases ok\n`);
process.exit(0);
