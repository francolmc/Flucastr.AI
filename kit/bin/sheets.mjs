// Logic of flucastr-archive: moves the task sheets of archived backlog entries to docs/archive/tasks/
// and rewrites the references that point at them. Only fs and path; no git, no dependencies.
//
// A sheet docs/tasks/N.md is archived when N has an entry under `## Done` or `## Won't` in BACKLOG.md
// (any checkbox), or docs/backlog-archive.md has a done entry `- [x] N ...` or names docs/tasks/N.md; and no line
// outside those two sections of BACKLOG.md names docs/tasks/N.md, has an entry N, or has a subtask entry N.n.
// Lines before any `## ` heading count as outside. A folder docs/tasks/N/ moves with its sheet. When it holds more than documents and images, sheet and folder
// both stay: code uses relative paths this command cannot rewrite. Existing destinations are never overwritten.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';

export const TASKS = 'docs/tasks';
export const ARCHIVED = 'docs/archive/tasks';

const isDir = (path) => existsSync(path) && statSync(path).isDirectory();
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasDoneEntry = (text, id) => new RegExp(`^\\s*[-*]\\s+\\[x\\]\\s+${escapeRe(id)}(?![\\w.])`, 'm').test(text);
const hasEntry = (text, id) => new RegExp(`^\\s*[-*]\\s+\\[[^\\]]\\]\\s+${escapeRe(id)}(?![\\w.])`, 'm').test(text);
const hasSubtask = (text, id) => new RegExp(`^\\s*[-*]\\s+\\[[^\\]]\\]\\s+${escapeRe(id)}(?:\\.\\d+)+(?![\\w.])`, 'm').test(text);
const namesSheet = (text, id) => new RegExp(`docs/tasks/${escapeRe(id)}\\.md(?![\\w-])`).test(text);

