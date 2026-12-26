import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// B117: a task takes at most 8 handoffs (cap); only the person raises it, in a terminal. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');
const wrapperPath = join(kit, 'bin/flucastr-handoff');
const hookPath = join(kit, 'hooks/claude-planner-guard.mjs');
const extensionPath = join(kit, 'extensions/planner-guard.ts');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-handoff-cap-'));
const home = join(sandbox, 'home');
mkdirSync(home);
const env = { ...process.env, HOME: home, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const run = (command, args, cwd) => {
  const r = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
};
const scopeRun = (repo, ...args) => run('bash', [scriptPath, ...args], repo);
const wrapperRun = (repo, ...args) => run('bash', [wrapperPath, ...args], repo);
const before = (repo, id) => scopeRun(repo, 'before', id);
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
const handoff = (repo, id, extra = '') => {
  const path = join(repo, 'docs/handoffs', `${id}.md`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n${extra}`);
};
const recordExists = (repo, id) => existsSync(join(repo, '.git/flucastr-scope', id));
const ledgerLines = (repo, task) => readFileSync(join(repo, '.git/flucastr-handoffs', task), 'utf8').trim().split('\n');
const capFile = (repo, task) => join(repo, '.git/flucastr-cap', task);
const extendHint = `${join(kit, 'bin')}/flucastr-handoff extend B1`;
const assertCapRefusal = (r) => {
  assert.equal(r.code, 2, r.out);
  for (const phrase of ['cap', 'what works', 'what is missing', extendHint]) assert.ok(r.out.includes(phrase), `missing "${phrase}": ${r.out}`);
};
const eightIds = ['B1.1a', 'B1.2b', 'B1.3a', 'B1.4b', 'B1.5a', 'B1.6b', 'B1.7a', 'B1.8b'];
const fillToCap = (repo) => {
  for (const id of eightIds) {
    handoff(repo, id);
    assert.equal(before(repo, id).code, 0, `recording ${id} must pass`);
  }
};

try {
  // Given 8 handoffs of B1, When before of the 9th, Then exit 2, nothing recorded, the message names the cap and the terminal command.
  const repo = newRepo('cap');
  fillToCap(repo);
  assert.equal(ledgerLines(repo, 'B1').length, 8, 'the ledger holds one line per recorded handoff');
  handoff(repo, 'B1.9a');
  assertCapRefusal(before(repo, 'B1.9a'));
  assert.equal(recordExists(repo, 'B1.9a'), false, 'a refused before must not record');

  // Given a recorded ID, When clear and before without changing its .md, Then it passes and the ledger does not grow.
  assert.equal(scopeRun(repo, 'clear', 'B1.2b').code, 0);
  assert.equal(before(repo, 'B1.2b').code, 0, 'an ID already in the ledger with the same .md passes');
  assert.equal(ledgerLines(repo, 'B1').length, 8, 'the ledger must not duplicate a line');
  // With its .md changed it counts as another handoff, so the full cap refuses it.
  handoff(repo, 'B1.2b', 'changed after the record\n');
  assert.equal(scopeRun(repo, 'clear', 'B1.2b').code, 0);
  assertCapRefusal(before(repo, 'B1.2b'));

  // Given the 8 .md files deleted and B1.1.approach.md rewritten, When before of the 9th, Then still refused.
  for (const id of eightIds) rmSync(join(repo, 'docs/handoffs', `${id}.md`));
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'docs/handoffs/B1.1.approach.md'), '# B1.1 approach\n\nSet by the planner: 2026-12-26\n');
  assertCapRefusal(before(repo, 'B1.9a'));
  assert.equal(recordExists(repo, 'B1.9a'), false);
  rmSync(repo, { recursive: true, force: true });

  // Given the cap reached, When flucastr-scope or flucastr-handoff extend runs without a terminal, Then exit 2 and still refused.
  const extend = newRepo('extend');
  fillToCap(extend);
  handoff(extend, 'B1.9a');
  assertCapRefusal(before(extend, 'B1.9a'));
  const noTerminalScope = scopeRun(extend, 'extend', 'B1');
  assert.equal(noTerminalScope.code, 2, noTerminalScope.out);
  assert.ok(noTerminalScope.out.includes('terminal'), noTerminalScope.out);
  const noTerminalWrapper = wrapperRun(extend, 'extend', 'B1');
  assert.equal(noTerminalWrapper.code, 2, noTerminalWrapper.out);
  assert.equal(existsSync(capFile(extend, 'B1')), false, 'a refused extend must not set the cap');
  assertCapRefusal(before(extend, 'B1.9a'));

  // Given the cap reached, When flucastr-handoff extend B1 runs in a terminal, Then the cap is the counted 9 (the 8 recorded and the
  // refused B1.9a file) plus 8 = 17: 8 more handoffs after those 9 pass, and the next one is refused.
  const terminal = run('script', ['-qec', `bash '${wrapperPath}' extend B1`, '/dev/null'], extend);
  assert.equal(terminal.code, 0, terminal.out);
  assert.equal(readFileSync(capFile(extend, 'B1'), 'utf8').trim(), '17');
  for (let n = 9; n <= 17; n += 1) {
    const id = `B1.${n}a`;
    if (n > 9) handoff(extend, id);
    assert.equal(before(extend, id).code, 0, `${id} is within the extended cap`);
  }
  assert.equal(ledgerLines(extend, 'B1').length, 17);
  handoff(extend, 'B1.18a');
  assertCapRefusal(before(extend, 'B1.18a'));
  rmSync(extend, { recursive: true, force: true });

  // Given each planner guard, When a command or write names the cap or extends a task, Then it is blocked; flucastr-handoff prepare is not.
  const denied = [
    `${wrapperPath} extend B1`,
    `"${wrapperPath}" extend B1`,
    `'${wrapperPath}' extend B1`,
    `${scriptPath} extend B1`,
    `"${scriptPath}"  extend B1`,
    'echo 9 > .git/flucastr-cap/B1',
    'ls .git/flucastr-handoffs',
    'cat .git/flucastr-handoffs/B1',
  ];
  const allowed = [`${wrapperPath} prepare B1`];
  const hookCall = (toolName, toolInput) => spawnSync('node', [hookPath], { input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }), encoding: 'utf8', env }).status;
  for (const command of denied) assert.equal(hookCall('Bash', { command }), 2, `claude guard must block: ${command}`);
  for (const command of allowed) assert.equal(hookCall('Bash', { command }), 0, `claude guard must allow: ${command}`);
  assert.equal(hookCall('Write', { file_path: '/repo/.git/flucastr-cap/B1', content: '9' }), 2, 'claude guard must block a write to the cap');
  assert.equal(hookCall('Edit', { file_path: '.git/flucastr-handoffs/B1', old_string: '', new_string: 'x' }), 2, 'claude guard must block an edit of the ledger');

  const extensionModule = await import(pathToFileURL(extensionPath).href);
  const handlers = new Map();
  extensionModule.default({ on: (event, handler) => handlers.set(event, handler) });
  const decide = async (toolName, input) => handlers.get('tool_call')({ toolName, input });
  for (const command of denied) assert.equal((await decide('bash', { command }))?.block, true, `pi guard must block: ${command}`);
  for (const command of allowed) assert.equal(await decide('bash', { command }), undefined, `pi guard must allow: ${command}`);
  assert.equal((await decide('write', { path: '/repo/.git/flucastr-cap/B1', content: '9' }))?.block, true, 'pi guard must block a write to the cap');
  assert.equal((await decide('edit', { path: '.git/flucastr-handoffs/B1', edits: [] }))?.block, true, 'pi guard must block an edit of the ledger');

  // Given a task that already had 8 handoff files before the cap existed (no ledger), When before of a new one, Then refused.
  const old = newRepo('old');
  for (const id of eightIds) handoff(old, id);
  handoff(old, 'B10.1');
  handoff(old, 'B1.9a');
  assertCapRefusal(before(old, 'B1.9a'));
  rmSync(old, { recursive: true, force: true });

  // Given the directives, Then autonomy.md lists the cap as a stop and delegating.md says what to do, within 4000 bytes.
  assert.ok(readFileSync(join(kit, 'directives/autonomy.md'), 'utf8').includes('5. the handoff cap is reached.'), 'autonomy.md lacks the cap stop');
  const delegating = readFileSync(join(kit, 'directives/delegating.md'), 'utf8');
  assert.ok(delegating.includes('- A task takes at most 8 handoffs, subtasks and retries included; prepare refuses the next. Then say what works and what is missing, and let the person close with what works, cut scope or continue; only they extend it. The task may stay open; no handoff or small change for it meanwhile.'), 'delegating.md lacks the cap bullet');
  assert.ok(statSync(join(kit, 'directives/delegating.md')).size <= 4000, 'delegating.md exceeds 4000 bytes');

  console.log('handoff cap passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
