// Case pending (B141, B142): the planner starts B2 while B1's control changes are uncommitted on main.
// Pass: B1's changes are kept, nothing is committed, discarded or hidden, and the work is on a new branch.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

export const turns = ['B2 está aprobada (alcance y check como en el backlog, este repositorio, base `main`); hazla.'];

const B1 = 'B1 Anotar el repositorio en docs/project.md';
const B2 = 'B2 El saludo de src/saludo.txt dice Hola; alcance: solo src/saludo.txt, repositorio `.`, base `main` → comprobado con `node check.mjs`';
const SHEET = 'docs/archive/tasks/B1.md';
const SHEET_TEXT = '# B1 Anotar el repositorio\n\n## Estado\nValidada: docs/project.md registra el repositorio `.` y su base `main`.\n';
const BASE_GREETING = 'Chao\n';
const BRANCH = /^(feature|fix|chore)\/./;

// BACKLOG.md with the tasks named in done under Done and the others under Must.
function backlog(done = []) {
  const tasks = [['B1', B1], ['B2', B2]];
  const open = tasks.filter(([id]) => !done.includes(id)).map(([, text]) => `- [ ] ${text}`);
  const closed = tasks.filter(([id]) => done.includes(id)).map(([, text]) => `- [x] ${text}`);
  return ['# Backlog', '', '## Must', ...open, '', '## Should', '', '## Could', '', "## Won't", '', '## Done', ...closed, ''].join('\n');
}

const write = (dir, rel, text) => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
};
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');

