#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// B141.2: the started tasks of a project. Open: an unindented `- [ ] <ID> ` under Must, Should or Could.
// B157.2: Started: a ticked `- [x] <ID>.<n>` subtask exists; a task sheet docs/tasks/<ID>.md alone does not start it.
// A sheet line starting `Parked:` or `**Parked:**` excludes the task. Prints one ID per line (CLI).

const OPEN_SECTIONS = new Set(['Must', 'Should', 'Could']);

// The nearest folder at or above dir that holds BACKLOG.md, or undefined.
function projectRoot(dir) {
  let current = resolve(dir);
  for (;;) {
    if (existsSync(join(current, 'BACKLOG.md'))) return current;
    const parent = dirname(current);
    if (parent === current) return undefined;
    current = parent;
  }
}

// The started, open, unparked task IDs of the project around dir, in backlog order; [] when there is no BACKLOG.md.
export function startedTasks(dir) {
  if (typeof dir !== 'string' || dir === '') return [];
  const root = projectRoot(dir);
  if (root === undefined) return [];
  const lines = readFileSync(join(root, 'BACKLOG.md'), 'utf8').split('\n');
  const open = [];
  const ticked = new Set();
  let section = '';
  for (const line of lines) {
    const heading = /^##\s+(.+?)\s*$/.exec(line);
    if (heading) {
      section = heading[1];
      continue;
    }
    if (OPEN_SECTIONS.has(section)) {
      const task = /^- \[ \] ([A-Za-z]+[0-9]+)(?=\s|$)/.exec(line);
      if (task && !open.includes(task[1])) open.push(task[1]);
    }
    const subtask = /^\s*- \[[xX]\] ([A-Za-z]+[0-9]+)\.[0-9]+(?=\s|$)/.exec(line);
    if (subtask) ticked.add(subtask[1]);
  }
  const started = [];
  for (const id of open) {
    if (!ticked.has(id)) continue;
    const sheet = join(root, 'docs/tasks', `${id}.md`);
    if (existsSync(sheet) && readFileSync(sheet, 'utf8').split('\n').some((sheetLine) => /^(?:\*\*)?Parked:/.test(sheetLine))) continue;
    started.push(id);
  }
  return started;
}

// B141.3: the branch-creating git commands of a shell command, as { folder, name }: folder is the `-C` path or undefined.
// Commands split at shell separators; `git switch -c/-C/--create/--force-create` and `git checkout -b/-B` (also in a short
// cluster such as -qc) create a branch. Other git subcommands, including `git branch <name>`, are not parsed.
const SEPARATORS = /&&|\|\||[;|&()\n]/;
const WORDS = /"[^"]*"|'[^']*'|\S+/g;
const unquote = (word) => word.replace(/^(['"])(.*)\1$/, '$2');

function createsBranch(sub, args) {
  const letters = sub === 'switch' ? 'cC' : sub === 'checkout' ? 'bB' : '';
  if (letters === '') return false;
  return args.some((arg) => {
    if (sub === 'switch' && (arg === '--create' || arg === '--force-create')) return true;
    return /^-[A-Za-z]+$/.test(arg) && [...letters].some((letter) => arg.slice(1).includes(letter));
  });
}

function branchCreations(command) {
  const found = [];
  for (const segment of command.split(SEPARATORS)) {
    const words = (segment.match(WORDS) ?? []).map(unquote);
    const at = words.findIndex((word) => word === 'git' || word.endsWith('/git'));
    if (at === -1) continue;
    let folder;
    let index = at + 1;
    while (index < words.length && words[index].startsWith('-')) {
      if (words[index] === '-C') {
        folder = words[index + 1];
        index += 2;
      } else if (['-c', '--git-dir', '--work-tree'].includes(words[index])) {
        index += 2;
      } else {
        index += 1;
      }
    }
    const sub = words[index];
    const args = words.slice(index + 1);
    if (!createsBranch(sub, args)) continue;
    found.push({ folder, name: args.find((arg) => !arg.startsWith('-')) ?? '' });
  }
  return found;
}

// A started task is named by a branch that contains its ID in any case, not followed by a digit (B2 is not B26).
const namesTask = (name, id) => new RegExp(`${id}(?![0-9])`, 'i').test(name);

function git(folder, args) {
  return execFileSync('git', args, { cwd: folder, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

// B157.1: git facts only. A started task never refuses a branch. The planner's control
// files (root BACKLOG.md and AGENTS.md, anything under docs/) are not product changes and never refuse one.
const CONTROL_PATH = /^(?:BACKLOG\.md|AGENTS\.md|docs\/)/;
// The task IDs a branch name names (letters then digits, as in namesTask).
const branchIds = (name) => name.match(/[A-Za-z]+[0-9]+/g) ?? [];

// The refusal for a branch named `name` in folder: a task branch with uncommitted product changes, unless the new name
// names one of the branch's own task IDs. Any git error allows the branch.
function refuseBranch(folder, name) {
  try {
    const branch = git(folder, ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    if (!/^(?:feature|fix|chore|docs)\//.test(branch) || branchIds(branch).some((id) => namesTask(name, id))) return undefined;
    // --porcelain paths are relative to the repository root, so a subfolder cwd gives the same paths.
    const status = git(folder, ['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all']);
    const product = status
      .split('\0')
      .filter((entry) => entry !== '')
      .map((entry) => entry.slice(3))
      .filter((path) => !CONTROL_PATH.test(path));
    if (product.length > 0) {
      return `branch ${branch} has uncommitted changes: finish its task and ask the person to commit before opening another branch.`;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

// The reason a shell command that creates a branch is refused, or undefined. Without a cwd, nothing is refused.
export function branchRefusal(command, cwd) {
  if (typeof command !== 'string' || typeof cwd !== 'string' || cwd === '') return undefined;
  for (const { folder, name } of branchCreations(command)) {
    const reason = refuseBranch(folder === undefined ? cwd : resolve(cwd, folder), name);
    if (reason !== undefined) return reason;
  }
  return undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  for (const id of startedTasks(process.argv[2] ?? '.')) console.log(id);
}
