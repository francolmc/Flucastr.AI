import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// B117: a task takes at most 16 handoffs not accepted (cap, B145; B158.1); from 8 a new record says to change approach; only the person raises it, in a terminal. Temporary repositories only.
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
// B168.1: many handoffs in a row without product are now stopped earlier (stall-limit.test.mjs). These cases are about the
// cap, so each `before` follows a simulated accepted product change: a ledger line that is known, ends in ok and is not counted.
const progressLine = 'progress - ok';
const before = (repo, id) => {
  const ledger = join(repo, '.git/flucastr-handoffs/B1');
  if (existsSync(ledger)) writeFileSync(ledger, `${progressLine}\n`, { flag: 'a' });
  return scopeRun(repo, 'before', id);
};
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
// The person's extend also writes a line that only starts the B168.1 count again.
const ledgerLines = (repo, task) => readFileSync(join(repo, '.git/flucastr-handoffs', task), 'utf8').trim().split('\n')
  .filter((line) => line !== progressLine && line !== 'extended - ok');
const capFile = (repo, task) => join(repo, '.git/flucastr-cap', task);
// Distinct subtasks (B1.1a, B1.2b, ...), so the subtask limit never refuses them; the n-th handoff of B1.
const idOf = (n) => `B1.${n}${n % 2 ? 'a' : 'b'}`;
const sixteenIds = Array.from({ length: 16 }, (_, i) => idOf(i + 1));
const notAcceptedIds = Array.from({ length: 15 }, (_, i) => idOf(i + 2));
const assertCapRefusal = (r) => {
  assert.equal(r.code, 2, r.out);
  for (const phrase of ['handoff cap', 'could not be solved', 'recommend']) assert.ok(r.out.includes(phrase), `missing "${phrase}": ${r.out}`);
  assert.ok(!r.out.includes('extend'), `the refusal never names the extend command: ${r.out}`);
  assert.ok(!r.out.includes('change approach'), `the refusal is not the notice: ${r.out}`);
};
const fillToCap = (repo) => {
  for (const id of sixteenIds) {
    handoff(repo, id);
    assert.equal(before(repo, id).code, 0, `recording ${id} must pass`);
  }
};