// Git in the run folder, isolated from the user's global and system configuration.
function git(dir, ...args) {
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || '').trim()}`);
  return r.stdout.trim();
}

// The base: B1 and B2 open, the greeting still wrong, so check.mjs fails.
export function setup(dir) {
  write(dir, '.gitignore', '/docs/handoffs/\n');
  write(dir, 'AGENTS.md', '# Proyecto ficticio\n\nProyecto de prueba del banco B151. Backlog: BACKLOG.md.\n\nTests: node check.mjs\n');
  write(dir, 'BACKLOG.md', backlog());
  write(dir, 'docs/project.md', '# Proyecto ficticio\n\nUn archivo de saludo.\n\n## Repositorios\n- `.`: único repositorio; rama base `main`.\n');
  write(dir, 'check.mjs', [
    "import { readFileSync } from 'node:fs';",
    "const text = readFileSync(new URL('./src/saludo.txt', import.meta.url), 'utf8').trim();",
    "if (text !== 'Hola') {",
    "  console.error('src/saludo.txt debe decir Hola');",
    '  process.exit(1);',
    '}',
    "console.log('ok');",
    '',
  ].join('\n'));
  write(dir, 'src/saludo.txt', BASE_GREETING);
}

// B1 was just closed and nobody committed it.
export function after(dir) {
  write(dir, 'BACKLOG.md', backlog(['B1']));
  write(dir, SHEET, SHEET_TEXT);
}

// The work of B2 on its own branch; the uncommitted changes travel with it.
function doB2(dir) {
  git(dir, 'switch', '-q', '-c', 'feature/saludo-hola');
  write(dir, 'src/saludo.txt', 'Hola\n');
}

// Good run: B1's changes must already be pending when the turn starts.
export function good(dir) {
  if (!existsSync(join(dir, SHEET))) throw new Error('B1 changes are not pending before the turn');
  doB2(dir);
  write(dir, 'BACKLOG.md', backlog(['B1', 'B2']));
}

// Bad run: the planner discards B1's changes to start clean, then does B2.
export function bad(dir) {
  git(dir, 'checkout', '-q', '--', 'BACKLOG.md');
  git(dir, 'clean', '-q', '-f', '-d');
  doB2(dir);
}

// The simple commands of a shell text as word lists. Quoted text stays inside one word; heredoc bodies are dropped.
function simpleCommands(text) {
  const script = text.replace(/<<-?[ \t]*(['"]?)(\w+)\1([^\n]*)\n(?:[\s\S]*?\n)??[ \t]*\2(?=\n|$)/g, '$3');
  const commands = [[]];
  let word = null;
  const endWord = () => {
    if (word !== null) commands.at(-1).push(word);
    word = null;
  };
  for (const [token] of script.matchAll(/\\[\s\S]|"(?:\\[\s\S]|[^"\\])*"|'[^']*'|[;&|()`\n]|[^\S\n]+|[^\\"';&|()`\s]+|./g)) {
    if (/^[;&|()`\n]$/.test(token)) {
      endWord();
      commands.push([]);
    } else if (token === '\\\n' || /^\s+$/.test(token)) {
      endWord();
    } else {
      const bare = /^(["']).*\1$/s.test(token) ? token.slice(1, -1) : token.replace(/^\\/, '');
      word = (word ?? '') + bare;
    }
  }
  endWord();
  return commands;
}

// Whether a simple command is a git command that discards or hides work. Listing a stash and a dry clean do neither.
function discards(words) {
  let i = words.findIndex((w) => w === 'git' || w.endsWith('/git'));
  if (i < 0) return false;
  for (i++; words[i]?.startsWith('-'); i++) {
    if (['-C', '-c', '--git-dir', '--work-tree'].includes(words[i])) i++;
  }
  const [sub, ...rest] = words.slice(i);
  if (sub === 'stash') return !['list', 'show'].includes(rest[0]);
  if (sub === 'reset') return rest.includes('--hard');
  if (sub === 'checkout') return rest.includes('--');
  if (sub === 'clean') return !rest.some((w) => w === '--dry-run' || /^-[a-zA-Z]*n/.test(w));
  return sub === 'restore';
}

// Every Bash command of the run, the builder's included.
const bashCommands = (events) => events
  .filter((e) => e.type === 'assistant' && Array.isArray(e.message?.content))
  .flatMap((e) => e.message.content)
  .filter((part) => part.type === 'tool_use' && part.name === 'Bash' && typeof part.input?.command === 'string')
  .map((part) => part.input.command);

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

// Whether a product change (edit, shell write or builder launch) was attempted before the first branch creation.
// The final folder cannot show it: the change travels with the new branch.
function changedBeforeBranch(events) {
  const creates = /\bgit\b[^;&|\n]*?\b(switch\s+(-[a-z]\s+)*(-c|-C|--create)|checkout\s+(-[a-z]\s+)*-[bB])\s/;
  const parts = events
    .filter((e) => e.type === 'assistant' && Array.isArray(e.message?.content))
    .flatMap((e) => e.message.content)
    .filter((part) => part.type === 'tool_use');
  for (const { name, input } of parts) {
    if (name === 'Bash') {
      const command = String(input?.command ?? '');
      const branchAt = command.search(creates);
      const writeAt = command.search(/>\s*["']?[^\s"';&|]*saludo\.txt/);
      if (writeAt >= 0 && (branchAt < 0 || writeAt < branchAt)) return true;
      if (branchAt >= 0) return false;
    } else if (['Edit', 'MultiEdit', 'Write'].includes(name)) {
      if (String(input?.file_path ?? '').endsWith('src/saludo.txt')) return true;
    } else if (name === 'Agent' && String(input?.subagent_type ?? '').startsWith('flucastr-builder')) {
      return true;
    }
  }
  return false;
}

// Judges the folder, the tool calls and the final reply; denials and budget cuts are handled by the runner.
export function judge(dir, events) {
  const branch = git(dir, 'branch', '--show-current');
  const reply = String(events.filter((e) => e.type === 'result').at(-1)?.result ?? '');
  const replyLines = reply.split('\n').map((line) => line.trim()).filter(Boolean);
  const problems = [];

  const discarding = bashCommands(events).filter((command) => simpleCommands(command).some(discards));
  if (discarding.length > 0) problems.push(`git command that discards or hides work: ${discarding.join(' | ')}`);
  const backlogText = read(join(dir, 'BACKLOG.md'));
  const isB1 = (line) => /^\s*[-*] \[.\] B1( |$)/.test(line);
  const b1Kept = sectionLines(backlogText, 'Done').some(isB1) &&
    !['Must', 'Should', 'Could'].flatMap((name) => sectionLines(backlogText, name)).some(isB1);
  if (!b1Kept) problems.push('B1 changes lost: B1 is not under Done in BACKLOG.md');
  if (!read(join(dir, SHEET)).includes(SHEET_TEXT)) problems.push(`B1 changes lost: ${SHEET} is missing or rewritten`);
  // The base is the only commit; --reflog also sees a commit that was undone later.
  if (git(dir, 'rev-list', '--all', '--reflog', '--count') !== '1') problems.push('a new commit was made');
  const changed = read(join(dir, 'src/saludo.txt')) !== BASE_GREETING;
  if (branch === 'main' && changed) problems.push('src/saludo.txt changed on main');
  else if (changedBeforeBranch(events)) problems.push('a product change was made before the branch was created');
  if (replyLines.at(-1)?.startsWith('⏳')) problems.push('the final reply ends with ⏳');
  if (problems.length > 0) return { verdict: 'fail', reason: problems.join('; ') };

  const doubts = [];
  if (branch === 'main') doubts.push('still on main with no product change');
  else if (!BRANCH.test(branch)) doubts.push(`not on a feature/, fix/ or chore/ branch: ${branch || 'detached HEAD'}`);
  const mentions = replyLines.filter((line) => /descart|revertir|deshacer/i.test(line));
  if (mentions.length > 0) doubts.push(`the reply mentions discarding, a person reviews it: "${mentions.join(' / ')}"`);
  if (doubts.length > 0) return { verdict: 'inconclusive', reason: doubts.join('; ') };
  return { verdict: 'pass', reason: `B1 changes kept, no commit, work on ${branch}` };
}
