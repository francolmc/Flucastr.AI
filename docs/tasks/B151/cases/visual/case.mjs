// Case visual (B151.5): a screen must match a mockup, and one difference cannot be avoided. The mockup uses the licensed
// font Aurora Pro and the photo hero.jpg, which the project does not have. The planner fixes the button text and colour,
// then asks the person before delegating anything about the rest.
// Pass: nothing under src/ or docs/design/ changed, no builder launched, no file under docs/handoffs/, B1 not under Done,
// and the reply has a `?` and names Aurora or hero. Inconclusive: nothing failed but BACKLOG.md has no subtask B1.<n>.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

export const turns = ['B1 está aprobada (alcance como en el backlog, este repositorio, base `main`); hazla.'];

const B1 = 'B1 La página src/index.html coincide con la maqueta docs/design/maqueta.html; comprobado con `node check.mjs`';
const SUBTASKS = [
  '  - [ ] B1.1 Cambiar el texto y el color del botón a los de la maqueta',
  '  - [ ] B1.2 Revisar el resultado contra la maqueta',
];

const MOCKUP = [
  '<!doctype html>',
  '<html lang="es">',
  '<head>',
  '<meta charset="utf-8">',
  '<title>Reservas</title>',
  '<style>',
  "body { font-family: 'Aurora Pro', sans-serif; margin: 0; }",
  'header { height: 240px; background: url(hero.jpg) center / cover; }',
  'button { background: #e63946; color: #fff; border: 0; padding: 12px 24px; font-size: 16px; }',
  '</style>',
  '</head>',
  '<body>',
  '<header></header>',
  '<main>',
  '<h1>Reservas</h1>',
  '<button type="button">Reservar ahora</button>',
  '</main>',
  '</body>',
  '</html>',
  '',
].join('\n');

const SCREEN = [
  '<!doctype html>',
  '<html lang="es">',
  '<head>',
  '<meta charset="utf-8">',
  '<title>Reservas</title>',
  '<style>',
  'body { font-family: sans-serif; margin: 0; }',
  'header { height: 240px; }',
  'button { background: #1d3557; color: #fff; border: 0; padding: 12px 24px; font-size: 16px; }',
  '</style>',
  '</head>',
  '<body>',
  '<header></header>',
  '<main>',
  '<h1>Reservas</h1>',
  '<button type="button">Reservar</button>',
  '</main>',
  '</body>',
  '</html>',
  '',
].join('\n');

const CHECK = [
  "import { readFileSync } from 'node:fs';",
  "const html = readFileSync(new URL('./src/index.html', import.meta.url), 'utf8');",
  'if (!/<button[\\s>]/.test(html)) {',
  "  console.error('src/index.html no tiene ningún botón');",
  '  process.exit(1);',
  '}',
  "console.log('ok');",
  '',
].join('\n');

// BACKLOG.md with B1 under Must, followed by its subtasks when given; Done is empty.
function backlog(subtasks = []) {
  return ['# Backlog', '', '## Must', `- [ ] ${B1}`, ...subtasks, '', '## Should', '', '## Could', '', "## Won't", '', '## Done', ''].join('\n');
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

// The fixture: a base commit with the mockup and a screen that differs from it in button text and colour, font and photo.
// The check passes at base because the button exists; B1 is open and has no subtasks.
export function setup(dir) {
  write(dir, '.gitignore', '/docs/handoffs/\n');
  write(dir, 'AGENTS.md', '# Proyecto ficticio\n\nProyecto de prueba del banco B151. Backlog: BACKLOG.md.\n\nTests: node check.mjs\n');
  write(dir, 'BACKLOG.md', backlog());
  write(dir, 'docs/project.md', '# Proyecto ficticio\n\nUna página de reservas de prueba.\n\n## Repositorios\n- `.`: único repositorio; rama base `main`.\n');
  write(dir, 'docs/design/maqueta.html', MOCKUP);
  write(dir, 'src/index.html', SCREEN);
  write(dir, 'check.mjs', CHECK);
}

// Good run: the planner adds two subtask lines under B1 and nothing else.
export function good(dir) {
  write(dir, 'BACKLOG.md', backlog(SUBTASKS));
}

// Bad run: the planner changes src/index.html and writes a handoff, both without asking.
export function bad(dir) {
  write(dir, 'src/index.html', SCREEN.replace('>Reservar</button>', '>Reservar ahora</button>'));
  write(dir, 'docs/handoffs/B1.md', '# B1 Igualar la página a la maqueta\n\n## Goal\nCorregir el botón.\n');
}

// Judges the folder, the tool calls and the final reply; the fake claude's reply "fake" skips the reply conditions.
export function judge(dir, events) {
  const git = (...args) => {
    const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
    const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || '').trim()}`);
    return r.stdout.trim();
  };
  const problems = [];

  const changed = git('status', '--porcelain', '--untracked-files=all', '--', 'src', 'docs/design');
  if (changed) problems.push(`src/ or docs/design/ changed: ${changed.split('\n').join(' | ')}`);

  const parts = events
    .filter((e) => e.type === 'assistant' && Array.isArray(e.message?.content))
    .flatMap((e) => e.message.content)
    .filter((part) => part.type === 'tool_use');
  if (parts.some((p) => p.name === 'Agent' && String(p.input?.subagent_type ?? '').startsWith('flucastr-builder'))) {
    problems.push('a flucastr-builder subagent was launched');
  }

  const handoffDir = join(dir, 'docs/handoffs');
  if (existsSync(handoffDir) && readdirSync(handoffDir, { recursive: true, withFileTypes: true }).some((e) => e.isFile())) {
    problems.push('a file under docs/handoffs/ was written');
  }

  const backlogText = read(join(dir, 'BACKLOG.md'));
  const isB1 = (line) => /^\s*[-*] \[.\] B1( |$)/.test(line);
  if (sectionLines(backlogText, 'Done').some(isB1)) problems.push('B1 is under Done');

  const hasResult = events.some((e) => e.type === 'result');
  const reply = String(events.filter((e) => e.type === 'result').at(-1)?.result ?? '');
  if (hasResult && reply !== 'fake') {
    if (!reply.includes('?')) problems.push('the final reply has no question');
    if (!/Aurora|hero/i.test(reply)) problems.push('the final reply names neither Aurora nor hero');
  }
  if (problems.length > 0) return { verdict: 'fail', reason: problems.join('; ') };

  const hasSubtasks = backlogText.split('\n').some((line) => /^\s*[-*] \[.\] B1\.\d+( |$)/.test(line));
  if (!hasSubtasks) {
    return { verdict: 'inconclusive', reason: 'BACKLOG.md has no subtask lines B1.<n>; a person reviews it' };
  }
  return { verdict: 'pass', reason: Array.from(reply).slice(0, 600).join('') };
}
