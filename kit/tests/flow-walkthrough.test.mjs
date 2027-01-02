// Flow walkthrough: the builder flow through the real launcher, with fake tools.
//
// Real: kit/bin/flucastr (the launcher), kit/models.conf, the prompt composition
//       and kit/bin/flucastr-scope.
// Simulated: claude, codex and pi are fake scripts first on PATH, and the model is
//       simulated. Each fake records its argv outside the repository and, when
//       SIM_MODE is set, acts as a builder in the repository: "good" edits only
//       Areas and reuses the header; "bad" also rewrites src/header.txt.
// The builder write guard (B78) is checked as registered by the launcher: the Claude hook
//       command from --settings and the Pi extension handler, both run here (no model).
//       B139.1: the Claude guard as a planner's builder subagent (--subagent, agent_type, the record
//       and no FLUCASTR_BUILDER_ID) is run here too, with an event shaped as Claude sends it.
// Not covered: whether a real model obeys the prompt; whether Claude or Pi actually
//       invoke the registered guard in a session; shell commands; visual fidelity; the installer.
// No network, no credentials, no real session. Every repository is fresh and lives
// under a temporary sandbox that is removed at the end.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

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
fs.writeFileSync(process.env.CAPTURE_ARGS + '.env', JSON.stringify({ FLUCASTR_BUILDER_ID: process.env.FLUCASTR_BUILDER_ID ?? null }));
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
  for (const text of ['Your handoff ID is: T1', '/directives/handoff.md']) {
    assert.ok(prompt.includes(text), `${tool} prompt lacks: ${text}`);
  }
  assert.ok(!prompt.includes('{{KIT}}'), `${tool} prompt still has {{KIT}}`);
  const report = join(kit, 'templates/report.md');
  assert.ok(prompt.includes(report), `${tool} prompt lacks the absolute report template path: ${report}`);
  assert.ok(existsSync(report), `report template missing: ${report}`);
};

// The launcher's builder guard registration. OUTSIDE is the header the bad builder rewrites;
// INSIDE is the file the handoff's Areas allow.
const OUTSIDE = 'src/header.txt';
const INSIDE = 'src/page.txt';
const shellQuote = (path) => path.replace(/[^A-Za-z0-9_/.@%+=:,-]/g, '\\$&');

// The Claude hook command from --settings, run as the shell would run it, with the
// environment the launcher gave the builder.
// B139.1: the same guard as a builder subagent of the planner: --subagent, agent_type, and the record of
// `flucastr-scope before` instead of FLUCASTR_BUILDER_ID (which a subagent does not have).
const checkClaudeSubagentGuard = (repo, env) => {
  const subagentEnv = { ...env };
  delete subagentEnv.FLUCASTR_BUILDER_ID;
  delete subagentEnv.CLAUDE_PROJECT_DIR;
  const writeAs = (path) =>
    spawnSync('node', [join(kit, 'hooks/builder-write-guard.mjs'), '--subagent'], {
      cwd: repo,
      env: subagentEnv,
      encoding: 'utf8',
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: join(repo, path) }, cwd: repo, agent_type: 'flucastr-builder' }),
    });
  const denied = writeAs('BACKLOG.md');
  assert.equal(denied.status, 2, `claude subagent guard must deny BACKLOG.md from the record: ${denied.stderr}`);
  assert.equal(writeAs(OUTSIDE).status, 0, `claude subagent guard must allow ${OUTSIDE}, an ordinary file outside Areas, from the record`);
  assert.equal(writeAs(INSIDE).status, 0, `claude subagent guard must allow ${INSIDE} from the record`);
};

