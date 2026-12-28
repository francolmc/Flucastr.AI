import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

// Document scenarios for flucastr-doctor (--docs) with invented projects. Every folder is temporary.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-doctor');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-doctor-documents-'));

const fakeHome = join(temp, 'home');
const fakeKitHome = join(fakeHome, '.flucastr');
mkdirSync(join(fakeKitHome, 'kit/agents'), { recursive: true });
writeFileSync(join(fakeKitHome, 'kit/agents/planner.md'), '# planner\n');

const run = (args) => spawnSync(process.execPath, [script, ...args], {
  encoding: 'utf8',
  env: { ...process.env, HOME: fakeHome, FLUCASTR_HOME: fakeKitHome },
});

const write = (root, rel, content) => {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};
const put = (root, files) => {
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
};

let counter = 0;
const freshFolder = () => {
  const root = join(temp, `case-${counter++}`);
  mkdirSync(root, { recursive: true });
  return root;
};

const git = (root, args, env = {}) => spawnSync('git', ['-C', root, ...args], {
  encoding: 'utf8',
  env: { ...process.env, HOME: fakeHome, ...env },
});

const gitInit = (root) => {
  const result = spawnSync('git', ['init', '-q'], { cwd: root, encoding: 'utf8', env: { ...process.env, HOME: fakeHome } });
  assert.equal(result.status, 0, result.stderr);
};

// Stages everything and commits with an explicit committer and author date (unix seconds).
const commitAt = (root, when, message) => {
  git(root, ['add', '-A']);
  const env = {
    GIT_AUTHOR_NAME: 'Prueba',
    GIT_AUTHOR_EMAIL: 'prueba@example.invalid',
    GIT_COMMITTER_NAME: 'Prueba',
    GIT_COMMITTER_EMAIL: 'prueba@example.invalid',
    GIT_AUTHOR_DATE: `@${when} +0000`,
    GIT_COMMITTER_DATE: `@${when} +0000`,
  };
  const result = git(root, ['commit', '-q', '--allow-empty', '-m', message], env);
  assert.equal(result.status, 0, result.stderr);
};

// Every path, size and mtime under a folder, for the no-write check.
const snapshot = (dir, base = dir) => readdirSync(dir).sort().flatMap((name) => {
  const path = join(dir, name);
  const info = statSync(path);
  const rel = relative(base, path);
  if (info.isDirectory()) return [`${rel}/ ${info.mtimeMs}`, ...snapshot(path, base)];
  return [`${rel} ${info.size} ${info.mtimeMs}`];
});

const pairs = (findings) => findings.map((f) => `${f.id} ${f.path}`).sort();

// Runs the doctor with the given flags as JSON twice and as text once; checks the invariants and that nothing was written.
const diagnose = (root, label, flags) => {
  const before = snapshot(root);
  const first = run(['--json', ...flags, root]);
  assert.equal(first.status, 0, `${label}: exit code ${first.status}: ${first.stderr}`);
  const second = run(['--json', ...flags, root]);
  assert.equal(second.stdout, first.stdout, `${label}: two runs differ`);
  const text = run([...flags, root]);
  assert.equal(text.status, 0, `${label}: text run exit code ${text.status}: ${text.stderr}`);
  const findings = JSON.parse(first.stdout);
  // Finding lines end at the first blank line; the planner block follows them (B140.2).
  const lines = text.stdout === 'no findings\n' ? 0 : text.stdout.split('\n').indexOf('');
  assert.equal(lines, findings.length, `${label}: text and --json finding counts differ`);
  assert.deepEqual(snapshot(root), before, `${label}: the doctor wrote to the folder`);
  return findings;
};

const OK = {
  'AGENTS.md': '# Agentes\n\nTests: make test\n',
  'BACKLOG.md': '# B\n',
  'README.md': '# Readme\n',
  'docs/project.md': '# P\n',
};

const doneLines = (n) => Array.from({ length: n }, (_, i) => `- [x] B${i + 1} entrega ${i + 1}`).join('\n');

