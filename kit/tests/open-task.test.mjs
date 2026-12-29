import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// B141.2: a started task blocks a ✅ reply. B157.1: it no longer blocks a handoff (only git facts do).
// B157.2: a started task has a ticked subtask; a task sheet alone does not start it.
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

  // B157.2: a task sheet without a ticked subtask does not start the task: nothing is printed.
  const sheet = fixture('sheet', backlog(false), { B26: '# B26\n\n## State\nWorking.\n' });
  assert.equal(cliIds(sheet), '', 'a sheet alone is not started');

  // A Parked: line in the sheet excludes the task, in both forms.
  assert.equal(cliIds(fixture('parked', backlog(), { B26: '# B26\n\nParked: waiting for the person.\n' })), '');
  assert.equal(cliIds(fixture('parked-bold', backlog(), { B26: '# B26\n\n**Parked:** waiting for the person.\n' })), '');

  // Done and Won't tasks never print, even with a sheet.
  const closed = fixture('closed', backlog(), { B7: '# B7\n', B8: '# B8\n', B26: '# B26\n' });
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
  assert.equal(handoverReply('x\n✅ done', undefined, closed), openTaskMessage(['B26']), 'a ticked task with a sheet blocks ✅');
  assert.equal(handoverReply('x\n✅ done', undefined, sheet), undefined, 'a sheet alone does not block ✅');
  assert.equal(handoverReply('x\n✅ done', undefined, fixture('clean', backlog(false))), undefined, 'no started task: ✅ ends');
  // B157.2: four open tasks, each with only a sheet, start nothing: ✅ is allowed.
  const fourSheets = fixture('four-sheets', '# Backlog\n\n## Must\n- [ ] B26 Open\n- [ ] B39 Open\n- [ ] B40 Open\n- [ ] B41 Open\n', {
    B26: '# B26\n',
    B39: '# B39\n',
    B40: '# B40\n',
    B41: '# B41\n',
  });
  assert.equal(cliIds(fourSheets), '', 'four sheet-only tasks print nothing');
  assert.equal(handoverReply('x\n✅ done', undefined, fourSheets), undefined, 'four sheet-only tasks: ✅ is allowed');

  // B157.1: flucastr-handoff prepare is refused only for git facts. A started task (B26) does not refuse another
  // task's handoff or the same task's subtask; an uncommitted product file does, and then nothing is recorded.
  const gitEnv = { ...process.env, HOME: temp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const sheetFor = (id) => `# ${id} Fixture\n\n## Goal\nWork.\n\n## Areas\n- \`src/a.txt\`\n\n## Scenarios\n- **Given** a, **When** b, **Then** c.\n\n## Check\n- none — fixture\n`;
  const makeRepo = (name) => {
    const folder = join(temp, name);
    mkdirSync(folder);
    for (const args of [['init', '-q'], ['config', 'user.email', 'fixture@example.invalid'], ['config', 'user.name', 'fixture'], ['commit', '-q', '--allow-empty', '-m', 'fixture']]) {
      assert.equal(run('git', args, { cwd: folder, env: gitEnv }).status, 0);
    }
    // Four started tasks (B26 with a ticked subtask and an open B26.2; B39, B40, B41 with a ticked subtask); B10 is not started.
    write(folder, 'BACKLOG.md', `# Backlog

## Must
- [ ] B26 Started task
  - [x] B26.1 Done subtask
  - [ ] B26.2 Open subtask
- [ ] B39 Started task
  - [x] B39.1 Done subtask
- [ ] B40 Started task
  - [x] B40.1 Done subtask
- [ ] B41 Started task
  - [x] B41.1 Done subtask
- [ ] B10 Not started

## Done
- [ ] B7 Listed under Done
`);
    for (const id of ['B26', 'B39', 'B40', 'B41']) write(folder, `docs/tasks/${id}.md`, `# ${id}\n`);
    write(folder, 'docs/handoffs/B10.md', sheetFor('B10'));
    write(folder, 'docs/handoffs/B26.2.md', sheetFor('B26.2'));
    return folder;
  };
  const prepare = (folder, id) => run('bash', [handoff, 'prepare', id], { cwd: folder, env: gitEnv, encoding: 'utf8' });

  const repo = makeRepo('repo');
  assert.equal(cliIds(repo), 'B26\nB39\nB40\nB41\n', 'the fixture has four started tasks');
  const passed = prepare(repo, 'B10');
  assert.equal(passed.status, 0, passed.stdout + passed.stderr);
  assert.match(passed.stdout, /prepared B10 /);
  assert.doesNotMatch(passed.stdout + passed.stderr, /started and not Done/, 'a started task does not refuse a handoff');
  const sameTask = prepare(repo, 'B26.2');
  assert.equal(sameTask.status, 0, sameTask.stdout + sameTask.stderr);

  const dirty = makeRepo('dirty');
  write(dirty, 'src/a.txt', 'uncommitted\n');
  const refused = prepare(dirty, 'B10');
  assert.equal(refused.status, 2, refused.stdout + refused.stderr);
  assert.match(refused.stderr, /uncommitted changes/);
  for (const path of ['flucastr-scope', 'flucastr-work', 'flucastr-check', 'flucastr-builder']) {
    const dir = run('git', ['rev-parse', '--git-path', path], { cwd: dirty, encoding: 'utf8' }).stdout.trim();
    assert.equal(existsSync(resolve(dirty, dir)), false, `a refused prepare records nothing: ${path}`);
  }

  console.log('B141.2, B157.1 open-task checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
