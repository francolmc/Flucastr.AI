// B125.1: after a verified failure of a subtask, `flucastr-scope before` says to use the retry builder, and the Claude planner
// receives flucastr-builder-retry from models.conf. Temporary repositories and a fake claude only; no model is run.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-retry-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const RETRY_LINE = 'retry after a verified failure';

// Launch part: the real launcher with a fake claude that writes its arguments.
const launch = (kitDir, bin, capture) => {
  const r = spawnSync('bash', [join(kitDir, 'bin/flucastr'), 'claude'], { cwd: sandbox, env: { PATH: `${bin}:${process.env.PATH}`, HOME: home }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(readFileSync(capture, 'utf8'));
};
const withConf = (name, rows) => {
  const copy = join(sandbox, name);
  cpSync(kit, copy, { recursive: true });
  writeFileSync(join(copy, 'models.conf'), rows);
  return copy;
};
const arg = (args, flag) => args[args.indexOf(flag) + 1];

{
  const bin = join(sandbox, 'bin');
  const capture = join(sandbox, 'argv.json');
  mkdirSync(bin);
  writeFileSync(join(bin, 'claude'), `#!/usr/bin/env node\nrequire('node:fs').writeFileSync(${JSON.stringify(capture)}, JSON.stringify(process.argv.slice(2)));\n`);
  chmodSync(join(bin, 'claude'), 0o755);

  // Given the real kit, When the planner launches, Then both builder agents exist with their rows, and the prompt names the retry one.
  const args = launch(kit, bin, capture);
  const agents = JSON.parse(arg(args, '--agents'));
  const builder = agents['flucastr-builder'];
  const retry = agents['flucastr-builder-retry'];
  assert.equal(builder.model, 'haiku');
  assert.equal(builder.effort, 'high');
  assert.ok(retry, 'flucastr-builder-retry must exist with the retry row');
  assert.equal(retry.model, 'sonnet');
  assert.equal(retry.effort, 'high');
  assert.equal(retry.maxTurns, 80);
  assert.equal(retry.prompt, builder.prompt, 'the retry agent has the same prompt');
  assert.match(arg(args, '--append-system-prompt'), /subagent_type flucastr-builder-retry/);

  // Given a claude retry row of "-" "-" or no row at all, Then no retry agent and no retry line in the prompt.
  for (const [name, rows] of [['no-row', 'claude builder haiku high\n'], ['dashes', 'claude builder haiku high\nclaude retry - -\n']]) {
    const copy = withConf(name, rows);
    const a = launch(copy, bin, capture);
    const agentsNow = JSON.parse(arg(a, '--agents'));
    assert.ok(agentsNow['flucastr-builder'], `${name}: the builder stays`);
    assert.equal(agentsNow['flucastr-builder-retry'], undefined, `${name}: no retry agent`);
    assert.ok(!arg(a, '--append-system-prompt').includes('flucastr-builder-retry'), `${name}: no retry line`);
  }
}

// Scope part: temporary repositories, real flucastr-scope.
const run = (args, cwd) => {
  const r = spawnSync('bash', [scriptPath, ...args], { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const before = (repo, id) => run(['before', id], repo);
const after = (repo, id) => run(['after', id], repo);
const validated = (repo, id) => run(['validated', id], repo);
const clear = (repo, id) => run(['clear', id], repo);
const newRepo = (name) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'fixture');
  return repo;
};
const handoff = (repo, id, check = '') => {
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'docs/handoffs', `${id}.md`), `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n${check}`);
};
const report = (repo, id, body) => {
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id} Report\n\n${body}\n`);
};
const failingCheck = '\n## Check\n- `false`\n';
const passingCheck = '\n## Check\n- `true`\n';
const marker = (repo, task) => join(repo, '.git/flucastr-failed', task);
const expectRetry = (r, task) => {
  assert.equal(r.code, 0, r.out);
  assert.ok(r.out.includes(RETRY_LINE), r.out);
  assert.ok(r.out.includes(task), r.out);
};
const expectNoRetry = (r) => {
  assert.equal(r.code, 0, r.out);
  assert.ok(!r.out.includes(RETRY_LINE), r.out);
};

try {
  // Given B1.2 whose ## Check fails, When validated B1.2 runs, Then exit 2 and the failure is marked; before B1.2a says retry.
  {
    const repo = newRepo('validated-fail');
    handoff(repo, 'B1.2', failingCheck);
    assert.equal(before(repo, 'B1.2').code, 0);
    report(repo, 'B1.2', '**Status:** completed\n\n- Scenario: x\n  - Result: pass');
    assert.equal(validated(repo, 'B1.2').code, 2);
    assert.equal(existsSync(marker(repo, 'B1.2')), true, 'a failing check writes the marker');
    handoff(repo, 'B1.2a');
    expectRetry(before(repo, 'B1.2a'), 'B1.2');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.2 changed a file outside its Areas, When after B1.2 fails, Then before B1.2a says retry.
  {
    const repo = newRepo('out-of-areas');
    handoff(repo, 'B1.2');
    assert.equal(before(repo, 'B1.2').code, 0);
    writeFileSync(join(repo, 'src/other.txt'), 'outside\n');
    assert.equal(after(repo, 'B1.2').code, 1);
    handoff(repo, 'B1.2a');
    expectRetry(before(repo, 'B1.2a'), 'B1.2');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given a report of B1.2 with Status: blocked, When before B1.2a, Then retry.
  {
    const repo = newRepo('blocked');
    handoff(repo, 'B1.2');
    assert.equal(before(repo, 'B1.2').code, 0);
    report(repo, 'B1.2', '**Status:** blocked');
    handoff(repo, 'B1.2a');
    expectRetry(before(repo, 'B1.2a'), 'B1.2');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given a report of B1.2 with a Result: fail line, When before B1.2a, Then retry.
  {
    const repo = newRepo('result-fail');
    handoff(repo, 'B1.2');
    assert.equal(before(repo, 'B1.2').code, 0);
    report(repo, 'B1.2', '**Status:** completed\n\n- Scenario: x\n  - Result: fail — the check did not hold');
    handoff(repo, 'B1.2a');
    expectRetry(before(repo, 'B1.2a'), 'B1.2');
    rmSync(repo, { recursive: true, force: true });
  }

  // Given a first handoff, When before B1.2, Then no retry line.
  {
    const repo = newRepo('first');
    handoff(repo, 'B1.2');
    expectNoRetry(before(repo, 'B1.2'));
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.2 has an interrupted report, When before B1.2a, Then no retry line.
  {
    const repo = newRepo('interrupted');
    handoff(repo, 'B1.2');
    assert.equal(before(repo, 'B1.2').code, 0);
    report(repo, 'B1.2', '**Status:** interrupted');
    handoff(repo, 'B1.2a');
    expectNoRetry(before(repo, 'B1.2a'));
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.2 failed verifiably, When before B1.3 (another subtask), Then no retry line.
  {
    const repo = newRepo('other-subtask');
    handoff(repo, 'B1.2', failingCheck);
    assert.equal(before(repo, 'B1.2').code, 0);
    report(repo, 'B1.2', '**Status:** completed');
    assert.equal(validated(repo, 'B1.2').code, 2);
    assert.equal(existsSync(marker(repo, 'B1.2')), true, 'the verified failure is marked');
    handoff(repo, 'B1.3');
    expectNoRetry(before(repo, 'B1.3'));
    rmSync(repo, { recursive: true, force: true });
  }

  // Given B1.2 failed, then its check was fixed, validated passes (no blocked report), When before B1.2a, Then no retry line;
  // and clear keeps the marker until that validated mark.
  {
    const repo = newRepo('recovered');
    handoff(repo, 'B1.2', failingCheck);
    assert.equal(before(repo, 'B1.2').code, 0);
    report(repo, 'B1.2', '**Status:** completed');
    assert.equal(validated(repo, 'B1.2').code, 2);
    assert.equal(clear(repo, 'B1.2').code, 0);
    assert.equal(existsSync(marker(repo, 'B1.2')), true, 'clear keeps the marker');
    handoff(repo, 'B1.2', passingCheck);
    assert.equal(before(repo, 'B1.2').code, 0);
    assert.equal(validated(repo, 'B1.2').code, 0);
    assert.equal(existsSync(marker(repo, 'B1.2')), false, 'a validated mark removes the marker');
    handoff(repo, 'B1.2a');
    expectNoRetry(before(repo, 'B1.2a'));
    rmSync(repo, { recursive: true, force: true });
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

console.log('retry after failure: the claude planner gets the retry builder from models.conf; before names a verified failure (temporary repositories and fake tools only)');
