import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// B120: a handoff's ID is an open task or subtask line of BACKLOG.md under Must, Should or Could. Temporary repositories only.
const kit = resolve(new URL('..', import.meta.url).pathname);
const scriptPath = join(kit, 'bin/flucastr-scope');
const wrapperPath = join(kit, 'bin/flucastr-handoff');

const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-backlog-id-'));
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
const newRepo = (name, backlog) => {
  const repo = mkdtempSync(join(sandbox, `${name}-`));
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' }).status, 0, `git ${args.join(' ')}`);
  git('init', '-q');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'user.name', 'fixture');
  mkdirSync(join(repo, 'src'));
  writeFileSync(join(repo, 'src/a.txt'), 'a\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'fixture');
  if (backlog !== undefined) writeFileSync(join(repo, 'BACKLOG.md'), backlog);
  return repo;
};
const handoff = (repo, id) => {
  const path = join(repo, 'docs/handoffs', `${id}.md`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `# ${id} fixture\n\n## Areas\n- \`src/a.txt\`\n\n## Check\n- none — docs only\n`);
};
const recordExists = (repo, id) => existsSync(join(repo, '.git/flucastr-scope', id));
const ledgerExists = (repo) => existsSync(join(repo, '.git/flucastr-handoffs'));

const backlog = [
  '# Backlog',
  '',
  '## Must',
  '',
  '- [ ] B1 algo',
  '- [ ] B2 con subtareas',
  '  - [ ] B2.1 primer paso',
  '  - [x] B2.2 hecho',
  '- [ ] B3 padre',
  '  - [ ] B3.1 abierto',
  '- [x] B4 cerrado',
  '',
  '## Should',
  '',
  '- [ ] B5 abierto en Should',
  '',
  '## Won\'t',
  '',
  '- [ ] B6 descartado',
  '',
  '## Done',
  '',
  '- [x] B7 cerrada',
  '- [ ] B8 abierta bajo Done',
  '',
].join('\n');

// Given the ID is refused: exit 2, the message names the ID and BACKLOG.md, and nothing is recorded or written to the ledger.
const assertRefused = (repo, id, phrase) => {
  const r = before(repo, id);
  assert.equal(r.code, 2, `${id} must be refused: ${r.out}`);
  assert.ok(r.out.includes(id), `message must name ${id}: ${r.out}`);
  assert.ok(r.out.includes('BACKLOG.md'), `message must name BACKLOG.md: ${r.out}`);
  if (phrase) assert.ok(r.out.includes(phrase), `message must include "${phrase}": ${r.out}`);
  assert.equal(recordExists(repo, id), false, `${id} must not be recorded`);
  assert.equal(ledgerExists(repo), false, `${id} must write no ledger line`);
};
const assertAccepted = (repo, id) => {
  const r = before(repo, id);
  assert.equal(r.code, 0, `${id} must be accepted: ${r.out}`);
  assert.equal(recordExists(repo, id), true, `${id} must be recorded`);
};

try {
  // Given an open line with no subtasks, When before of it or of a retry, Then exit 0.
  assertAccepted(newRepo('b1', backlog), 'B1');
  assertAccepted(newRepo('b1-retry', backlog), 'B1a');

  // Given an open subtask line, When before of it or of a retry, Then exit 0.
  assertAccepted(newRepo('b21', backlog), 'B2.1');
  assertAccepted(newRepo('b21-retry', backlog), 'B2.1b');
  assertAccepted(newRepo('b31', backlog), 'B3.1');
  assertAccepted(newRepo('b5', backlog), 'B5');
  // Given an open indented line '  - [ ] B1.2 x', When before of B1.2 or B1.2b, Then exit 0.
  assertAccepted(newRepo('b12sub', '## Must\n\n  - [ ] B1.2 x\n'), 'B1.2');
  assertAccepted(newRepo('b12sub-retry', '## Must\n\n  - [ ] B1.2 x\n'), 'B1.2b');

  // Given a closed subtask line, When before of it, Then refused.
  assertRefused(newRepo('b22', backlog), 'B2.2');

  // Given a task with subtasks (open or closed), When before of it or of a retry, Then refused and the message says to use a subtask ID.
  assertRefused(newRepo('b2', backlog), 'B2', 'subtask ID');
  assertRefused(newRepo('b2-retry', backlog), 'B2a', 'subtask ID');
  assertRefused(newRepo('b3', backlog), 'B3', 'subtask ID');

  // Given a closed line, When before of it or of a retry, Then refused.
  assertRefused(newRepo('b4', backlog), 'B4');
  assertRefused(newRepo('b4-retry', backlog), 'B4a');

  // Given an open line under Won't or Done, When before of it, Then refused.
  assertRefused(newRepo('b6', backlog), 'B6');
  assertRefused(newRepo('b7', backlog), 'B7');
  assertRefused(newRepo('b8', backlog), 'B8');

  // Given an ID with no line, When before of it, Then refused.
  assertRefused(newRepo('b9', backlog), 'B9');

  // Given only B120 exists, When before of B12, Then refused: whole IDs are compared, not prefixes.
  assertRefused(newRepo('b12', '## Must\n\n- [ ] B120 largo\n'), 'B12');
  // Given only B1.20 exists, When before of B1.2 or B1.2b, Then refused.
  assertRefused(newRepo('b12dot', '## Must\n\n- [ ] B1.20 x\n'), 'B1.2');
  assertRefused(newRepo('b12dot-retry', '## Must\n\n- [ ] B1.20 x\n'), 'B1.2b');

  // Given a BACKLOG.md with Windows line endings, When before of an open ID, Then exit 0.
  assertAccepted(newRepo('crlf', backlog.replaceAll('\n', '\r\n')), 'B1');

  // Given no BACKLOG.md at the root, When before of any ID, Then it behaves as before this check.
  assertAccepted(newRepo('nobacklog'), 'B999');

  // Given the handoff prepare wrapper, When prepare of a refused ID, Then exit 2 and nothing is recorded; of an open ID, Then exit 0.
  const prepared = newRepo('prepare', backlog.replace('- [x] B2.2', '- [ ] B2.2'));
  handoff(prepared, 'B6');
  const refusedPrepare = wrapperRun(prepared, 'prepare', 'B6');
  assert.equal(refusedPrepare.code, 2, refusedPrepare.out);
  assert.ok(refusedPrepare.out.includes('B6') && refusedPrepare.out.includes('BACKLOG.md'), refusedPrepare.out);
  assert.equal(recordExists(prepared, 'B6'), false, 'a refused prepare must not record');
  assert.equal(ledgerExists(prepared), false, 'a refused prepare must write no ledger line');
  handoff(prepared, 'B1');
  const acceptedPrepare = wrapperRun(prepared, 'prepare', 'B1');
  assert.equal(acceptedPrepare.code, 0, acceptedPrepare.out);
  assert.equal(recordExists(prepared, 'B1'), true, 'an open ID prepared must be recorded');

  // Given the directive, Then delegating.md has the B120 bullet right after the first one.
  const delegating = readFileSync(join(kit, 'directives/delegating.md'), 'utf8').split('\n');
  const first = delegating.findIndex((line) => line.startsWith('- If the change fits "Small changes"'));
  assert.ok(first >= 0, 'delegating.md lacks its first bullet');
  assert.equal(
    delegating[first + 1],
    "- A handoff's ID is an open task or subtask line of `BACKLOG.md`, plus a letter on a retry; a task with subtasks takes theirs. `prepare` refuses any other.",
    'delegating.md lacks the BACKLOG ID bullet after the first one',
  );

  console.log('backlog ID check passed (temporary repositories only)');
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}
