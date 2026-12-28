import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-doctor');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-doctor-'));

// Every run gets a temporary HOME and kit home with a simulated installed kit.
const fakeHome = join(temp, 'home');
const fakeKitHome = join(fakeHome, '.flucastr');
mkdirSync(join(fakeKitHome, 'kit/agents'), { recursive: true });
writeFileSync(join(fakeKitHome, 'kit/agents/planner.md'), '# planner\n');

const run = (args, env = {}) => spawnSync(process.execPath, [script, ...args], {
  encoding: 'utf8',
  env: { ...process.env, HOME: fakeHome, FLUCASTR_HOME: fakeKitHome, ...env },
});

const write = (root, rel, content) => {
  const path = join(root, rel);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
};

// Fresh folder under the temporary root, so cases never share state.
let counter = 0;
const plain = (files) => {
  const root = join(temp, `case-${counter++}`);
  mkdirSync(root, { recursive: true });
  for (const [rel, content] of Object.entries(files)) write(root, rel, content);
  return root;
};

const ids = (findings) => findings.map((f) => f.id).sort();
const jsonRun = (root) => {
  const result = run(['--json', root]);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
};

// A project that is a git repository (git init), created from the same fixtures.
const gitInit = (root) => {
  const result = spawnSync('git', ['init', '-q'], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
};
const repo = (files) => {
  const root = plain(files);
  gitInit(root);
  return root;
};
// Fixtures are git repositories unless a case asks for `plain`.
const project = repo;
const findingsOf = (root, id) => jsonRun(root).filter((f) => f.id === id);

const CONTROL = {
  'AGENTS.md': '# Project\n\nTests: node --test\n',
  'BACKLOG.md': '# Backlog\n',
  'docs/project.md': '# Project\n',
};

// Snapshot of every path, size and mtime under a folder, for the no-write check.
const snapshot = (dir, base = dir) => readdirSync(dir).sort().flatMap((name) => {
  const path = join(dir, name);
  const info = statSync(path);
  const rel = relative(base, path);
  if (info.isDirectory()) return [`${rel}/ ${info.mtimeMs}`, ...snapshot(path, base)];
  return [`${rel} ${info.size} ${info.mtimeMs}`];
});

try {
  // Empty folder: the three control documents are missing.
  {
    const root = project({});
    const findings = jsonRun(root);
    assert.deepEqual(ids(findings), ['control-missing', 'control-missing', 'control-missing']);
    assert.deepEqual(findings.map((f) => f.path).sort(), ['AGENTS.md', 'BACKLOG.md', 'docs/project.md']);
    for (const f of findings) {
      assert.equal(f.severity, 'alta');
      assert.equal(f.action, 'crear');
    }
    const text = run([root]);
    assert.equal(text.status, 0, text.stderr);
    // Finding lines come first, then a blank line and the planner block (B140.2).
    const out = text.stdout.split('\n');
    assert.equal(out.indexOf(''), 3, 'expected 3 finding lines before the first blank line');
    assert.match(text.stdout, /^alta control-missing AGENTS\.md: .+ -> crear$/m);
    assert.match(text.stdout, /^What to do \(planner\): carry these out yourself; they are not a report for the person\.$/m);
    assert.ok(text.stdout.includes(`Read first: ${join(kit, 'directives/health.md')} and ${join(kit, 'directives/doctor.md')}\n`));
    // One instruction line per distinct id, although three findings share control-missing.
    assert.equal(out.filter((line) => line.startsWith('control-missing: ')).length, 1);
    assert.ok(out.includes('Steps:'));
    // The steps themselves are printed, not only their heading.
    assert.match(text.stdout, /^1\. Check the findings\./m);
    assert.match(text.stdout, /^4\. Run the doctor again/m);
    // --docs is used when closing a task: finding lines only.
    assert.equal(run(['--docs', root]).stdout.trimEnd().split('\n').length, 3);
  }

  // A table row shared by several ids gives each of them its instruction.
  {
    const root = project({ ...CONTROL, 'CLAUDE.md': '# Other\n' });
    assert.match(run([root]).stdout, /^other-instructions: Map each useful rule/m);
  }

  // Clean project: three documents, Tests line, limits respected, a hook whose file exists.
  {
    const hook = join(temp, 'existing-hook.mjs');
    writeFileSync(hook, '');
    const root = repo({
      ...CONTROL,
      '.claude/settings.json': JSON.stringify({
        hooks: { PreToolUse: [{ hooks: [{ type: 'command', command: `node "${hook}"` }] }] },
      }),
    });
    assert.deepEqual(jsonRun(root), []);
    const text = run([root]);
    assert.equal(text.status, 0, text.stderr);
    assert.equal(text.stdout, 'no findings\n');
  }

  // Limits: exactly at the limit is fine; one byte over is a finding.
  {
    const atLimit = project({
      ...CONTROL,
      'BACKLOG.md': 'x'.repeat(6144),
      'AGENTS.md': 'Tests: node\n' + 'x'.repeat(3000 - 'Tests: node\n'.length),
    });
    assert.deepEqual(jsonRun(atLimit), []);
    const over = project({
      ...CONTROL,
      'BACKLOG.md': 'x'.repeat(6145),
      'AGENTS.md': 'Tests: node\n' + 'x'.repeat(3001 - 'Tests: node\n'.length),
    });
    const findings = jsonRun(over);
    assert.deepEqual(ids(findings), ['control-size', 'control-size']);
    for (const f of findings) {
      assert.equal(f.severity, 'media');
      assert.equal(f.action, 'corregir');
    }
    assert.deepEqual(findings.map((f) => f.path).sort(), ['AGENTS.md', 'BACKLOG.md']);
  }

  // Tests line: missing is flagged; "- Pruebas:" in any case is accepted.
  {
    const missing = project({ ...CONTROL, 'AGENTS.md': '# Project\n\nNo test line here.\n' });
    assert.deepEqual(ids(jsonRun(missing)), ['tests-line']);
    const accepted = project({ ...CONTROL, 'AGENTS.md': '# Project\n\n- pruebas: npm test\n' });
    assert.deepEqual(jsonRun(accepted), []);
  }

  // v2 project: lock file with a version, a stale hook and CLAUDE.md.
  {
    const root = project({
      ...CONTROL,
      '.flucastr/lock.json': JSON.stringify({ version: 2 }),
      'CLAUDE.md': '# old\n',
      '.claude/settings.json': JSON.stringify({
        hooks: { Stop: [{ hooks: [{ type: 'command', command: "'/nonexistent/old/hook.sh' --x" }] }] },
      }),
    });
    const findings = jsonRun(root);
    assert.deepEqual(ids(findings), ['other-instructions', 'stale-hook', 'v2-lock']);
    const lock = findings.find((f) => f.id === 'v2-lock');
    assert.equal(lock.severity, 'media');
    assert.match(lock.evidence, /"version":2|version 2/);
    const stale = findings.find((f) => f.id === 'stale-hook');
    // B141.4: the planner must not treat the removal as a security question of its own.
    assert.ok(readFileSync(new URL('../directives/doctor.md', import.meta.url), 'utf8').includes('takes no protection away: put it in the single plan; never ask apart or leave the task blocked on it.'), 'stale-hook says removal loses no protection');
    assert.equal(stale.severity, 'alta');
    assert.equal(stale.path, '.claude/settings.json');
    assert.match(stale.evidence, /Stop/);
    assert.match(stale.evidence, /\/nonexistent\/old\/hook\.sh/);
    assert.equal(findings.find((f) => f.id === 'other-instructions').path, 'CLAUDE.md');
  }

  // Same missing hook path twice in one file gives one finding.
  {
    const root = project({
      ...CONTROL,
      '.claude/settings.json': JSON.stringify({
        hooks: {
          A: [{ hooks: [{ command: '/gone/a.py' }] }],
          B: [{ hooks: [{ command: '/gone/a.py' }] }],
        },
      }),
    });
    assert.deepEqual(ids(jsonRun(root)), ['stale-hook']);
  }

  // Invalid JSON in a settings file is reported, not fatal.
  {
    const root = project({ ...CONTROL, '.claude/settings.local.json': '{ not json' });
    const findings = jsonRun(root);
    assert.deepEqual(ids(findings), ['settings-unreadable']);
    assert.equal(findings[0].severity, 'info');
    assert.equal(findings[0].action, 'informar');
    assert.equal(findings[0].path, '.claude/settings.local.json');
  }

  // Invalid usage and missing folder exit 2.
  {
    assert.equal(run(['--bogus']).status, 2);
    assert.equal(run(['one', 'two']).status, 2);
    assert.equal(run([join(temp, 'does-not-exist')]).status, 2);
  }

  // --json output parses as an array of objects with the five fields.
  {
    const root = project({});
    const findings = jsonRun(root);
    assert.ok(Array.isArray(findings));
    for (const f of findings) {
      assert.deepEqual(Object.keys(f).sort(), ['action', 'evidence', 'id', 'path', 'severity']);
    }
  }

  // No writes, and an unreadable .env does not make the run fail.
  {
    const root = project({
      ...CONTROL,
      '.flucastr/lock.json': JSON.stringify({ version: 2 }),
      'CLAUDE.md': '# old\n',
      '.claude/settings.json': '{ broken',
      '.env': 'SECRET=1\n',
    });
    chmodSync(join(root, '.env'), 0o000);
    const before = snapshot(root);
    const result = run(['--json', root]);
    const after = snapshot(root);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(after, before);
    assert.equal(existsSync(join(root, 'docs/handoffs')), false);
    chmodSync(join(root, '.env'), 0o600);
  }
  // Severity and action of the remaining checks, every other-tool file, and each hook-path form.
  {
    const files = { ...CONTROL, 'AGENTS.md': '# P\n', 'CLAUDE.md': '', 'GEMINI.md': '', '.cursorrules': '', '.github/copilot-instructions.md': '', '.flucastr/lock.json': '{oops' };
    const findings = jsonRun(project(files));
    const pick = (id) => findings.filter((f) => f.id === id).map((f) => [f.path, f.severity, f.action]);
    assert.deepEqual(pick('tests-line'), [['AGENTS.md', 'baja', 'corregir']]);
    assert.deepEqual(pick('other-instructions').sort(), ['.cursorrules', '.github/copilot-instructions.md', 'CLAUDE.md', 'GEMINI.md'].map((p) => [p, 'info', 'informar']));
    assert.ok(findings.find((f) => f.id === 'v2-lock').evidence.includes('not valid JSON'));
    const command = `node '/nope/a.cjs' && /nope/b.sh x && "/nope/c.py" /nope/d.cjs`;
    const settings = JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ command }] }], Notice: {} } });
    const stale = jsonRun(project({ ...CONTROL, '.claude/settings.json': settings })).filter((f) => f.id === 'stale-hook');
    assert.equal(stale.length, 4);
    for (const f of stale) assert.deepEqual([f.severity, f.action], ['alta', 'corregir']);
  }
  // Structure checks (B86.2). Each block builds its own folders.

  // legacy-dir: candidates with file counts; links and node_modules are not counted or followed.
  {
    const root = project({
      'old/a.txt': 'x',
      'old/sub/b.txt': 'x',
      'old/node_modules/dep/c.js': 'x',
      'docs/legacy/n.md': 'x',
    });
    const linkTarget = join(temp, 'link-target');
    mkdirSync(linkTarget, { recursive: true });
    writeFileSync(join(linkTarget, 'x.txt'), 'x');
    symlinkSync(linkTarget, join(root, 'changes'));
    const findings = findingsOf(root, 'legacy-dir');
    assert.deepEqual(findings.map((f) => [f.path, f.severity, f.action]), [
      ['old', 'media', 'mover'],
      ['docs/legacy', 'media', 'mover'],
    ]);
    assert.equal(findings[0].evidence, '2 files; suggested destination docs/archive/old');
    assert.equal(findings[1].evidence, '1 files; suggested destination docs/archive/legacy; top-level docs: n.md');
  }

  // handoffs-versioned: a versioned handoff is flagged; ignored, empty, or outside a repo is not.
  {
    const versioned = repo({ 'docs/handoffs/B1.md': 'x' });
    assert.deepEqual(findingsOf(versioned, 'handoffs-versioned').map((f) => [f.path, f.severity, f.action]), [
      ['docs/handoffs', 'baja', 'informar'],
    ]);
    assert.deepEqual(findingsOf(repo({ '.gitignore': 'docs/handoffs/\n', 'docs/handoffs/B1.md': 'x' }), 'handoffs-versioned'), []);
    const empty = project({});
    mkdirSync(join(empty, 'docs/handoffs'), { recursive: true });
    gitInit(empty);
    assert.deepEqual(findingsOf(empty, 'handoffs-versioned'), []);
    assert.deepEqual(findingsOf(plain({ 'docs/handoffs/B1.md': 'x' }), 'handoffs-versioned'), []);
  }

  // cache-unignored: unignored cache folders in a repo are flagged, one each; ignored ones are not.
  {
    const files = { 'node_modules/pkg/index.js': 'x', '.venv/bin/x': 'x', '.cache/x': 'x' };
    const findings = findingsOf(repo(files), 'cache-unignored');
    assert.deepEqual(findings.map((f) => [f.path, f.severity, f.action]), [
      ['node_modules', 'media', 'corregir'],
      ['.venv', 'media', 'corregir'],
      ['.cache', 'media', 'corregir'],
    ]);
    assert.deepEqual(findingsOf(repo({ ...files, '.gitignore': 'node_modules/\n.venv/\n.cache/\n' }), 'cache-unignored'), []);
    assert.deepEqual(findingsOf(plain(files), 'cache-unignored'), []);
  }

  // no-git and workspace-children; child folders that are links do not count.
  {
    const alone = jsonRun(plain({}));
    const noGit = alone.filter((f) => f.id === 'no-git');
    assert.equal(noGit.length, 1);
    assert.deepEqual([noGit[0].path, noGit[0].severity, noGit[0].action], ['.', 'info', 'informar']);

    const workspace = plain({ 'api/.git/HEAD': 'ref\n', 'web/.git/HEAD': 'ref\n', 'notes/readme.md': 'x' });
    symlinkSync(join(workspace, 'api'), join(workspace, 'alias'));
    assert.deepEqual(findingsOf(workspace, 'no-git'), []);
    const children = findingsOf(workspace, 'workspace-children');
    assert.equal(children.length, 1);
    assert.equal(children[0].evidence, 'child repositories: api, web');
    assert.equal(children[0].severity, 'info');

    const linkOnly = plain({});
    symlinkSync(join(workspace, 'api'), join(linkOnly, 'api'));
    assert.deepEqual(findingsOf(linkOnly, 'workspace-children'), []);
    assert.equal(findingsOf(linkOnly, 'no-git').length, 1);
  }

  // kit-installed / kit-missing: FLUCASTR_HOME wins; an empty FLUCASTR_HOME falls back to $HOME/.flucastr.
  {
    const root = project({});
    assert.deepEqual(findingsOf(root, 'kit-missing'), []);
    assert.equal(findingsOf(root, 'kit-installed').length, 0);

    const emptyHome = join(temp, 'empty-home');
    mkdirSync(emptyHome, { recursive: true });
    const missing = JSON.parse(run(['--json', root], { HOME: emptyHome, FLUCASTR_HOME: '' }).stdout)
      .filter((f) => f.id === 'kit-missing');
    assert.equal(missing.length, 1);
    assert.deepEqual([missing[0].severity, missing[0].action], ['media', 'informar']);
  }

  // verify-script and duplicate-docs: one finding per script or pair present.
  {
    const both = project({ verify: '#!/bin/sh\n', 'docs/project.md': '', 'docs/proyecto.md': '', 'docs/memory.md': '', 'docs/memoria.md': '' });
    assert.deepEqual(findingsOf(both, 'verify-script').map((f) => [f.path, f.severity, f.action]), [['verify', 'info', 'informar']]);
    assert.deepEqual(findingsOf(both, 'duplicate-docs').map((f) => f.evidence), [
      'docs/project.md and docs/proyecto.md coexist',
      'docs/memory.md and docs/memoria.md coexist',
    ]);
    const single = project({ 'verify.sh': '', 'docs/project.md': '', 'docs/memory.md': '' });
    assert.deepEqual(findingsOf(single, 'verify-script').map((f) => f.path), ['verify.sh']);
    assert.deepEqual(findingsOf(single, 'duplicate-docs'), []);
  }

  // No writes with the new checks: repo with handoffs, cache, legacy, links and both duplicate pairs.
  {
    const root = repo({
      ...CONTROL,
      'docs/handoffs/B1.md': 'x',
      'node_modules/p/i.js': 'x',
      'old/a.txt': 'x',
      'docs/proyecto.md': '',
      'docs/memoria.md': '',
      verify: '',
    });
    const before = snapshot(root);
    const result = run(['--json', root]);
    const after = snapshot(root);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(after, before);
    assert.equal(existsSync(join(root, 'docs/archive')), false);
  }

  // Each legacy folder name, at the root and under docs/, gives one legacy-dir finding with that path.
  for (const name of ['old', 'legacy', 'deprecated', 'changes', 'cambios', '.old', 'docs/old', 'docs/legacy', 'docs/changes']) {
    const root = project({ [`${name}/n.txt`]: 'x' });
    assert.deepEqual(findingsOf(root, 'legacy-dir').map((f) => f.path), [name], name);
  }

  // Each cache folder in a repository without .gitignore gives one cache-unignored finding with that path.
  for (const name of ['node_modules', '.pnpm-store', '.venv', 'venv', '__pycache__', '.playwright-cli', '.pytest_cache', '.cache']) {
    const root = repo({ [`${name}/f.txt`]: 'x' });
    assert.deepEqual(findingsOf(root, 'cache-unignored').map((f) => f.path), [name], name);
  }

  // A subfolder without .git inside a repository gets no cache or handoff findings from its parent.
  {
    const parent = repo({ 'sub/node_modules/x/index.js': 'x', 'sub/docs/handoffs/B1.md': 'x' });
    const found = ids(jsonRun(join(parent, 'sub')));
    assert.equal(found.includes('cache-unignored'), false);
    assert.equal(found.includes('handoffs-versioned'), false);
  }

  // An empty .git folder that git does not understand: no cache or handoff findings, exit 0.
  {
    const root = plain({ 'node_modules/x': 'x', 'docs/handoffs/B1.md': 'x' });
    mkdirSync(join(root, '.git'));
    const found = ids(jsonRun(root));
    assert.equal(found.includes('cache-unignored'), false);
    assert.equal(found.includes('handoffs-versioned'), false);
  }

  // Half-installed kit: kit/agents exists but planner.md is missing, so kit-missing is reported.
  {
    const kitHome = join(temp, 'half-kit');
    mkdirSync(join(kitHome, 'kit/agents'), { recursive: true });
    const emptyHome = join(temp, 'half-home');
    mkdirSync(emptyHome, { recursive: true });
    const result = run(['--json', project({})], { HOME: emptyHome, FLUCASTR_HOME: kitHome });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).filter((f) => f.id === 'kit-missing').length, 1);
  }

  // B87 control-missing: an existing docs/proyecto.md turns docs/project.md into a media move; the rest stay alta/crear.
  {
    const findings = jsonRun(project({ 'docs/proyecto.md': '# P\n' }));
    const mapped = findings.find((f) => f.path === 'docs/project.md');
    assert.deepEqual([mapped.id, mapped.severity, mapped.action], ['control-missing', 'media', 'mover']);
    assert.equal(mapped.evidence, 'docs/proyecto.md exists; rename or map it instead of creating');
    assert.deepEqual(findings.filter((f) => f.path !== 'docs/project.md').map((f) => [f.path, f.severity, f.action]).sort(), [
      ['AGENTS.md', 'alta', 'crear'],
      ['BACKLOG.md', 'alta', 'crear'],
    ]);
    const without = jsonRun(project({ 'AGENTS.md': 'x', 'BACKLOG.md': 'x' })).find((f) => f.path === 'docs/project.md');
    assert.deepEqual([without.severity, without.action, without.evidence], ['alta', 'crear', 'control document missing']);
  }

  // B87 legacy-dir top-level docs: sorted .md names of the first level only; links and subfolders are not listed.
  {
    const root = project({
      'old/zeta.md': 'x',
      'old/Alpha.md': 'x',
      'old/x.txt': 'x',
      'old/sub/deep.md': 'x',
      'old/mid.md': 'x',
      'old/folder.md/inner.txt': 'x',
    });
    symlinkSync(join(root, 'old/mid.md'), join(root, 'old/link.md'));
    const [finding] = findingsOf(root, 'legacy-dir');
    assert.equal(finding.evidence, '6 files; suggested destination docs/archive/old; top-level docs: Alpha.md, mid.md, zeta.md');
  }
  // B87 legacy-dir cap: more than 8 top-level .md files shows the first 8 in sorted order plus "+N more".
  {
    const files = {};
    for (const letter of 'ABCDEFGHIJ') files[`old/${letter}.md`] = 'x';
    const [finding] = findingsOf(project(files), 'legacy-dir');
    assert.equal(finding.evidence, '10 files; suggested destination docs/archive/old; top-level docs: A.md, B.md, C.md, D.md, E.md, F.md, G.md, H.md, +2 more');
  }
  // Exactly 8 top-level .md files: no "+N more" marker.
  {
    const files = {};
    for (const letter of 'ABCDEFGH') files[`old/${letter}.md`] = 'x';
    const [finding] = findingsOf(project(files), 'legacy-dir');
    assert.equal(finding.evidence, '8 files; suggested destination docs/archive/old; top-level docs: A.md, B.md, C.md, D.md, E.md, F.md, G.md, H.md');
  }
  // B87 legacy-dir: a folder that holds only non-.md files keeps the B86 evidence unchanged.
  {
    const [finding] = findingsOf(project({ 'old/a.txt': 'x', 'old/b.txt': 'x' }), 'legacy-dir');
    assert.equal(finding.evidence, '2 files; suggested destination docs/archive/old');
  }

  // B87 hooks in .codex/hooks.json: a missing hook file is stale-hook at that path; an existing one is not.
  {
    const codexHooks = (command) => JSON.stringify({ hooks: { PreToolUse: [{ hooks: [{ command }] }] } });
    const stale = findingsOf(project({ ...CONTROL, '.codex/hooks.json': codexHooks("node '/nope/x-hook.mjs'") }), 'stale-hook');
    assert.deepEqual(stale.map((f) => [f.path, f.severity, f.action]), [['.codex/hooks.json', 'alta', 'corregir']]);
    assert.equal(stale[0].evidence, 'event PreToolUse: /nope/x-hook.mjs does not exist');

    const existingHook = join(temp, 'codex-existing-hook.mjs');
    writeFileSync(existingHook, '');
    assert.deepEqual(findingsOf(project({ ...CONTROL, '.codex/hooks.json': codexHooks(`node '${existingHook}'`) }), 'stale-hook'), []);
  }
  // B87 .codex/hooks.json that is not JSON: settings-unreadable with that path.
  {
    const findings = jsonRun(project({ ...CONTROL, '.codex/hooks.json': '{ not json' }));
    assert.deepEqual(findings.map((f) => [f.id, f.path, f.severity, f.action]), [
      ['settings-unreadable', '.codex/hooks.json', 'info', 'informar'],
    ]);
  }

} finally {
  rmSync(temp, { recursive: true, force: true });
}

console.log('doctor: ok');
