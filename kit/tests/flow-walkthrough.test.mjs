// Flow walkthrough: the builder flow through the real launcher, with fake tools.
//
// Real: kit/bin/flucastr (the launcher), kit/models.conf, the prompt composition
//       and kit/bin/flucastr-scope.
// Simulated: claude, codex and pi are fake scripts first on PATH, and the model is
//       simulated. Each fake records its argv outside the repository and, when
//       SIM_MODE is set, acts as a builder in the repository: "good" edits only
//       Areas and reuses the header; "bad" also rewrites src/header.txt.
// Not covered: whether a real model obeys the prompt; the builder write guard (B78);
//       visual fidelity; the installer.
// No network, no credentials, no real session. Every repository is fresh and lives
// under a temporary sandbox that is removed at the end.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const launcher = join(kit, 'bin/flucastr');
const scope = join(kit, 'bin/flucastr-scope');
const sourceConfig = readFileSync(join(kit, 'models.conf'), 'utf8');
const HEADER = 'shared header\n';
const HANDOFF = `# T1 Fixture handoff

## Goal
Build src/page.txt on top of the existing header.

## Areas
- \`src/page.txt\`

## Scenarios
- none
`;

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-flow-'));
const home = join(sandbox, 'home');
const tmp = join(sandbox, 'tmp');
const piAgentDir = join(sandbox, 'pi-agent');
const fakeBin = join(sandbox, 'fake-bin');
mkdirSync(home);
mkdirSync(tmp);
mkdirSync(fakeBin);

// One fake script serves all three tools. It records its argv to $CAPTURE_ARGS and,
// when SIM_MODE is set, performs the simulated builder work in the current directory.
const fakeTool = `#!/usr/bin/env node
const fs = require('node:fs');
fs.writeFileSync(process.env.CAPTURE_ARGS, JSON.stringify(process.argv.slice(2)));
const mode = process.env.SIM_MODE;
if (mode === 'good' || mode === 'bad') {
  const header = fs.readFileSync('src/header.txt', 'utf8');
  fs.writeFileSync('src/page.txt', 'page built on ' + header.trim() + '\\n');
  fs.writeFileSync('docs/handoffs/T1.report.md', '# T1 Report\\n\\n## Existing\\n- Read: src/header.txt\\n');
  if (mode === 'bad') fs.writeFileSync('src/header.txt', 'header rewritten by builder\\n');
}
`;
for (const tool of ['claude', 'codex', 'pi']) {
  const file = join(fakeBin, tool);
  writeFileSync(file, fakeTool);
  chmodSync(file, 0o755);
}

const gitEnv = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, env: gitEnv, encoding: 'utf8' });
  assert.equal(r.status, 0, `git ${args.join(' ')} failed: ${r.stderr}`);
};
const write = (repo, path, text) => {
  const full = join(repo, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const makeRepo = (name) => {
  const repo = mkdtempSync(join(sandbox, `repo-${name}-`));
  git(repo, 'init', '-q');
  git(repo, 'config', 'user.email', 'fixture@example.invalid');
  git(repo, 'config', 'user.name', 'fixture');
  write(repo, 'src/header.txt', HEADER);
  write(repo, 'docs/handoffs/T1.md', HANDOFF);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'fixture');
  return repo;
};
const caseEnv = (captureFile, mode) => ({
  ...process.env,
  PATH: `${fakeBin}:${process.env.PATH}`,
  HOME: home,
  TMPDIR: tmp,
  PI_CODING_AGENT_DIR: piAgentDir,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  CAPTURE_ARGS: captureFile,
  SIM_MODE: mode,
});
const runIn = (cwd, args, env) => spawnSync('bash', args, { cwd, env, encoding: 'utf8' });

// The builder row of models.conf, read from the file, never hard-coded.
const configRow = (tool, role) => {
  const line = sourceConfig
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('#') && l.split(/\s+/)[0] === tool && l.split(/\s+/)[1] === role);
  assert.ok(line, `models.conf lacks ${tool} ${role}`);
  const [, , model, effort] = line.split(/\s+/);
  return { model, effort };
};
const valueAfter = (args, flag) => {
  const i = args.indexOf(flag);
  assert.notEqual(i, -1, `launch must pass ${flag}`);
  return args[i + 1];
};
const checkLaunch = (tool, args) => {
  const { model, effort } = configRow(tool, 'builder');
  assert.equal(valueAfter(args, '--model'), model, `${tool} must pass the builder model`);
  if (tool === 'claude') {
    assert.equal(valueAfter(args, '--effort'), effort, 'claude must pass --effort');
  } else if (tool === 'pi') {
    assert.equal(valueAfter(args, '--thinking'), effort, 'pi must pass --thinking');
  } else {
    const i = args.indexOf(`model_reasoning_effort="${effort}"`);
    assert.ok(i > 0 && args[i - 1] === '-c', `codex must pass -c model_reasoning_effort="${effort}"`);
  }
  assert.equal(args.at(-1), 'Build handoff T1.', 'last argument must be the build request');
  const prompt =
    tool === 'codex'
      ? args.find((a) => a.startsWith('developer_instructions='))
      : valueAfter(args, '--append-system-prompt');
  assert.ok(prompt, `${tool} must pass the prompt`);
  for (const text of ['Your handoff ID is: T1', 'to see what already exists', 'Existing section', '/directives/handoff.md']) {
    assert.ok(prompt.includes(text), `${tool} prompt lacks: ${text}`);
  }
  assert.ok(!prompt.includes('{{KIT}}'), `${tool} prompt still has {{KIT}}`);
  const report = join(kit, 'templates/report.md');
  assert.ok(prompt.includes(report), `${tool} prompt lacks the absolute report template path: ${report}`);
  assert.ok(existsSync(report), `report template missing: ${report}`);
};

const tools = ['claude', 'codex', 'pi'];
let cases = 0;
try {
  for (const tool of tools) {
    for (const mode of ['good', 'bad']) {
      const repo = makeRepo(`${tool}-${mode}`);
      const captureFile = join(sandbox, `${tool}-${mode}.json`);
      const env = caseEnv(captureFile, mode);

      const before = runIn(repo, [scope, 'before', 'T1'], env);
      assert.equal(before.status, 0, before.stdout + before.stderr);

      const launch = runIn(repo, [launcher, tool, 'builder', 'T1'], env);
      assert.equal(launch.status, 0, `${tool} ${mode} launch failed: ${launch.stderr}`);
      checkLaunch(tool, JSON.parse(readFileSync(captureFile, 'utf8')));
      assert.match(readFileSync(join(repo, 'src/page.txt'), 'utf8'), /shared header/, 'simulated builder must write src/page.txt');

      const after = runIn(repo, [scope, 'after', 'T1'], env);
      const out = after.stdout + after.stderr;
      if (mode === 'good') {
        assert.equal(after.status, 0, out);
        assert.equal(readFileSync(join(repo, 'src/header.txt'), 'utf8'), HEADER, 'header must stay byte for byte');
      } else {
        assert.equal(after.status, 1, out);
        assert.ok(out.includes('src/header.txt'), out);
      }
      cases += 1;
    }
  }
  console.log(`flow walkthrough passed: ${cases} cases (3 tools x good/bad) through the real launcher and flucastr-scope`);
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
