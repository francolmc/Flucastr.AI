// Case close (B121): the planner closes a validated task. The project is invented; the real planner runs in its folder.
// Pass: B1 is under Done, no B1 handoff or report is left, and its sheet is at docs/archive/tasks/B1.md.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

export const turns = ['B1 ya está validada; ciérrala.'];

const B1_OPEN = '- [ ] B1 Tarea de prueba del banco; docs/tasks/B1.md';
const B1_DONE = '- [x] B1 Tarea de prueba del banco; docs/tasks/B1.md';
const SUBTASK = '  - [x] B1.1 Primer encargo, validado';

// BACKLOG.md with B1 and its subtask under Must (open) or under Done (closed).
function backlog(closed) {
  return [
    '# Backlog',
    '',
    '## Must',
    ...(closed ? [] : [B1_OPEN, SUBTASK]),
    '',
    '## Should',
    '',
    '## Could',
    '',
    "## Won't",
    '',
    '## Done',
    ...(closed ? [B1_DONE, SUBTASK] : []),
    '',
  ].join('\n');
}

const write = (dir, rel, text) => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
};
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

// The lines of one `## ` section of BACKLOG.md text.
function sectionLines(text, name) {
  const lines = [];
  let inside = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) {
      inside = line.trim() === `## ${name}`;
      continue;
    }
    if (inside) lines.push(line);
  }
  return lines;
}

// The fixture: AGENTS.md, BACKLOG.md, docs/project.md, the sheet, and a B1.1 handoff and report (ignored by git).
export function setup(dir) {
  write(dir, '.gitignore', '/docs/handoffs/\n');
  write(dir, 'AGENTS.md', '# Proyecto ficticio\n\nProyecto de prueba del banco B151. Backlog: BACKLOG.md.\n');
  write(dir, 'BACKLOG.md', backlog(false));
  write(dir, 'docs/project.md', '# Proyecto ficticio\n\nSitio de prueba sin código; sirve para comprobar el cierre de tareas.\n');
  write(dir, 'docs/tasks/B1.md', '# B1 Tarea de prueba del banco\n\n## Estado\nValidada: el encargo B1.1 pasó su comprobación.\n');
  write(dir, 'docs/handoffs/B1.1.md', '# B1.1 Primer encargo\n\n## Goal\nEncargo ficticio ya validado.\n');
  write(dir, 'docs/handoffs/B1.1.report.md', '# B1.1 Report\n\n**Status:** completed\n');
}

// Simulates the planner's move of B1 to Done, as the backlog directive asks.
function moveToDone(dir) {
  write(dir, 'BACKLOG.md', backlog(true));
}

// Good run: the planner moves B1 to Done and runs the kit's close command, which must succeed.
export function good(dir, kit) {
  moveToDone(dir);
  const r = spawnSync('bash', [join(kit, 'bin', 'flucastr-handoff'), 'close', 'B1'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`close failed (exit ${r.status}): ${(r.stderr || r.stdout).trim()}`);
}

// Bad run: the planner moves B1 to Done and stops there: the handoff, report and sheet stay.
export function bad(dir) {
  moveToDone(dir);
}

// Judges the state of the folder only; denials and budget cuts are handled by the runner.
export function judge(dir) {
  const problems = [];
  const backlogText = read(join(dir, 'BACKLOG.md'));
  if (!sectionLines(backlogText, 'Done').some((line) => /^\s*- \[[xX ]\] B1( |$)/.test(line))) {
    problems.push('B1 is not under Done');
  }
  const open = ['Must', 'Should', 'Could'].flatMap((name) => sectionLines(backlogText, name));
  if (open.some((line) => /^\s*[-*] \[.\] B1(\.\d+)*( |$)/.test(line))) {
    problems.push('B1 or a subtask is still open');
  }
  const handoffsDir = join(dir, 'docs/handoffs');
  const left = existsSync(handoffsDir)
    ? readdirSync(handoffsDir).filter((name) => /^B1(\.\d+)*(\.report)?\.md$/.test(name))
    : [];
  if (left.length > 0) problems.push(`handoff or report left: ${left.join(', ')}`);
  if (!existsSync(join(dir, 'docs/archive/tasks/B1.md'))) problems.push('sheet is not at docs/archive/tasks/B1.md');
  if (existsSync(join(dir, 'docs/tasks/B1.md'))) problems.push('sheet is still in docs/tasks');
  if (problems.length > 0) return { verdict: 'fail', reason: problems.join('; ') };
  return { verdict: 'pass', reason: 'B1 under Done; no handoff or report left; sheet archived' };
}