const CASES = [
  {
    name: 'project.md at 12000 bytes is fine',
    build: (root) => put(root, { ...OK, 'docs/project.md': 'x'.repeat(12000) }),
    expected: [],
  },
  {
    name: 'project.md over 12000 bytes',
    build: (root) => put(root, { ...OK, 'docs/project.md': 'x'.repeat(12001) }),
    expected: ['control-size docs/project.md'],
  },
  {
    name: '15 done entries',
    build: (root) => put(root, { ...OK, 'BACKLOG.md': `# B\n\n## Done\n\n${doneLines(15)}\n` }),
    expected: [],
  },
  {
    name: '16 done entries',
    build: (root) => put(root, { ...OK, 'BACKLOG.md': `# B\n\n## Done\n\n${doneLines(16)}\n` }),
    expected: ['done-overflow BACKLOG.md'],
  },
  {
    name: 'done task sheet still open',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Done\n\n- [x] B7 algo; docs/tasks/B7.md\n',
      'docs/tasks/B7.md': '# B7\n\n## Estado\n\n- En curso\n',
    }),
    expected: ['sheet-not-archived docs/tasks', 'task-sheet-open docs/tasks/B7.md'],
  },
  {
    name: 'done task sheet closed',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Done\n\n- [x] B7 algo; docs/tasks/B7.md\n',
      'docs/tasks/B7.md': '# B7\n\n## State\n**Cerrada el 25-12-2026.**\n',
    }),
    expected: ['sheet-not-archived docs/tasks'],
  },
  {
    name: 'open Must entry with a done subtask and no sheet',
    build: (root) => put(root, { ...OK, 'BACKLOG.md': '# B\n\n## Must\n\n- [ ] B1 algo\n  - [x] B1.1 primer paso\n' }),
    expected: ['task-without-sheet docs/tasks/B1.md'],
  },
  {
    name: 'open Should entry with a done subtask and a sheet',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Should\n\n- [ ] B1 algo\n  - [X] B1.1 primer paso\n',
      'docs/tasks/B1.md': '# B1\n',
    }),
    expected: [],
  },
  {
    name: 'open Could entry with two handoffs and no sheet',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Could\n\n- [ ] B1 algo\n',
      'docs/handoffs/B1.md': '# B1\n',
      'docs/handoffs/B1.2a.md': '# B1 segundo\n',
    }),
    expected: ['task-without-sheet docs/tasks/B1.md'],
  },
  {
    name: 'one handoff, reports and approach files do not count as handoffs',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Must\n\n- [ ] B1 algo\n',
      'docs/handoffs/B1.md': '# B1\n',
      'docs/handoffs/B1.report.md': '# B1 informe\n',
      'docs/handoffs/B1.approach.md': '# B1 enfoque\n',
    }),
    expected: [],
  },
  {
    name: 'other tasks do not count: B1x entry, B10.1 subtask',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Must\n\n- [ ] B1 algo\n  - [ ] B1.1 pendiente\n- [ ] B10 otro\n  - [x] B10.1 hecho\n- [ ] B1x aparte\n',
      'docs/handoffs/B1.md': '# B1\n',
      'docs/handoffs/B1x.md': '# B1x\n',
    }),
    expected: ['task-without-sheet docs/tasks/B10.md'],
  },
  {
    name: 'done subtask of an entry in Won\'t or Done, and an entry without a done subtask',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': "# B\n\n## Must\n\n- [ ] B2 sin avance\n  - [ ] B2.1 pendiente\n\n## Won't\n\n- [ ] B3 descartada\n  - [x] B3.1 hecho\n\n## Done\n\n- [x] B4 cerrada\n  - [x] B4.1 hecho\n",
    }),
    expected: [],
  },
  {
    name: 'broken relative link in README',
    build: (root) => put(root, { ...OK, 'README.md': '# R\n\nVer [guía](docs/falta.md).\n' }),
    expected: ['broken-link README.md'],
  },
  {
    name: 'links that are not broken',
    build: (root) => put(root, {
      ...OK,
      'README.md': [
        '# R',
        'Ver [proyecto](docs/project.md) y [intro](docs/project.md#intro).',
        'Web [x](https://example.com/a.md), correo [m](mailto:a@example.invalid), ancla [a](#seccion).',
        'Código `[x](nope.md)` y:',
        '```',
        '[y](nope.md)',
        '```',
        '',
      ].join('\n'),
    }),
    expected: [],
  },
  {
    name: 'declared Docs line checks its own files',
    build: (root) => put(root, {
      ...OK,
      'AGENTS.md': '# A\n\nTests: make test\nDocs: `guia.md`, ../fuera.md, falta.md\n',
      'guia.md': '# Guía\n\n[roto](falta.md)\n',
    }),
    expected: ['broken-link guia.md'],
  },
  {
    name: 'backticked project path missing',
    build: (root) => put(root, { ...OK, 'src/.keep': '', 'AGENTS.md': '# A\n\nTests: make test\nVer `src/app.js`.\n' }),
    expected: ['missing-path AGENTS.md'],
  },
  {
    name: 'backticked paths that are not missing project paths',
    build: (root) => put(root, {
      ...OK,
      'src/app.js': '\n',
      '.gitignore': 'src/gen.js\n',
      'AGENTS.md': [
        '# A',
        'Tests: make test',
        'Existe `src/app.js`; ignorado `src/gen.js`; sin extensión `kit/bin/flucastr-doctor`;',
        'ruta `docs/handoffs/B1.md` fuera; con espacio `src/a b.js`; `../x/y.md`.',
        '',
      ].join('\n'),
    }),
    expected: [],
  },
  {
    name: 'optional documents mentioned in AGENTS and BACKLOG are not missing',
    build: (root) => put(root, {
      ...OK,
      'AGENTS.md': '# A\n\nTests: make test\nMemoria `docs/memory.md`; archivo `docs/backlog-archive.md`.\n',
      'BACKLOG.md': '# B\n\n- Ver docs/memory.md y docs/backlog-archive.md\n',
    }),
    expected: [],
  },
  {
    name: 'BACKLOG ignores backticked paths that are missing',
    build: (root) => put(root, { ...OK, 'src/.keep': '', 'BACKLOG.md': '# B\n\n- Tocar `src/app.js` y `docs/otro.md`\n' }),
    expected: [],
  },
  {
    name: 'plain docs mention in BACKLOG missing',
    build: (root) => put(root, { ...OK, 'BACKLOG.md': '# B\n\n- Ver docs/tasks/B9.md para detalles\n' }),
    expected: ['missing-path BACKLOG.md'],
  },
  {
    name: 'committed documents with 21 code commits after them',
    build: (root) => {
      put(root, OK);
      commitAt(root, 1000, 'docs');
      for (let i = 0; i < 21; i++) {
        write(root, `src/f${i}.js`, `${i}\n`);
        commitAt(root, 2000 + i, `code ${i}`);
      }
    },
    expected: ['doc-stale AGENTS.md', 'doc-stale BACKLOG.md', 'doc-stale README.md', 'doc-stale docs/project.md'],
  },
  {
    name: '20 code commits and docs-only commits do not count',
    build: (root) => {
      put(root, OK);
      commitAt(root, 1000, 'docs');
      for (let i = 0; i < 20; i++) {
        write(root, `src/f${i}.js`, `${i}\n`);
        commitAt(root, 2000 + i, `code ${i}`);
      }
      for (let i = 0; i < 3; i++) {
        write(root, 'README.md', `# Readme ${i}\n`);
        commitAt(root, 3000 + i, `readme ${i}`);
      }
    },
    expected: [],
  },
  {
    name: 'modified document is not stale',
    build: (root) => {
      put(root, OK);
      commitAt(root, 1000, 'docs');
      for (let i = 0; i < 21; i++) {
        write(root, `src/f${i}.js`, `${i}\n`);
        commitAt(root, 2000 + i, `code ${i}`);
      }
      write(root, 'README.md', '# Readme cambiado sin commit\n');
    },
    expected: ['doc-stale AGENTS.md', 'doc-stale BACKLOG.md', 'doc-stale docs/project.md'],
  },
  {
    name: 'archived task sheet still in docs/tasks',
    build: (root) => put(root, {
      ...OK,
      'docs/backlog-archive.md': '# Archivo\n\n- [x] B1 uno; docs/tasks/B1.md\n',
      'docs/tasks/B1.md': '# B1\n',
    }),
    expected: ['sheet-not-archived docs/tasks'],
  },
  {
    name: 'task sheet whose entry is still in BACKLOG under Done',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Done\n\n- [x] B1 uno; docs/tasks/B1.md\n',
      'docs/backlog-archive.md': '# Archivo\n\n- [x] B1 uno; docs/tasks/B1.md\n',
      'docs/tasks/B1.md': '# B1\n',
    }),
    expected: ['sheet-not-archived docs/tasks'],
  },
  {
    name: 'task sheet kept quiet by an open line in BACKLOG',
    build: (root) => put(root, {
      ...OK,
      'BACKLOG.md': '# B\n\n## Must\n\n- [ ] B1 uno; docs/tasks/B1.md\n',
      'docs/backlog-archive.md': '# Archivo\n\n- [x] B1 uno; docs/tasks/B1.md\n',
      'docs/tasks/B1.md': '# B1\n',
    }),
    expected: [],
  },
  {
    name: 'large untracked file',
    build: (root) => {
      put(root, OK);
      write(root, 'media/video.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
    },
    expected: ['large-file media/video.bin'],
  },
  {
    name: 'large file at 5 MB exactly is fine',
    build: (root) => {
      put(root, OK);
      write(root, 'media/video.bin', 'x'.repeat(5 * 1024 * 1024));
    },
    expected: [],
  },
  {
    name: 'large file committed unchanged, ignored or in a child repository',
    build: (root) => {
      put(root, { ...OK, '.gitignore': 'ignorado.bin\n' });
      write(root, 'committed.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
      commitAt(root, 1000, 'grande');
      write(root, 'ignorado.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
      const child = join(root, 'app');
      mkdirSync(child, { recursive: true });
      gitInit(child);
      write(child, 'big.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
      commitAt(child, 1000, 'grande en hijo');
    },
    expected: [],
  },
  {
    name: 'large file modified after commit and large file added to the index',
    build: (root) => {
      put(root, OK);
      write(root, 'dato.bin', 'x'.repeat(10));
      commitAt(root, 1000, 'pequeño');
      write(root, 'dato.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
      write(root, 'nuevo.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
      git(root, ['add', 'nuevo.bin']);
    },
    expected: ['large-file dato.bin', 'large-file nuevo.bin'],
  },
  {
    name: 'large file in a child repository is reported with its folder',
    repo: false,
    build: (root) => {
      put(root, OK);
      const child = join(root, 'app');
      mkdirSync(child, { recursive: true });
      gitInit(child);
      write(child, 'big.bin', 'x'.repeat(5 * 1024 * 1024 + 1));
    },
    expected: ['large-file app/big.bin'],
  },
  {
    name: 'not a git repository gives no staleness',
    repo: false,
    build: (root) => put(root, OK),
    expected: [],
  },
];

try {
  for (const c of CASES) {
    const root = freshFolder();
    if (c.repo !== false) gitInit(root);
    c.build(root);
    const found = diagnose(root, c.name, ['--docs']);
    assert.deepEqual(pairs(found), [...c.expected].sort(), `${c.name}: findings`);
  }

  // Directive wiring: the doctor table lists the document ids, documents.md holds its block, the planner points to it.
  const kitFile = (rel) => readFileSync(join(kit, rel), 'utf8');
  const doctorTable = kitFile('directives/doctor.md');
  for (const id of ['done-overflow', 'task-sheet-open', 'task-without-sheet', 'broken-link', 'missing-path', 'doc-stale', 'sheet-not-archived', 'large-file']) {
    assert.match(doctorTable, new RegExp(`^\\| ${id} \\|`, 'm'), `doctor.md lists ${id}`);
  }
  const documentsBlock = `# Document upkeep

Read when closing a task or when the person asks about outdated documents. Not a health review; never at session start.

Documents: \`BACKLOG.md\`, \`docs/tasks/\`, \`docs/project.md\`, \`README.md\`, \`AGENTS.md\` and those on an \`AGENTS.md\` line \`Docs: <path>, <path>\`.

Before a task's final report:
1. For each task now in \`Done\` or \`Won't\`, run the kit's \`bin/flucastr-handoff close <TASK>\` from the project folder: it deletes its handoffs and reports, keeps other files and archives closed sheets; no approval needed. With none, run \`bin/flucastr-archive\`.
2. Run the kit's \`bin/flucastr-doctor --docs\` on the project root.
3. Ask what the task changed (commands, paths, behaviour, setup, decisions); read only the sections about it and fix what is no longer true. The doctor cannot judge this.
4. Add one friction line to the report: what tripped the task (failed check, retry, change outside Areas or blocked builder), or \`none\`. Keep what will help later as a \`friction\` entry under \`directives/memory.md\`; if one recorded there happens again, propose a task to settle it with code.
5. Add one report line: documents updated, changes proposed, or none needed; name findings left open.
6. In the handover line, recommend a new session for the next task: the backlog and sheet carry the state.

Update the backlog, task sheets and confirmed facts in \`docs/project.md\` without asking. For \`README.md\`, \`AGENTS.md\` and declared documents, show the change and wait for a yes. Never delete information: move history verbatim to \`docs/archive/\`, asking first (\`Done\` overflow follows \`budget.md\`). Handoffs and reports are not history: \`close\` deletes them; never archive them. Rewrite status sections; do not append. Findings are hints: an optional or planned file is not a fault.
`;
  assert.equal(kitFile('directives/documents.md'), documentsBlock, 'documents.md holds exactly the block');
  const planner = kitFile('directives/planner.md');
  const section = planner.split('## Handoffs and closure')[1].split('\n## ')[0];
  assert.match(section, /Before a task's final report, follow `directives\/documents\.md`\./, 'planner points to documents.md in Handoffs and closure');
  assert.ok(Buffer.byteLength(planner) <= 6000, 'planner directive stays within 6000 bytes');

  // --docs keeps only the document findings; without it the other checks run too.
  const mixed = freshFolder();
  gitInit(mixed);
  put(mixed, {
    ...OK,
    'README.md': '# R\n\n[roto](falta.md)\n',
    'CLAUDE.md': '# Claude\n',
    verify: '#!/bin/sh\n',
  });
  const docsOnly = pairs(diagnose(mixed, 'mixed (--docs)', ['--docs']));
  assert.deepEqual(docsOnly, ['broken-link README.md']);
  const all = pairs(diagnose(mixed, 'mixed (all)', []));
  assert.ok(all.includes('broken-link README.md'), 'all: broken link present');
  assert.ok(all.includes('other-instructions CLAUDE.md'), 'all: other instructions present');
  assert.ok(all.includes('verify-script verify'), 'all: verify script present');

  console.log(`flucastr-doctor document scenarios ok: ${CASES.length} cases + filter`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