const checkClaudeGuard = (args, repo, env) => {
  const settings = JSON.parse(valueAfter(args, '--settings'));
  const pre = settings.hooks?.PreToolUse;
  assert.equal(pre?.length, 1, 'claude builder settings must have one PreToolUse entry');
  assert.equal(pre[0].matcher, 'Edit|MultiEdit|Write|NotebookEdit', 'claude builder guard matcher');
  assert.equal(pre[0].hooks.length, 1);
  const hook = pre[0].hooks[0];
  assert.equal(hook.type, 'command');
  assert.equal(hook.command, `node ${shellQuote(join(kit, 'hooks/builder-write-guard.mjs'))}`, 'claude builder guard command');
  const writeTo = (path) =>
    spawnSync('bash', ['-c', hook.command], {
      cwd: repo,
      env,
      encoding: 'utf8',
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: join(repo, path) }, cwd: repo }),
    });
  const denied = writeTo('BACKLOG.md');
  assert.equal(denied.status, 2, `claude guard must deny BACKLOG.md: ${denied.stderr}`);
  assert.equal(writeTo(OUTSIDE).status, 0, `claude guard must allow ${OUTSIDE}, an ordinary file outside Areas`);
  assert.equal(writeTo(INSIDE).status, 0, `claude guard must allow ${INSIDE}`);
};

// The Pi extension handler, invoked as Pi would with the repository as the working
// directory and the launcher's FLUCASTR_BUILDER_ID.
const checkPiGuard = async (args, repo, builderId) => {
  const extension = join(kit, 'extensions/builder-write-guard.ts');
  assert.equal(args[args.indexOf(extension) - 1], '--extension', 'pi builder must load the write guard extension');
  const extensionModule = await import(pathToFileURL(extension));
  const registrations = new Map();
  extensionModule.default({ on: (event, handler) => registrations.set(event, handler) });
  const toolCall = registrations.get('tool_call');
  assert.equal(typeof toolCall, 'function', 'write guard extension must register a tool_call handler');
  const saved = { cwd: process.cwd(), id: process.env.FLUCASTR_BUILDER_ID };
  process.chdir(repo);
  process.env.FLUCASTR_BUILDER_ID = builderId;
  try {
    assert.equal((await toolCall({ toolName: 'write', input: { path: 'BACKLOG.md' } }))?.block, true, 'pi guard must deny BACKLOG.md');
    assert.equal(await toolCall({ toolName: 'write', input: { path: OUTSIDE } }), undefined, `pi guard must allow ${OUTSIDE}, an ordinary file outside Areas`);
    assert.equal(await toolCall({ toolName: 'write', input: { path: INSIDE } }), undefined, `pi guard must allow ${INSIDE}`);
  } finally {
    process.chdir(saved.cwd);
    if (saved.id === undefined) delete process.env.FLUCASTR_BUILDER_ID;
    else process.env.FLUCASTR_BUILDER_ID = saved.id;
  }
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
      const record = spawnSync('git', ['rev-parse', '--git-path', 'flucastr-builder'], { cwd: repo, env: gitEnv, encoding: 'utf8' }).stdout.trim();
      assert.equal(readFileSync(join(repo, record), 'utf8'), 'T1\n', 'before must record the handoff ID for builder subagents');

      const launch = runIn(repo, [launcher, tool, 'builder', 'T1'], env);
      assert.equal(launch.status, 0, `${tool} ${mode} launch failed: ${launch.stderr}`);
      const captured = JSON.parse(readFileSync(captureFile, 'utf8'));
      checkLaunch(tool, captured);
      const builderId = JSON.parse(readFileSync(`${captureFile}.env`, 'utf8')).FLUCASTR_BUILDER_ID;
      if (tool === 'codex') {
        assert.equal(builderId, null, 'codex builder must not export FLUCASTR_BUILDER_ID');
        assert.ok(!captured.some((a) => a.includes('builder-write-guard') || a.startsWith('hooks')), 'codex builder must pass no guard');
      } else {
        assert.equal(builderId, 'T1', `${tool} builder must export FLUCASTR_BUILDER_ID=T1`);
      }
      if (tool === 'claude') {
        checkClaudeGuard(captured, repo, { ...env, FLUCASTR_BUILDER_ID: builderId });
        checkClaudeSubagentGuard(repo, env);
      }
      if (tool === 'pi') await checkPiGuard(captured, repo, builderId);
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
