#!/usr/bin/env node
// Builder write guard: an accident guard for file-editing tools. B171.2: a write inside the
// repository is allowed, including an ordinary project file outside the handoff's Areas. It is
// denied when: the path is outside the repository and the temporary folder; it is inside any
// .git folder (even when listed in Areas); it is a secret file (*.env, *.env.*, *.pem, *.key;
// not .env.example) or a planner record (root BACKLOG.md, AGENTS.md, docs/project.md,
// docs/memory.md, docs/backlog-archive.md, docs/tasks/, docs/handoffs/ except the builder's own
// report) outside Areas; or the handoff, its Areas or the record is missing or unusable.
// Accident guard only: it does not cover shell commands and it is not a sandbox. No dependencies
// beyond Node.
//
// B139.1: the handoff ID is FLUCASTR_BUILDER_ID when that variable is defined; otherwise
// the record that `flucastr-scope before` writes to the git file flucastr-builder. With
// `--subagent` (the planner's Claude session), only events of the builder agents are judged
// (agent_type flucastr-builder or flucastr-builder-retry), the record is always used, and
// CLAUDE_PROJECT_DIR gives the root when the event's cwd is a child repository of it.
// B149.3: Codex's apply_patch (tool_input.command is the patch) is judged by every file header
// of the patch (Add, Update, Delete, Move to) with the same Areas rules.
import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLAUDE_WRITE_TOOLS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit']);
const PI_WRITE_TOOLS = new Set(['write', 'edit']);
const CODEX_PATCH_TOOL = 'apply_patch';
const PATCH_HEADER = /^\s*\*\*\* (?:Add File|Update File|Delete File|Move to): (.*)$/;
const BUILDER_AGENTS = new Set(['flucastr-builder', 'flucastr-builder-retry']);
const RECORD_NAME = 'flucastr-builder';
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const AREA_LINE = /^- `([^`]+)`\s*$/;
const MAX_LINKS = 40;

class Deny extends Error {}
const deny = (message) => {
  throw new Deny(message);
};

// B149.3: every file header of an apply_patch command. A header is a line whose text (after any
// whitespace) starts with '*** Add File: ', '*** Update File: ', '*** Delete File: ' or '*** Move to: '.
// Lines starting with '+' or '-' are patch content, not headers. No string command, no header or an
// empty path denies.
function patchPaths(input) {
  const command = input && typeof input === 'object' ? input.command : undefined;
  if (typeof command !== 'string') deny('the apply_patch input has no string command');
  const paths = [];
  for (const line of command.split(/\r?\n/)) {
    const match = line.match(PATCH_HEADER);
    if (!match) continue;
    const path = match[1].trim();
    if (path === '') deny('an apply_patch file header has no path');
    paths.push(path);
  }
  if (paths.length === 0) deny('the apply_patch command names no file');
  return paths;
}

// Returns the target path fields of a write tool, or undefined for any other tool.
function targetFields(toolName, input) {
  if (toolName === CODEX_PATCH_TOOL) return patchPaths(input);
  const fields = CLAUDE_WRITE_TOOLS.has(toolName) ? ['file_path', 'notebook_path'] : PI_WRITE_TOOLS.has(toolName) ? ['path'] : undefined;
  if (!fields) return undefined;
  const object = input && typeof input === 'object' ? input : {};
  const present = fields.filter((field) => object[field] !== undefined).map((field) => object[field]);
  if (present.length === 0 || present.some((value) => typeof value !== 'string' || value === '')) {
    deny('the write tool input has no usable path field');
  }
  return present;
}

// Resolves a path the way the operating system will, without lexical '..' shortcuts
// taken before symlinks, and follows symlinks even when their targets do not exist.
function resolveReal(raw, depth = 0) {
  if (depth > MAX_LINKS) deny('too many symbolic links in the path');
  const parts = raw.split(sep).filter((segment, index) => index === 0 || (segment !== '' && segment !== '.'));
  for (let count = parts.length; count >= 1; count -= 1) {
    const prefix = count === 1 ? parts[0] || sep : parts.slice(0, count).join(sep);
    let real;
    try {
      real = realpathSync.native(prefix);
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
      continue;
    }
    if (count === parts.length) return real;
    const next = parts[count];
    const rest = parts.slice(count + 1);
    const nextPath = `${prefix === sep ? '' : prefix}${sep}${next}`;
    let stat = null;
    try {
      stat = lstatSync(nextPath);
    } catch {
      stat = null;
    }
    if (stat?.isSymbolicLink()) {
      const target = readlinkSync(nextPath);
      const base = isAbsolute(target) ? target : `${real}${sep}${target}`;
      return resolveReal([base, ...rest].join(sep), depth + 1);
    }
    if (rest.includes('..')) deny('a path below a missing directory cannot be verified');
    const tail = [next, ...rest];
    return real === sep ? `${sep}${tail.join(sep)}` : [real, ...tail].join(sep);
  }
  return raw;
}

function within(base, target) {
  const rel = relative(base, target);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function gitRoot(cwd, label = 'the working directory') {
  const result = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' });
  const root = result.status === 0 ? result.stdout.trim() : '';
  if (!root) deny(`no git repository at ${label}`);
  return root;
}

// B139.1: the root of a write. Without subagent mode, or without CLAUDE_PROJECT_DIR, it is the repository of cwd.
// With both, and cwd inside the project's repository (a child repository), it is the project's root, so Areas
// (main-root-relative) and the record are read there.
function rootOf(cwd, env, subagent) {
  const cwdRoot = gitRoot(cwd);
  const project = subagent && typeof env.CLAUDE_PROJECT_DIR === 'string' ? env.CLAUDE_PROJECT_DIR : '';
  if (!project) return cwdRoot;
  const projectRoot = gitRoot(resolve(project), 'CLAUDE_PROJECT_DIR');
  return within(resolveReal(projectRoot), resolveReal(cwdRoot)) ? projectRoot : cwdRoot;
}

// B139.1: the ID written by `flucastr-scope before` (git file flucastr-builder), or undefined when there is none.
function recordedId(root) {
  const located = spawnSync('git', ['rev-parse', '--git-path', RECORD_NAME], { cwd: root, encoding: 'utf8' });
  if (located.status !== 0 || !located.stdout.trim()) deny('the builder record cannot be located');
  try {
    return readFileSync(resolve(root, located.stdout.trim()), 'utf8').trim();
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

// B139.1: env wins when defined (even empty, which then fails the ID check); the subagent mode ignores it.
function builderId(state) {
  if (!state.subagent && state.env.FLUCASTR_BUILDER_ID !== undefined) return state.env.FLUCASTR_BUILDER_ID;
  const recorded = recordedId(state.root);
  if (recorded === undefined) {
    deny(state.subagent ? 'no builder record: flucastr-scope before has recorded no handoff' : 'FLUCASTR_BUILDER_ID is not set and there is no builder record');
  }
  return recorded;
}

// Reads the Areas section of docs/handoffs/<ID>.md with the same heading and line rules as
// kit/bin/flucastr-scope: lines not starting with '- ' are ignored (free text); a '- ' line
// that is not a single plain path ('.', '..', absolute, empty, labels) denies everything.
function readAreas(root, id) {
  let text;
  try {
    text = readFileSync(`${root}${sep}docs${sep}handoffs${sep}${id}.md`, 'utf8');
  } catch {
    deny(`handoff docs/handoffs/${id}.md not found`);
  }
  const areas = [];
  let inAreas = false;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('## Areas')) {
      inAreas = true;
      continue;
    }
    if (line.startsWith('#')) {
      inAreas = false;
      continue;
    }
    if (!inAreas || !line.startsWith('- ')) continue;
    const match = line.match(AREA_LINE);
    if (!match) deny(`Areas of ${id} has a line that is not a single plain path`);
    const area = match[1].replace(/^\.\//, '').replace(/\/+$/, '');
    if (area === '' || area === '.' || isAbsolute(area) || area.includes('..')) {
      deny(`Areas of ${id} has an invalid path: ${match[1]}`);
    }
    areas.push(area);
  }
  if (areas.length === 0) deny(`Areas of ${id} lists no path`);
  return areas;
}

// B171.2: planner records the builder may not write unless listed in Areas (paths relative to the root).
const PLANNER_FILES = new Set(['BACKLOG.md', 'AGENTS.md', 'docs/project.md', 'docs/memory.md', 'docs/backlog-archive.md']);
const PLANNER_FOLDERS = ['docs/tasks', 'docs/handoffs'];

const isPlannerRecord = (rel) => PLANNER_FILES.has(rel) || PLANNER_FOLDERS.some((folder) => rel === folder || rel.startsWith(`${folder}/`));

// B171.2: secret files by name; .env.example is the only allowed .env file.
function isSecretName(name) {
  const lower = name.toLowerCase();
  if (lower === '.env.example') return false;
  return lower.endsWith('.env') || lower.includes('.env.') || lower.endsWith('.pem') || lower.endsWith('.key');
}

function checkTarget(target, state) {
  if (within(state.realRoot, target)) {
    const rel = relative(state.realRoot, target).split(sep).join('/');
    // B171.2: a .git folder is denied even when Areas lists it.
    if (rel.split('/').includes('.git')) deny(`${rel} is inside a .git folder`);
    const id = builderId(state);
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) deny('the builder handoff ID is missing or invalid');
    // The builder's own report is always writable, even when the handoff is unusable,
    // so a blocked run can still say why.
    if (rel === `docs/handoffs/${id}.report.md`) return;
    const areas = readAreas(state.root, id);
    if (areas.some((area) => rel === area || rel.startsWith(`${area}/`))) return;
    // B171.2: any other path inside the repository is an ordinary project file, except secrets and planner records.
    if (isSecretName(rel.split('/').pop())) deny(`${rel} is a secret file outside the Areas of ${id}`);
    if (isPlannerRecord(rel)) deny(`${rel} is a planner record outside the Areas of ${id}`);
    return;
  }
  if (within(state.realTmp, target)) {
    if (relative(state.realTmp, target).split(sep).includes('.git')) deny('the path is inside a .git folder');
    return;
  }
  deny('the path is outside the repository and the temporary directory');
}

/**
 * Returns a denial reason for a write tool call, or undefined when it is allowed or the
 * tool is not judged. Options: cwd (default process.cwd()), env (default process.env),
 * tmpdir (default os.tmpdir()), subagent (default false) and agentType (the event's
 * agent_type). With subagent, only the builder agents are judged (B139.1).
 */
export function blockedBuilderWrite(toolName, input, options = {}) {
  let paths;
  try {
    const subagent = options.subagent === true;
    if (subagent && !BUILDER_AGENTS.has(options.agentType)) return undefined;
    paths = targetFields(toolName, input);
    if (paths === undefined) return undefined;
    const cwd = resolve(options.cwd ?? process.cwd());
    const env = options.env ?? process.env;
    const root = rootOf(cwd, env, subagent);
    const state = {
      root,
      env,
      subagent,
      realRoot: resolveReal(root),
      realTmp: resolveReal(resolve(options.tmpdir ?? tmpdir())),
    };
    for (const raw of paths) {
      const absolute = isAbsolute(raw) ? raw : `${cwd}${sep}${raw}`;
      checkTarget(resolveReal(absolute), state);
    }
    return undefined;
  } catch (error) {
    if (error instanceof Deny) return `Flucastr builder write guard: ${error.message}`;
    return `Flucastr builder write guard: the path cannot be verified (${error.message})`;
  }
}

function denied(reason) {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
}

async function main() {
  let event;
  try {
    let data = '';
    for await (const chunk of process.stdin) data += chunk;
    event = JSON.parse(data);
  } catch {
    denied('Flucastr builder write guard: invalid PreToolUse JSON');
  }
  const reason = blockedBuilderWrite(event?.tool_name, event?.tool_input, {
    cwd: typeof event?.cwd === 'string' ? event.cwd : process.cwd(),
    env: process.env,
    tmpdir: tmpdir(),
    subagent: process.argv.includes('--subagent'),
    agentType: event?.agent_type,
  });
  if (reason) denied(reason);
  process.exit(0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
