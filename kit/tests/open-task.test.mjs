import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// B141.2: a started task blocks a ✅ reply and another task's handoff.
const kit = resolve(new URL('..', import.meta.url).pathname);
const cli = join(kit, 'hooks/open-task.mjs');
const handoff = join(kit, 'bin/flucastr-handoff');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b141-2-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
const write = (root, path, text) => {
  mkdirSync(join(root, path, '..'), { recursive: true });
  writeFileSync(join(root, path), text);
};
const backlog = (subtask = true) => `# Backlog

## Must
- [ ] B26 Started task
${subtask ? '  - [x] B26.1 Done subtask\n' : ''}- [ ] B10 Not started

## Done
- [ ] B7 Listed under Done

## Won't
- [ ] B8 Listed under Won't
`;
const fixture = (name, text, sheets = {}) => {
  const root = join(temp, name);
  write(root, 'BACKLOG.md', text);
  for (const [id, sheet] of Object.entries(sheets)) write(root, `docs/tasks/${id}.md`, sheet);
  return root;
};
const cliIds = (folder) => {
  const result = run(process.execPath, [cli, folder]);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
};

try {
  // Ticked subtask: prints only the started open task, not B10 (no sheet, no subtask).
  const ticked = fixture('ticked', backlog());
  assert.equal(cliIds(ticked), 'B26\n');
  mkdirSync(join(ticked, 'src/deep'), { recursive: true });
  assert.equal(cliIds(join(ticked, 'src/deep')), 'B26\n', 'a subfolder finds the nearest BACKLOG.md');

  // Task sheet instead of a ticked subtask.
  const sheet = fixture('sheet', backlog(false), { B26: '# B26\n\n## State\nWorking.\n' });
  assert.equal(cliIds(sheet), 'B26\n');

  // A Parked: line in the sheet excludes the task, in both forms.
  assert.equal(cliIds(fixture('parked', backlog(), { B26: '# B26\n\nParked: waiting for the person.\n' })), '');
  assert.equal(cliIds(fixture('parked-bold', backlog(), { B26: '# B26\n\n**Parked:** waiting for the person.\n' })), '');

  // Done and Won't tasks never print, even with a sheet.
  const closed = fixture('closed', backlog(false), { B7: '# B7\n', B8: '# B8\n', B26: '# B26\n' });
  assert.equal(cliIds(closed), 'B26\n');

  // No BACKLOG.md anywhere above: nothing.
  const bare = join(temp, 'bare/deeper');
  mkdirSync(bare, { recursive: true });
  assert.equal(cliIds(bare), '');

  // The stop hook: a ✅ reply with a started task is refused with openTaskMessage; ❓ is not.
  const { handoverReply, openTaskMessage } = await import(pathToFileURL(join(kit, 'hooks/turn-handover.mjs')));
  const expected = 'Flucastr: task B26 is started and not Done, so the reply cannot end with ✅. Finish it; do not start or propose another task or branch. If it is blocked, end with "❓" asking the person how to unblock it or whether to park it (only with their yes: a "Parked: <reason>" line in docs/tasks/<ID>.md).';
  assert.equal(openTaskMessage(['B26']), expected);
  assert.equal(handoverReply('x\n✅ done', undefined, ticked), openTaskMessage(['B26']));
  assert.equal(handoverReply('x\n❓ question', undefined, ticked), undefined);
  assert.equal(handoverReply('x\n✅ done', ['job'], ticked), undefined, 'running background work keeps ✅ valid');
  assert.equal(handoverReply('x\n✅ done', undefined, join(temp, 'bare')), undefined, 'no BACKLOG.md: ✅ ends');
  assert.equal(handoverReply('x\n✅ done', undefined, undefined), undefined, 'no cwd: ✅ ends');
  assert.equal(handoverReply('x\n✅ done', undefined, sheet), openTaskMessage(['B26']), 'a sheet alone also blocks ✅');
  assert.equal(handoverReply('x\n✅ done', undefined, fixture('clean', backlog(false))), undefined, 'no started task: ✅ ends');

  // flucastr-handoff prepare: another started task refuses it and records nothing; the same task is not refused.
  const gitEnv = { ...process.env, HOME: temp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const repo = join(temp, 'repo');
  mkdirSync(repo);
  for (const args of [['init', '-q'], ['config', 'user.email', 'fixture@example.invalid'], ['config', 'user.name', 'fixture'], ['commit', '-q', '--allow-empty', '-m', 'fixture']]) {
    assert.equal(run('git', args, { cwd: repo, env: gitEnv }).status, 0);
  }
  write(repo, 'BACKLOG.md', backlog());
  write(repo, 'docs/tasks/B26.md', '# B26\n');
  const sheetFor = (id) => `# ${id} Fixture\n\n## Goal\nWork.\n\n## Areas\n- \`src/a.txt\`\n\n## Scenarios\n- **Given** a, **When** b, **Then** c.\n\n## Check\n- none — fixture\n`;
  write(repo, 'docs/handoffs/B10.md', sheetFor('B10'));
  write(repo, 'docs/handoffs/B26.2.md', sheetFor('B26.2'));
  const prepare = (id) => run('bash', [handoff, 'prepare', id], { cwd: repo, env: gitEnv, encoding: 'utf8' });
  const refused = prepare('B10');
  assert.equal(refused.status, 2, refused.stdout + refused.stderr);
  assert.match(refused.stderr, /task B26 is started/);
  assert.ok(refused.stderr.includes('a "Parked: <reason>" line in docs/tasks/B26.md'), refused.stderr);
  for (const path of ['flucastr-scope', 'flucastr-work', 'flucastr-check', 'flucastr-builder']) {
    const dir = run('git', ['rev-parse', '--git-path', path], { cwd: repo, encoding: 'utf8' }).stdout.trim();
    assert.equal(existsSync(resolve(repo, dir)), false, `a refused prepare records nothing: ${path}`);
  }
  const sameTask = prepare('B26.2');
  assert.doesNotMatch(sameTask.stderr, /is started and not Done/, 'B26.2 is not refused by the started-task rule');

  console.log('B141.2 open-task checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