try {
  // B158.1: Given 8 counted handoffs, When before records the next, Then exit 0 and the output says change approach; below 9 there is no notice.
  const notice = newRepo('notice');
  for (const id of sixteenIds.slice(0, 8)) {
    handoff(notice, id);
    const r = before(notice, id);
    assert.equal(r.code, 0, r.out);
    assert.ok(!r.out.includes('change approach'), `no notice below 9 counted: ${r.out}`);
  }
  for (const id of sixteenIds.slice(8)) {
    handoff(notice, id);
    const r = before(notice, id);
    assert.equal(r.code, 0, r.out);
    assert.ok(r.out.includes('change approach'), `notice from 8 counted: ${r.out}`);
  }
  assert.equal(ledgerLines(notice, 'B1').length, 16, 'the 16 recorded handoffs are in the ledger');
  handoff(notice, idOf(17));
  assertCapRefusal(before(notice, idOf(17)));
  assert.equal(recordExists(notice, idOf(17)), false, 'a refused before must not record');
  rmSync(notice, { recursive: true, force: true });

  // Given 16 handoffs of B1, When before of the 17th, Then exit 2, nothing recorded; the message names the cap and nothing to extend.
  const repo = newRepo('cap');
  fillToCap(repo);
  assert.equal(ledgerLines(repo, 'B1').length, 16, 'the ledger holds one line per recorded handoff');
  handoff(repo, idOf(17));
  assertCapRefusal(before(repo, idOf(17)));
  assert.equal(recordExists(repo, idOf(17)), false, 'a refused before must not record');

  // Given a recorded ID, When clear and before without changing its .md, Then it passes and the ledger does not grow.
  assert.equal(scopeRun(repo, 'clear', idOf(2)).code, 0);
  assert.equal(before(repo, idOf(2)).code, 0, 'an ID already in the ledger with the same .md passes');
  assert.equal(ledgerLines(repo, 'B1').length, 16, 'the ledger must not duplicate a line');
  // With its .md changed it counts as another handoff, so the full cap refuses it.
  handoff(repo, idOf(2), 'changed after the record\n');
  assert.equal(scopeRun(repo, 'clear', idOf(2)).code, 0);
  assertCapRefusal(before(repo, idOf(2)));

  // Given the 16 .md files deleted and B1.1.approach.md rewritten, When before of the 17th, Then still refused.
  for (const id of sixteenIds) rmSync(join(repo, 'docs/handoffs', `${id}.md`));
  mkdirSync(join(repo, 'docs/handoffs'), { recursive: true });
  writeFileSync(join(repo, 'docs/handoffs/B1.1.approach.md'), '# B1.1 approach\n\nSet by the planner: 2026-12-26\n');
  assertCapRefusal(before(repo, idOf(17)));
  assert.equal(recordExists(repo, idOf(17)), false);
  rmSync(repo, { recursive: true, force: true });

  // Given the cap reached, When flucastr-scope or flucastr-handoff extend runs without a terminal, Then exit 2 and still refused.
  const extend = newRepo('extend');
  fillToCap(extend);
  handoff(extend, idOf(17));
  assertCapRefusal(before(extend, idOf(17)));
  const noTerminalScope = scopeRun(extend, 'extend', 'B1');
  assert.equal(noTerminalScope.code, 2, noTerminalScope.out);
  assert.ok(noTerminalScope.out.includes('terminal'), noTerminalScope.out);
  const noTerminalWrapper = wrapperRun(extend, 'extend', 'B1');
  assert.equal(noTerminalWrapper.code, 2, noTerminalWrapper.out);
  assert.equal(existsSync(capFile(extend, 'B1')), false, 'a refused extend must not set the cap');
  assertCapRefusal(before(extend, idOf(17)));

  // Given the cap reached, When flucastr-handoff extend B1 runs in a terminal, Then the cap is the counted 17 (the 16 recorded and the
  // refused B1.17a file) plus 8 = 25: 8 more handoffs after those 17 pass, and the next one is refused.
  const terminal = run('script', ['-qec', `bash '${wrapperPath}' extend B1`, '/dev/null'], extend);
  assert.equal(terminal.code, 0, terminal.out);
  assert.equal(readFileSync(capFile(extend, 'B1'), 'utf8').trim(), '25');
  // B168.1: it also starts the count of handoffs without product again.
  assert.ok(readFileSync(join(extend, '.git/flucastr-handoffs/B1'), 'utf8').endsWith('extended - ok\n'), 'extend writes its ledger line');
  for (let n = 17; n <= 25; n += 1) {
    const id = idOf(n);
    if (n > 17) handoff(extend, id);
    assert.equal(before(extend, id).code, 0, `${id} is within the extended cap`);
  }
  assert.equal(ledgerLines(extend, 'B1').length, 25);
  handoff(extend, idOf(26));
  assertCapRefusal(before(extend, idOf(26)));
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

  // Given a task that already had 16 handoff files before the cap existed (no ledger), When before of a new one, Then refused.
  const old = newRepo('old');
  for (const id of sixteenIds) handoff(old, id);
  handoff(old, 'B10.1');
  handoff(old, idOf(17));
  assertCapRefusal(before(old, idOf(17)));
  rmSync(old, { recursive: true, force: true });

  // B145: an accepted handoff (flucastr-handoff accept: validated marks its ledger line with " ok") does not count against the cap;
  // a handoff not accepted still does. Each accept needs a completed report, written after its record.
  const recordOk = (repo, id) => {
    handoff(repo, id);
    const r = before(repo, id);
    assert.equal(r.code, 0, `recording ${id} must pass: ${r.out}`);
  };
  const accept = (repo, id) => {
    writeFileSync(join(repo, 'docs/handoffs', `${id}.report.md`), `# ${id} Report\n\n**Status:** completed\n`);
    // B146.1: accept needs flucastr-quality mutate's mark on the current changes; no test command here, so mutate says "not run".
    const m = run('node', [join(kit, 'bin/flucastr-quality'), 'mutate', id], repo);
    assert.ok(existsSync(join(repo, '.git/flucastr-quality', id)), `mutate must write its review mark: ${m.out}`);
    const r = wrapperRun(repo, 'accept', id);
    assert.equal(r.code, 0, `accepting ${id} must pass: ${r.out}`);
  };

  // Given 16 accepted handoffs, When before of the 17th, Then exit 0.
  const accepted16 = newRepo('accepted16');
  for (const id of sixteenIds) {
    recordOk(accepted16, id);
    accept(accepted16, id);
  }
  assert.ok(ledgerLines(accepted16, 'B1').every((line) => line.endsWith(' ok')), 'each accepted handoff marks its ledger line with " ok"');
  handoff(accepted16, 'B1.17');
  assert.equal(before(accepted16, 'B1.17').code, 0, 'sixteen accepted handoffs do not reach the cap');
  rmSync(accepted16, { recursive: true, force: true });

  // Given 3 accepted and 15 not accepted, When recording one more, Then exit 0; the next one is refused, and the message says not accepted.
  const mixed = newRepo('mixed');
  for (const id of sixteenIds.slice(0, 3)) {
    recordOk(mixed, id);
    accept(mixed, id);
  }
  for (let n = 4; n <= 18; n += 1) recordOk(mixed, idOf(n));
  recordOk(mixed, idOf(19));
  handoff(mixed, idOf(20));
  const mixedRefused = before(mixed, idOf(20));
  assertCapRefusal(mixedRefused);
  assert.ok(mixedRefused.out.includes('not accepted'), mixedRefused.out);
  assert.equal(recordExists(mixed, idOf(20)), false, 'a refused before must not record');
  rmSync(mixed, { recursive: true, force: true });

  // Given an ID recorded, not accepted, then its .md changed, recorded again and accepted, Then the first record still counts.
  const again = newRepo('again');
  recordOk(again, idOf(1));
  assert.equal(scopeRun(again, 'clear', idOf(1)).code, 0);
  handoff(again, idOf(1), 'changed after the record\n');
  assert.equal(before(again, idOf(1)).code, 0, 'the changed handoff is recorded again');
  accept(again, idOf(1));
  const againLines = ledgerLines(again, 'B1');
  assert.equal(againLines.length, 2, 'two ledger lines: the first record and the second');
  assert.equal(againLines[0].endsWith(' ok'), false, 'the first record is not accepted');
  assert.equal(againLines[1].endsWith(' ok'), true, 'the accepted record is marked');
  for (const id of notAcceptedIds) recordOk(again, id);
  handoff(again, idOf(17));
  assertCapRefusal(before(again, idOf(17)));
  rmSync(again, { recursive: true, force: true });

  // Given 16 not accepted and one accepted, When before of the accepted ID with unchanged .md, Then refused.
  const onAccepted = newRepo('on-accepted');
  recordOk(onAccepted, idOf(1));
  accept(onAccepted, idOf(1));
  for (const id of [...notAcceptedIds, idOf(17)]) recordOk(onAccepted, id);
  assertCapRefusal(before(onAccepted, idOf(1)));
  assert.equal(recordExists(onAccepted, idOf(1)), false, 'a refused before must not record');
  rmSync(onAccepted, { recursive: true, force: true });

  // Given an accepted handoff whose .md is then deleted, Then it still does not count: 15 more not accepted and the 16th pass.
  const deleted = newRepo('deleted');
  recordOk(deleted, idOf(1));
  accept(deleted, idOf(1));
  rmSync(join(deleted, `docs/handoffs/${idOf(1)}.md`));
  for (const id of notAcceptedIds) recordOk(deleted, id);
  recordOk(deleted, idOf(17));
  handoff(deleted, idOf(18));
  assertCapRefusal(before(deleted, idOf(18)));
  rmSync(deleted, { recursive: true, force: true });

  console.log('handoff cap passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
