// B125.2: the Codex and Pi planners are told how to start the retry builder from their retry row, and `before` names no Claude agent.
// Real kit with fake pi and codex binaries, copies of the kit with other rows, and temporary repositories; no model is run.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-retry-launch-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const fakeBin = join(sandbox, 'bin');
mkdirSync(fakeBin);
const capture = join(sandbox, 'argv.json');
for (const tool of ['pi', 'codex']) {
  writeFileSync(join(fakeBin, tool), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
  chmodSync(join(fakeBin, tool), 0o755);
}
const withConf = (name, rows) => {
  const copy = join(sandbox, name);
  cpSync(kit, copy, { recursive: true });
  writeFileSync(join(copy, 'models.conf'), rows);
  return copy;
};
// Launches the planner of a tool with the given kit copy and returns its argv as the fake tool saw it.
const launch = (kitDir, tool) => {
  const r = spawnSync('bash', [join(kitDir, 'bin/flucastr'), tool], { cwd: sandbox, env: { PATH: `${fakeBin}:${process.env.PATH}`, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(readFileSync(capture, 'utf8'));
};
const piPrompt = (args) => args[args.indexOf('--append-system-prompt') + 1];
const codexPrompt = (args) => args.find((a) => a.startsWith("developer_instructions='''")) ?? '';
const RETRY = 'On a retry after a verified failure';

try {
  // Given the real kit and a fake pi, When the planner launches, Then the builder line keeps gpt-6-luna:high and a retry line names gpt-6.1-terra:high.
  {
    const prompt = piPrompt(launch(kit, 'pi'));
    const lines = prompt.split('\n');
    const builderAt = lines.findIndex((line) => line.includes('invoke pi-subagents'));
    assert.ok(lines[builderAt].includes('agent name flucastr-builder and model gpt-6-luna:high.'), lines[builderAt]);
    const retryLine = lines.find((line) => line.includes(RETRY));
    assert.ok(retryLine, 'pi retry line missing');
    assert.ok(lines.indexOf(retryLine) > builderAt, 'the retry line comes after the builder line');
    assert.ok(retryLine.includes('flucastr-builder') && retryLine.includes('model gpt-6.1-terra:high'), retryLine);
  }

  // Given the real kit and a fake codex, When it launches, Then the instructions give the retry spawn_agent call and the builder message.
  {
    const prompt = codexPrompt(launch(kit, 'codex'));
    assert.ok(prompt.includes('call spawn_agent with fork_turns "none", model "gpt-6-luna", reasoning_effort "high", agent_type "flucastr-builder" ('), 'codex builder spawn line');
    assert.ok(prompt.includes(`Read ${kit}/agents/builder.md and follow it.`), 'codex builder message');
    assert.ok(prompt.includes(`${RETRY}, call spawn_agent with fork_turns "none", model "gpt-6.1-terra", reasoning_effort "high", agent_type "flucastr-builder-retry" instead (the same message as above).`), 'codex retry spawn line');
  }

  // Given a kit copy with no retry row, or both fields "-", for pi and codex, When they launch, Then no retry instruction appears.
  for (const [name, rows] of [
    ['no-row', 'pi builder gpt-6-luna high\ncodex builder gpt-6-luna high\n'],
    ['dashes', 'pi builder gpt-6-luna high\npi retry - -\ncodex builder gpt-6-luna high\ncodex retry - -\n'],
  ]) {
    const copy = withConf(name, rows);
    assert.ok(!piPrompt(launch(copy, 'pi')).includes(RETRY), `${name}: pi has no retry line`);
    assert.ok(!codexPrompt(launch(copy, 'codex')).includes(RETRY), `${name}: codex has no retry line`);
  }

  // Given a pi retry row with only a model or only an effort, When pi launches, Then the thinking suffix needs both.
  for (const [name, fields, expected] of [
    ['model-only', 'gpt-x -', 'and model gpt-x instead'],
    ['effort-only', '- high', 'and model the Pi default model instead'],
  ]) {
    const copy = withConf(name, `pi builder gpt-6-luna high\npi retry ${fields}\n`);
    assert.ok(piPrompt(launch(copy, 'pi')).includes(expected), `${name}: ${expected}`);
  }

  // Given a verified failure in a temporary repository, When before runs, Then the line says to use the retry builder from the planner's
  // instructions and names neither flucastr-builder-retry nor Claude.
  {
    const repo = join(sandbox, 'repo');
    mkdirSync(repo);
    const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
    const scope = (...args) => {
      const r = spawnSync('bash', [scriptPath, ...args], { cwd: repo, env, encoding: 'utf8' });
      return { code: r.status, out: `${r.stdout}${r.stderr}` };
    };
    const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
    git('init', '-q');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'user.name', 'fixture');
    mkdirSync(join(repo, 'src'));
    writeFileSync(join(repo, 'src/a.txt'), 'a\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'fixture');
    const handoff = (id, check = '') => {
      mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
      writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n${check}`);
    };
    handoff('B1.2', '\n## Check\n- `false`\n');
    assert.equal(scope('before', 'B1.2').code, 0);
    writeFileSync(join(repo, 'docs/handoffs/B1.2.report.md'), '# B1.2 Report\n\n**Status:** completed\n');
    assert.equal(scope('validated', 'B1.2').code, 2, 'the failing frozen check is a verified failure');
    assert.equal(existsSync(join(repo, '.git/flucastr-failed/B1.2')), true, 'the failure is marked');
    handoff('B1.2a');
    const retry = scope('before', 'B1.2a');
    assert.equal(retry.code, 0, retry.out);
    const line = retry.out.split('\n').find((l) => l.includes('retry after a verified failure'));
    assert.ok(line, `retry line missing: ${retry.out}`);
    assert.ok(line.includes("from the planner's instructions"), line);
    assert.ok(!line.includes('flucastr-builder-retry'), line);
    assert.ok(!line.includes('Claude'), line);
    rmSync(repo, { recursive: true, force: true });
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('retry launch: Codex and Pi planners name the retry builder from their retry row, and before names no Claude agent (fake tools and temporary repositories only)');
