import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// B141.3: no branch for another task while a task is started; a task branch with uncommitted changes blocks a new one.
const kit = resolve(new URL('..', import.meta.url).pathname);
const hook = join(kit, 'hooks/claude-planner-guard.mjs');
const extension = join(kit, 'extensions/planner-guard.ts');
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b141-3-'));
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
const gitEnv = { ...process.env, HOME: temp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd, args) => {
  const result = run('git', args, { cwd, env: gitEnv });
  assert.equal(result.status, 0, `git ${args.join(' ')}: ${result.stderr}`);
  return result.stdout;
};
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
`;
// A git repository on the given branch with one commit; files written afterwards stay uncommitted.
const repo = (name, branch, { text = backlog(), sheet, commit = true } = {}) => {
  const root = join(temp, name);
  mkdirSync(root, { recursive: true });
  git(root, ['init', '-q']);
  git(root, ['symbolic-ref', 'HEAD', `refs/heads/${branch}`]);
  git(root, ['config', 'user.email', 'fixture@example.invalid']);
  git(root, ['config', 'user.name', 'fixture']);
  if (commit) {
    write(root, 'BACKLOG.md', text);
    if (sheet !== undefined) write(root, 'docs/tasks/B26.md', sheet);
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '-m', 'fixture']);
  }
  return root;
};
// Claude's PreToolUse event for a Bash command in cwd; the hook's exit status and stderr.
const hookRun = (command, cwd) => run('node', [hook], {
  input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, ...(cwd === undefined ? {} : { cwd }) }),
  encoding: 'utf8',
});
const { branchRefusal } = await import(pathToFileURL(join(kit, 'hooks/open-task.mjs')));
const extensionModule = await import(pathToFileURL(extension));
const blockedToolCall = extensionModule.blockedToolCall;

try {
  // Started B26 (ticked subtask): the Claude hook refuses every branch-creating form, naming B26 and Parked:.
  const started = repo('started', 'main', { text: backlog() });
  const refusedCommands = [
    'git switch -c feature/install-server',
    'git checkout -b feature/install-server',
    'git switch -q -c feature/install-server',
    'git -c user.name=fixture switch -c feature/install-server',
    'git status && git switch -c feature/install-server',
    `git -C ${started} switch --create feature/install-server`,
  ];
  for (const command of refusedCommands) {
    const result = hookRun(command, started);
    assert.equal(result.status, 2, `${command} must be refused`);
    assert.match(result.stderr, /^Flucastr Claude planner guard: task B26 is started and not Done/, command);
    assert.match(result.stderr, /Parked:/, command);
    assert.equal(branchRefusal(command, started).startsWith('task B26 is started and not Done'), true, command);
    assert.equal(blockedToolCall('bash', { command }, started)?.startsWith('task B26 is started'), true, `Pi: ${command}`);
  }

  // The -C folder is resolved against cwd: from a folder that is not the repository, -C still finds B26.
  assert.equal(hookRun(`git -C ${started} switch -c feature/install-server`, temp).status, 2, '-C resolves the started task');
  assert.equal(hookRun('git -C started switch -c feature/install-server', temp).status, 2, 'a relative -C resolves against cwd');
  assert.equal(hookRun('git -C nowhere switch -c feature/install-server', temp).status, 0, 'a folder that is not a repository is allowed');

  // Allowed while B26 is started: a branch named for B26 in any case, the switch to main, and status.
  for (const command of ['git switch -c feature/b26-install', 'git switch -c docs/B26.1-notes', 'git switch main', 'git status']) {
    assert.equal(hookRun(command, started).status, 0, `${command} must be allowed`);
    assert.equal(branchRefusal(command, started), undefined, command);
  }
  // A longer ID does not name B26: B26 is not B2.
  assert.equal(branchRefusal('git switch -c feature/b261', started)?.startsWith('task B26 is started'), true);

  // A Parked: line in the sheet ends the started task: the same branch is allowed on main.
  const parked = repo('parked', 'main', { sheet: '# B26\n\nParked: waiting for the person.\n' });
  assert.equal(hookRun('git switch -c feature/install-server', parked).status, 0, 'a parked task does not block');
  // A task sheet without Parked: keeps the task started (sheet alone counts).
  const sheetOnly = repo('sheet-only', 'main', { text: backlog(false), sheet: '# B26\n\n## State\nWorking.\n' });
  assert.equal(hookRun('git switch -c feature/install-server', sheetOnly).status, 2);

  // No started task, task branch fix/x with uncommitted or untracked files: refused.
  const clean = backlog(false);
  const dirty = repo('dirty-fix', 'fix/x', { text: clean.replace('- [ ] B26 Started task\n', '') });
  write(dirty, 'README.md', 'uncommitted\n');
  const dirtyResult = hookRun('git switch -c feature/install-server', dirty);
  assert.equal(dirtyResult.status, 2);
  assert.match(dirtyResult.stderr, /^Flucastr Claude planner guard: branch fix\/x has uncommitted changes: finish its task and ask the person to commit before opening another branch\./);
  assert.equal(blockedToolCall('bash', { command: 'git checkout -b feature/install-server' }, dirty)?.startsWith('branch fix/x has uncommitted changes'), true);
  // Untracked files alone count too, and so do modified tracked files.
  const tracked = repo('tracked-fix', 'fix/x', { text: clean.replace('- [ ] B26 Started task\n', '') });
  write(tracked, 'BACKLOG.md', `${clean.replace('- [ ] B26 Started task\n', '')}\nedited\n`);
  assert.equal(hookRun('git switch -c feature/install-server', tracked).status, 2, 'a modified tracked file blocks');

  // No started task, clean fix/x: allowed. Dirty main: allowed.
  const cleanFix = repo('clean-fix', 'fix/x', { text: clean.replace('- [ ] B26 Started task\n', '') });
  assert.equal(hookRun('git switch -c feature/install-server', cleanFix).status, 0, 'a clean task branch is allowed');
  const dirtyMain = repo('dirty-main', 'main', { text: clean.replace('- [ ] B26 Started task\n', '') });
  write(dirtyMain, 'README.md', 'uncommitted\n');
  assert.equal(hookRun('git switch -c feature/install-server', dirtyMain).status, 0, 'a dirty main is allowed');

  // No cwd: nothing is refused, as before. Also a folder without BACKLOG.md or a git repository is allowed.
  assert.equal(hookRun('git switch -c feature/install-server', undefined).status, 0, 'no cwd: allowed');
  assert.equal(branchRefusal('git switch -c feature/install-server', undefined), undefined);
  assert.equal(blockedToolCall('bash', { command: 'git switch -c feature/install-server' }), undefined, 'Pi without cwd: allowed');
  const bare = join(temp, 'bare');
  mkdirSync(bare);
  assert.equal(hookRun('git switch -c feature/install-server', bare).status, 0, 'no git repository: allowed');

  console.log('B141.3 branch guard checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
