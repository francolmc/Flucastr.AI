import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// B141.3, B157.1: started tasks never refuse a branch; a task branch with uncommitted product changes blocks a new one.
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
// Four open tasks, each with a sheet; B26 also has a ticked subtask. All four are started, and none may refuse a branch.
const backlog = () => `# Backlog

## Must
- [ ] B26 Started task
  - [x] B26.1 Done subtask
- [ ] B39 Open task
- [ ] B40 Open task
- [ ] B41 Open task

## Done
- [ ] B7 Listed under Done
`;
const sheets = { B26: '# B26\n\n## State\nWorking.\n', B39: '# B39\n', B40: '# B40\n', B41: '# B41\n' };
// A git repository on the given branch; `committed` files are in the one commit, files written afterwards stay uncommitted.
const repo = (name, branch, { committed = {} } = {}) => {
  const root = join(temp, name);
  mkdirSync(root, { recursive: true });
  git(root, ['init', '-q']);
  git(root, ['symbolic-ref', 'HEAD', `refs/heads/${branch}`]);
  git(root, ['config', 'user.email', 'fixture@example.invalid']);
  git(root, ['config', 'user.name', 'fixture']);
  write(root, 'BACKLOG.md', backlog());
  for (const [id, sheet] of Object.entries(sheets)) write(root, `docs/tasks/${id}.md`, sheet);
  for (const [path, text] of Object.entries(committed)) write(root, path, text);
  git(root, ['add', '-A']);
  git(root, ['commit', '-q', '-m', 'fixture']);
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
  // B157.1: clean main with four started tasks (B26 ticked): every branch-creating form is allowed by both guards.
  const started = repo('started', 'main');
  const allowedCommands = [
    'git switch -c feature/b50-x',
    'git checkout -b feature/b50-x',
    'git switch -q -c feature/b50-x',
    'git -c user.name=fixture switch -c feature/b50-x',
    'git status && git switch -c feature/b50-x',
    `git -C ${started} switch --create feature/b50-x`,
  ];
  for (const command of allowedCommands) {
    assert.equal(hookRun(command, started).status, 0, `${command} must be allowed`);
    assert.equal(branchRefusal(command, started), undefined, command);
    assert.equal(blockedToolCall('bash', { command }, started), undefined, `Pi: ${command}`);
  }
  assert.equal(hookRun('git switch main', started).status, 0, 'a switch to main is allowed');
  assert.equal(hookRun('git status', started).status, 0, 'status is allowed');

  // Dirty task branch fix/x with product changes: modified tracked files (src/a, src/BACKLOG.md, docs-x/a) refuse.
  const dirtyFix = repo('dirty-fix', 'fix/x', { committed: { 'src/a': 'committed\n', 'src/BACKLOG.md': 'committed\n', 'docs-x/a': 'committed\n' } });
  write(dirtyFix, 'src/a', 'changed\n');
  write(dirtyFix, 'src/BACKLOG.md', 'changed\n');
  write(dirtyFix, 'docs-x/a', 'changed\n');
  const dirtyResult = hookRun('git switch -c feature/y', dirtyFix);
  assert.equal(dirtyResult.status, 2);
  assert.match(dirtyResult.stderr, /^Flucastr planner guard: branch fix\/x has uncommitted changes: finish its task and ask the person to commit before opening another branch\./);
  assert.equal(blockedToolCall('bash', { command: 'git checkout -b feature/y' }, dirtyFix)?.startsWith('branch fix/x has uncommitted changes'), true);
  // A subfolder BACKLOG.md is product, and so is an untracked product file.
  const nested = repo('nested-backlog', 'fix/x', { committed: { 'src/BACKLOG.md': 'committed\n' } });
  write(nested, 'src/BACKLOG.md', 'changed\n');
  assert.equal(hookRun('git switch -c feature/y', nested).status, 2, 'a subfolder BACKLOG.md blocks');
  const untracked = repo('untracked-fix', 'fix/x');
  write(untracked, 'src/new.txt', 'untracked\n');
  assert.equal(hookRun('git switch -c feature/y', untracked).status, 2, 'an untracked product file blocks');

  // Only the planner's control files (root BACKLOG.md, root AGENTS.md, anything under docs/, untracked too): allowed
  // from the root and from a subfolder.
  const control = repo('control-fix', 'fix/x');
  write(control, 'BACKLOG.md', 'edited\n');
  write(control, 'AGENTS.md', 'new\n');
  write(control, 'docs/handoffs/B10.md', '# B10\n');
  write(control, 'docs/x/notes.md', 'notes\n');
  mkdirSync(join(control, 'src/deep'), { recursive: true });
  for (const cwd of [control, join(control, 'src/deep')]) {
    assert.equal(hookRun('git switch -c feature/y', cwd).status, 0, `control files only: allowed from ${cwd}`);
    assert.equal(branchRefusal('git switch -c feature/y', cwd), undefined, cwd);
  }

  // Same task: dirty fix/b26-a may branch for B26 in any case; B261 is not B26, so it is refused.
  const sameTask = repo('same-task', 'fix/b26-a');
  write(sameTask, 'src/new.txt', 'untracked\n');
  assert.equal(hookRun('git switch -c feature/B26-b', sameTask).status, 0, 'a branch naming B26 is allowed');
  assert.equal(hookRun('git switch -c feature/b261', sameTask).status, 2, 'B261 does not name B26');
  // An ID with a zero is read whole: dirty fix/b40-a may branch again for B40.
  const zeroId = repo('zero-id', 'fix/b40-a');
  write(zeroId, 'src/new.txt', 'untracked\n');
  assert.equal(hookRun('git switch -c feature/b40-b', zeroId).status, 0, 'a branch naming B40 is allowed');

  // The -C folder is resolved against cwd: from a folder that is not the repository, -C still finds the dirty branch.
  assert.equal(hookRun(`git -C ${dirtyFix} switch -c feature/y`, temp).status, 2, '-C resolves the task branch');
  assert.equal(hookRun('git -C dirty-fix switch -c feature/y', temp).status, 2, 'a relative -C resolves against cwd');
  assert.equal(hookRun('git -C nowhere switch -c feature/y', temp).status, 0, 'a folder that is not a repository is allowed');

  // Dirty main: allowed.
  const dirtyMain = repo('dirty-main', 'main');
  write(dirtyMain, 'src/new.txt', 'uncommitted\n');
  assert.equal(hookRun('git switch -c feature/y', dirtyMain).status, 0, 'a dirty main is allowed');

  // No cwd: nothing is refused, as before. Also a folder without a git repository is allowed.
  assert.equal(hookRun('git switch -c feature/y', undefined).status, 0, 'no cwd: allowed');
  assert.equal(branchRefusal('git switch -c feature/y', undefined), undefined);
  assert.equal(blockedToolCall('bash', { command: 'git switch -c feature/y' }), undefined, 'Pi without cwd: allowed');
  const bare = join(temp, 'bare');
  mkdirSync(bare);
  assert.equal(hookRun('git switch -c feature/y', bare).status, 0, 'no git repository: allowed');

  console.log('B141.3, B157.1 branch guard checks passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
