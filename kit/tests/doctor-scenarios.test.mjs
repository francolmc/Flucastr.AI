import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

// End-to-end scenarios for flucastr-doctor with invented projects. Every folder is temporary.
const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-doctor');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-doctor-scenarios-'));

// Simulated installed kit, reached through a temporary HOME and FLUCASTR_HOME.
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

const gitInit = (root) => {
  const result = spawnSync('git', ['init', '-q'], { cwd: root, encoding: 'utf8' });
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

// Pairs "id path" sorted, as the table in docs/tasks/B86.md expresses them.
const pairs = (findings) => findings.map((f) => `${f.id} ${f.path}`).sort();

// The three control documents in their OK form.
const OK = {
  'AGENTS.md': '# Agentes\n\nTests: make test\n',
  'BACKLOG.md': '# B\n',
  'docs/project.md': '# P\n',
};

// Runs the doctor as JSON twice and as text once; checks the invariants and that nothing was written.
const diagnose = (root, label) => {
  const before = snapshot(root);
  const first = run(['--json', root]);
  assert.equal(first.status, 0, `${label}: exit code ${first.status}: ${first.stderr}`);
  const second = run(['--json', root]);
  assert.equal(second.stdout, first.stdout, `${label}: two runs differ`);
  const text = run([root]);
  assert.equal(text.status, 0, `${label}: text run exit code ${text.status}: ${text.stderr}`);
  const findings = JSON.parse(first.stdout);
  // Finding lines end at the first blank line; the planner block follows them (B140.2).
  const lines = text.stdout === 'no findings\n' ? 0 : text.stdout.split('\n').indexOf('');
  assert.equal(lines, findings.length, `${label}: text and --json finding counts differ`);
  assert.deepEqual(snapshot(root), before, `${label}: the doctor wrote to the folder`);
  return findings;
};

const SCENARIOS = [
  {
    name: 'js sin kit',
    build: (root) => put(root, {
      'package.json': '{}\n',
      'src/index.js': '\n',
      'node_modules/x/i.js': '\n',
    }),
    expected: [
      'cache-unignored node_modules',
      'control-missing AGENTS.md',
      'control-missing BACKLOG.md',
      'control-missing docs/project.md',
    ],
    fix: (root) => {
      put(root, OK);
      write(root, '.gitignore', 'node_modules/\n');
    },
    after: [],
  },
  {
    name: 'python sin kit',
    build: (root) => put(root, {
      'pyproject.toml': '[project]\n',
      'app/m.py': '\n',
      '__pycache__/m.pyc': 'x',
      '.venv/lib/a': 'x',
      '.gitignore': '.venv/\n',
    }),
    expected: [
      'cache-unignored __pycache__',
      'control-missing AGENTS.md',
      'control-missing BACKLOG.md',
      'control-missing docs/project.md',
    ],
    fix: (root) => {
      put(root, OK);
      write(root, '.gitignore', '.venv/\n__pycache__/\n');
    },
    after: [],
  },
  {
    name: 'v1',
    build: (root) => {
      put(root, {
        ...OK,
        'old/a.md': '# a\n',
        'old/b.md': '# b\n',
        'changes/plan1/plan.md': '# plan\n',
        verify: '#!/bin/sh\n',
      });
      chmodSync(join(root, 'verify'), 0o755);
    },
    expected: ['legacy-dir changes', 'legacy-dir old', 'verify-script verify'],
    fix: (root) => {
      mkdirSync(join(root, 'docs/archive'), { recursive: true });
      renameSync(join(root, 'old'), join(root, 'docs/archive/old'));
      renameSync(join(root, 'changes'), join(root, 'docs/archive/changes'));
    },
    after: ['verify-script verify'],
  },
  {
    name: 'v2',
    build: (root) => {
      put(root, {
        'AGENTS.md': '# A\n\nRegla: ejemplo.\n',
        'BACKLOG.md': '# Backlog\n' + 'x'.repeat(6195),
        'docs/project.md': '# P\n',
        'docs/proyecto.md': '# P\n',
        'docs/handoffs/B1.md': '# B1\n',
        'CLAUDE.md': '# Claude\n',
        '.flucastr/lock.json': '{"version":"4cc3fe3","entradas":{}}\n',
        'hooks/ok.sh': '\n',
        '.claude/settings.local.json': JSON.stringify({
          hooks: {
            PreToolUse: [{
              hooks: [
                { type: 'command', command: "node '/nope/gone-hook.mjs' x" },
                { type: 'command', command: `sh "${join(root, 'hooks/ok.sh')}"` },
              ],
            }],
          },
        }),
      });
    },
    expected: [
      'control-size BACKLOG.md',
      'duplicate-docs docs',
      'handoffs-versioned docs/handoffs',
      'other-instructions CLAUDE.md',
      'stale-hook .claude/settings.local.json',
      'tests-line AGENTS.md',
      'v2-lock .flucastr/lock.json',
    ],
    fix: (root) => {
      write(root, 'BACKLOG.md', '# Backlog\n');
      write(root, 'AGENTS.md', '# A\n\nRegla: ejemplo.\nTests: make test\n');
      write(root, '.claude/settings.local.json', JSON.stringify({
        hooks: {
          PreToolUse: [{ hooks: [{ type: 'command', command: `sh "${join(root, 'hooks/ok.sh')}"` }] }],
        },
      }));
      write(root, '.gitignore', '/docs/handoffs/\n');
      rmSync(join(root, '.flucastr/lock.json'));
    },
    after: ['other-instructions CLAUDE.md', 'duplicate-docs docs'],
  },
  {
    name: 'v3 parcial',
    build: (root) => put(root, {
      'AGENTS.md': 'Tests: make test\n',
      'BACKLOG.md': '# B\n',
    }),
    expected: ['control-missing docs/project.md'],
    fix: (root) => write(root, 'docs/project.md', '# P\n'),
    after: [],
  },
  {
    name: 'v3 limpio',
    build: (root) => put(root, {
      ...OK,
      '.gitignore': '/docs/handoffs/\n',
      'docs/handoffs/B1.md': '# B1\n',
    }),
    expected: [],
    fix: null,
    after: [],
  },
  {
    name: 'otras herramientas',
    build: (root) => put(root, {
      'CLAUDE.md': '# Claude\n',
      '.cursorrules': 'x\n',
      '.github/copilot-instructions.md': 'x\n',
    }),
    expected: [
      'control-missing AGENTS.md',
      'control-missing BACKLOG.md',
      'control-missing docs/project.md',
      'other-instructions .cursorrules',
      'other-instructions .github/copilot-instructions.md',
      'other-instructions CLAUDE.md',
    ],
    fix: (root) => put(root, OK),
    after: [
      'other-instructions .cursorrules',
      'other-instructions .github/copilot-instructions.md',
      'other-instructions CLAUDE.md',
    ],
  },
  {
    name: 'workspace',
    repo: false,
    build: (root) => {
      put(root, OK);
      for (const child of ['api', 'web']) {
        mkdirSync(join(root, child), { recursive: true });
        gitInit(join(root, child));
      }
    },
    expected: ['workspace-children .'],
    fix: null,
    after: ['workspace-children .'],
  },
  {
    name: 'carpeta vacía',
    repo: false,
    build: () => {},
    expected: [
      'control-missing AGENTS.md',
      'control-missing BACKLOG.md',
      'control-missing docs/project.md',
      'no-git .',
    ],
    fix: null,
    // The table gives no Queda for this row when nothing is applied ("—"), so the second pass is not run.
    after: null,
  },
];

try {
  for (const sc of SCENARIOS) {
    const root = freshFolder();
    sc.build(root);
    if (sc.repo !== false) gitInit(root);

    const found = diagnose(root, `${sc.name} (inicial)`);
    assert.deepEqual(pairs(found), [...sc.expected].sort(), `${sc.name}: hallazgos iniciales`);

    if (sc.after !== null) {
      sc.fix?.(root);
      const after = diagnose(root, `${sc.name} (tras el arreglo)`);
      assert.deepEqual(pairs(after), [...sc.after].sort(), `${sc.name}: hallazgos tras el arreglo`);
    }
  }
  // B140.2: a project with planner-facing findings gets one instruction per id, and the fixes clear every action to carry out.
  {
    const root = freshFolder();
    put(root, {
      'AGENTS.md': '# Agentes\n\nReglas.\n',
      'BACKLOG.md': '# B\n',
      'docs/project.md': '# P\n' + 'x'.repeat(12001),
      'old/a.md': '# a\n',
      '.flucastr/lock.json': '{"version":"4cc3fe3"}\n',
      '.cache/data': 'x\n',
      '.claude/settings.local.json': JSON.stringify({
        hooks: { PreToolUse: [{ hooks: [{ type: 'command', command: "node '/nope/gone-hook.mjs' x" }] }] },
      }),
    });
    gitInit(root);
    const found = diagnose(root, 'plan (inicial)');
    const expectedIds = ['cache-unignored', 'control-size', 'legacy-dir', 'stale-hook', 'tests-line', 'v2-lock'];
    assert.deepEqual([...new Set(found.map((f) => f.id))].sort(), expectedIds, 'plan: hallazgos iniciales');
    const out = run([root]).stdout.split('\n');
    for (const id of expectedIds) {
      assert.equal(out.filter((line) => line.startsWith(`${id}: `)).length, 1, `plan: instruction for ${id}`);
    }
    assert.ok(out.includes('Steps:'), 'plan: Steps block');

    write(root, '.claude/settings.local.json', JSON.stringify({ hooks: { PreToolUse: [] } }));
    write(root, 'AGENTS.md', '# Agentes\n\nReglas.\nTests: node --test\n');
    rmSync(join(root, '.flucastr/lock.json'));
    mkdirSync(join(root, 'docs/archive'), { recursive: true });
    renameSync(join(root, 'old'), join(root, 'docs/archive/old'));
    write(root, '.gitignore', '.cache/\n');
    write(root, 'docs/project.md', '# P\n');
    const after = diagnose(root, 'plan (tras el arreglo)');
    const pending = after.filter((f) => ['corregir', 'mover', 'crear'].includes(f.action));
    assert.deepEqual(pending, [], 'plan: no finding left to carry out after the fixes');
  }

  console.log(`flucastr-doctor scenarios ok: ${SCENARIOS.length} scenarios`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
