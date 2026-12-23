#!/usr/bin/env node
// Builder write guard: denies file-editing tools that touch paths outside the
// handoff's Areas. Accident guard only: it does not cover shell commands and it is
// not a sandbox. No dependencies beyond Node.
import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CLAUDE_WRITE_TOOLS = new Set(['Edit', 'MultiEdit', 'Write', 'NotebookEdit']);
const PI_WRITE_TOOLS = new Set(['write', 'edit']);
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const AREA_LINE = /^- `([^`]+)`\s*$/;
const MAX_LINKS = 40;

class Deny extends Error {}
const deny = (message) => {
  throw new Deny(message);
};

// Returns the target path fields of a write tool, or undefined for any other tool.
function targetFields(toolName, input) {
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

function gitRoot(cwd) {
  const result = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd, encoding: 'utf8' });
  const root = result.status === 0 ? result.stdout.trim() : '';
  if (!root) deny('no git repository at the working directory');
  return root;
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

function checkTarget(target, state) {
  if (within(state.realRoot, target)) {
    const rel = relative(state.realRoot, target).split(sep).join('/');
    const id = state.env.FLUCASTR_BUILDER_ID;
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) deny('FLUCASTR_BUILDER_ID is missing or invalid');
    // The builder's own report is always writable, even when the handoff is unusable,
    // so a blocked run can still say why.
    if (rel === `docs/handoffs/${id}.report.md`) return;
    const areas = readAreas(state.root, id);
    if (areas.some((area) => rel === area || rel.startsWith(`${area}/`))) return;
    deny(`${rel} is outside the Areas of ${id}`);
  }
  if (within(state.realTmp, target)) return;
  deny('the path is outside the repository and the temporary directory');
}

/**
 * Returns a denial reason for a write tool call, or undefined when it is allowed or the
 * tool is not a write tool. Options: cwd (default process.cwd()), env (default
 * process.env), tmpdir (default os.tmpdir()).
 */
export function blockedBuilderWrite(toolName, input, options = {}) {
  let paths;
  try {
    paths = targetFields(toolName, input);
    if (paths === undefined) return undefined;
    const cwd = resolve(options.cwd ?? process.cwd());
    const env = options.env ?? process.env;
    const root = gitRoot(cwd);
    const state = {
      root,
      env,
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
  });
  if (reason) denied(reason);
  process.exit(0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