// BACKLOG.md split by its `## ` sections: the lines under `## Done` or `## Won't` (closed), and all others (open).
// Lines before any heading are open.
function splitBacklog(text) {
  const closed = [];
  const open = [];
  let inClosed = false;
  for (const line of text.split('\n')) {
    if (/^##\s/.test(line)) inClosed = /^##\s+(Done|Won't)\s*$/.test(line);
    (inClosed ? closed : open).push(line);
  }
  return { closed: closed.join('\n'), open: open.join('\n') };
}

function sheetIds(root) {
  const dir = join(root, TASKS);
  if (!isDir(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name.slice(0, -3))
    .sort();
}

// Sheets of archived entries, whether or not they can move.
function candidates(root) {
  const { closed, open } = splitBacklog(read(join(root, 'BACKLOG.md')));
  const archive = read(join(root, 'docs/backlog-archive.md'));
  return sheetIds(root)
    .filter((id) => (hasEntry(closed, id) || hasDoneEntry(archive, id) || namesSheet(archive, id))
      && !(namesSheet(open, id) || hasEntry(open, id) || hasSubtask(open, id)));
}

const DOCUMENT_RE = /\.(md|txt|png|jpe?g|gif|svg|webp|pdf)$/i;
const onlyDocuments = (dir) => readdirSync(dir, { withFileTypes: true }).every((entry) => (entry.isDirectory()
  ? onlyDocuments(join(dir, entry.name))
  : entry.isFile() && DOCUMENT_RE.test(entry.name)));
const holdsCode = (root, id) => isDir(join(root, TASKS, id)) && !onlyDocuments(join(root, TASKS, id));

// Names of the sheets that would move, e.g. ['B1.md', 'B10.md'].
export function pendingSheets(root) {
  return candidates(root).filter((id) => !holdsCode(root, id)).map((id) => `${id}.md`);
}

// Moves to make, sheets skipped because the destination already exists, and tasks kept for their code.
function planMoves(root) {
  const moves = [];
  const skipped = [];
  const kept = candidates(root).filter((id) => holdsCode(root, id));
  for (const file of pendingSheets(root)) {
    const id = file.slice(0, -3);
    const folder = `${TASKS}/${id}`;
    const hasFolder = isDir(join(root, folder));
    const sheetTo = `${ARCHIVED}/${file}`;
    const folderTo = `${ARCHIVED}/${id}`;
    if (existsSync(join(root, sheetTo)) || (hasFolder && existsSync(join(root, folderTo)))) {
      skipped.push(`${TASKS}/${file}`);
      continue;
    }
    moves.push({ from: `${TASKS}/${file}`, to: sheetTo, dir: false });
    if (hasFolder) moves.push({ from: folder, to: folderTo, dir: true });
  }
  return { moves, skipped, kept };
}

// Markdown files whose references may need rewriting: root *.md and docs/**/*.md, except
// docs/archive/ (old files stay as they are) and docs/handoffs/ (never versioned).
function markdownFiles(root) {
  const out = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name);
  const skip = new Set(['docs/archive', 'docs/handoffs']);
  const walk = (rel) => {
    for (const entry of readdirSync(join(root, rel), { withFileTypes: true })) {
      const path = `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!skip.has(path) && !entry.name.startsWith('.') && entry.name !== 'node_modules') walk(path);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        out.push(path);
      }
    }
  };
  if (isDir(join(root, 'docs'))) walk('docs');
  return out.sort();
}

// Relative link `target` (the text after `](`) written in file `oldFile`, rewritten for the new layout.
// Returns null when the link keeps working as it is.
function rewriteLink(oldFile, target, mapPath) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('/') || target.startsWith('#')) return null;
  const hash = target.indexOf('#');
  const pathPart = hash === -1 ? target : target.slice(0, hash);
  const anchor = hash === -1 ? '' : target.slice(hash);
  if (!pathPart) return null;
  const resolved = posix.normalize(posix.join(posix.dirname(oldFile), pathPart.replace(/\/$/, '')));
  if (resolved.startsWith('..')) return null;
  const newResolved = mapPath(resolved);
  const newFile = mapPath(oldFile);
  if (newResolved === resolved && newFile === oldFile) return null;
  let rel = posix.relative(posix.dirname(newFile), newResolved) || posix.basename(newResolved);
  if (pathPart.endsWith('/') && !rel.endsWith('/')) rel += '/';
  return rel + anchor;
}

function rewriteText(oldFile, text, mapPath, movedRe) {
  let out = text.replace(/\]\(([^)\s]+)/g, (whole, target) => {
    const next = rewriteLink(oldFile, target, mapPath);
    return next === null ? whole : `](${next}`;
  });
  if (movedRe) out = out.replace(movedRe, `${ARCHIVED}/$1`);
  return out;
}

// Plan and, unless dryRun, apply the archive of `root`. Returns what was (or would be) moved,
// skipped and rewritten. Writes nothing when dryRun is true.
export function archiveSheets(root, { dryRun = false } = {}) {
  const { moves, skipped, kept } = planMoves(root);
  const mapPath = (path) => {
    for (const move of moves) {
      if (path === move.from) return move.to;
      if (move.dir && path.startsWith(`${move.from}/`)) return move.to + path.slice(move.from.length);
    }
    return path;
  };

  const ids = [...new Set(moves.map((move) => posix.basename(move.from).replace(/\.md$/, '')))];
  // Plain text such as docs/tasks/N.md or docs/tasks/N/ (not part of a longer path or URL).
  const folders = moves.filter((move) => move.dir).map((move) => escapeRe(posix.basename(move.from)));
  const named = [`(?:${ids.map(escapeRe).join('|')})(?=\\.md(?![\\w-]))`];
  if (folders.length > 0) named.push(`(?:${folders.join('|')})(?=/)`);
  const movedRe = ids.length === 0 ? null : new RegExp(`(?<![\\w/.-])docs/tasks/(${named.join('|')})`, 'g');

  const rewrites = [];
  for (const file of markdownFiles(root)) {
    const before = readFileSync(join(root, file), 'utf8');
    const after = rewriteText(file, before, mapPath, movedRe);
    if (after !== before) rewrites.push({ from: file, to: mapPath(file), text: after });
  }

  if (!dryRun && moves.length > 0) {
    mkdirSync(join(root, ARCHIVED), { recursive: true });
    for (const move of moves) renameSync(join(root, move.from), join(root, move.to));
    for (const rewrite of rewrites) writeFileSync(join(root, rewrite.to), rewrite.text);
  }

  return {
    moves: moves.map(({ from, to }) => ({ from, to })),
    skipped,
    kept,
    rewrites: rewrites.map(({ from, to }) => ({ from, to })),
  };
}
