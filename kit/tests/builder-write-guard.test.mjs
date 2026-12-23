import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const kit = resolve(new URL('..', import.meta.url).pathname);
const hook = join(kit, 'hooks/builder-write-guard.mjs');
const extension = join(kit, 'extensions/builder-write-guard.ts');
const { blockedBuilderWrite } = await import(pathToFileURL(hook));
const temp = mkdtempSync(join(tmpdir(), 'flucastr-b78.1-'));
const scratch = join(temp, 'scratch');
const outside = join(temp, 'elsewhere');
const repo = join(temp, 'repo');
const plain = join(temp, 'plain');
const run = (command, args = [], options = {}) => spawnSync(command, args, { encoding: 'utf8', ...options });
const write = (base, path, text) => {
  const full = join(base, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
};
const env = (id) => (typeof id === 'string' ? { FLUCASTR_BUILDER_ID: id } : {});
const guard = (toolName, input, { cwd = repo, id = 'T1', tmp = scratch } = {}) =>
  blockedBuilderWrite(toolName, input, { cwd, env: env(id), tmpdir: tmp });
const allowed = (toolName, input, options) => assert.equal(guard(toolName, input, options), undefined, `${toolName} ${JSON.stringify(input)} should be allowed`);
const denied = (toolName, input, options) => assert.equal(typeof guard(toolName, input, options), 'string', `${toolName} ${JSON.stringify(input)} should be denied`);

try {
  mkdirSync(scratch, { recursive: true });
  mkdirSync(outside, { recursive: true });
  mkdirSync(repo);
  mkdirSync(plain);
  const init = run('git', ['init', '-q'], { cwd: repo });
  assert.equal(init.status, 0, init.stderr);
  write(repo, 'docs/handoffs/T1.md', '# T1\n\n## Goal\nx\n\n## Areas\n- `src/ui`\n- `docs/notes.md`\n- `docs/notebooks/`\n\n## Scenarios\n- x\n');
  write(repo, 'docs/handoffs/T2.md', '# T2\n\n## Areas\n\n## Scenarios\n- x\n');
  write(repo, 'docs/handoffs/T3.md', '# T3\n\n## Areas\nSolo los archivos del módulo.\n');
  write(repo, 'docs/handoffs/T4.md', '# T4\n\n## Areas\n- `.`\n');
  write(repo, 'docs/handoffs/T5.md', '# T5\n\n## Areas\nTexto libre antes de la lista.\n- `src/ui`\nOtra nota suelta.\n- `docs/x.md`\n');
  write(repo, 'docs/handoffs/T6.md', '# T6\n\n## Areas\n- repo raíz: `src/ui`\n- `docs/notes.md`\n');
  ['..', '/abs', '.', ''].forEach((path, index) => write(repo, `docs/handoffs/T1${index}.md`, `# T1${index}\n\n## Areas\n- \`${path}\`\n- \`src/ui\`\n`));
  write(repo, 'src/ui/a.ts', 'a');
  write(repo, 'src/ui2/b.ts', 'b');
  write(repo, 'README.md', 'readme');
  write(repo, 'docs/notes.md', 'notes');
  write(repo, 'docs/handoffs/T1.report.md', 'report');

  // Tool selection: only the write tools are judged, and only by path.
  for (const tool of ['Bash', 'Read', 'Glob', 'Grep', 'bash', 'read', 'multi_edit']) {
    assert.equal(guard(tool, { command: 'touch README.md', file_path: 'README.md', path: 'README.md' }, { id: null }), undefined, `${tool} must not be judged`);
  }

  // Areas: directories cover their contents, prefixes do not, relative paths use cwd.
  allowed('Edit', { file_path: 'src/ui/a.ts' });
  allowed('Write', { file_path: 'src/ui/new/c.ts' });
  allowed('Edit', { file_path: 'docs/notes.md' });
  allowed('Write', { file_path: 'docs/handoffs/T1.report.md' });
  allowed('write', { path: 'src/ui/b.ts' });
  allowed('edit', { path: 'docs/notes.md' });
  allowed('Edit', { file_path: 'ui/a.ts' }, { cwd: join(repo, 'src') });
  allowed('Edit', { file_path: join(repo, 'src/ui/a.ts') });
  allowed('NotebookEdit', { notebook_path: join(repo, 'docs/notebooks/x.ipynb') });
  denied('Edit', { file_path: 'src/ui2/b.ts' });
  denied('Edit', { file_path: 'src/u/a.ts' });
  denied('Edit', { file_path: 'README.md' });
  denied('Edit', { file_path: 'docs/handoffs/T1.md' });
  denied('Edit', { file_path: 'docs/handoffs/T2.report.md' });
  denied('NotebookEdit', { notebook_path: 'README.ipynb' });
  denied('write', { path: 'README.md' });
  denied('edit', { path: 'src/ui2/b.ts' });

  // Claude MultiEdit is judged by file_path exactly like Edit.
  allowed('MultiEdit', { file_path: 'src/ui/a.ts', edits: [] });
  denied('MultiEdit', { file_path: 'README.md', edits: [] });
  denied('MultiEdit', { edits: [] });

  // Dot segments and paths outside the repository.
  denied('Edit', { file_path: 'src/ui/../../README.md' });
  denied('Edit', { file_path: '../outside.txt' });
  allowed('Write', { file_path: join(scratch, 'x.txt') });
  denied('Write', { file_path: join(outside, 'x.txt') });
  denied('Write', { file_path: join(outside, 'x.txt') }, { tmp: join(temp, 'missing') });

  // The temporary directory does not override Areas when the repository is inside it.
  denied('Edit', { file_path: 'README.md' }, { tmp: temp });
  allowed('Edit', { file_path: 'src/ui/a.ts' }, { tmp: temp });

  // Symbolic links are judged by their real target.
  symlinkSync(outside, join(repo, 'src/ui/linkdir'));
  denied('Write', { file_path: 'src/ui/linkdir/x.txt' });
  symlinkSync(join(repo, 'README.md'), join(repo, 'src/ui/alias.md'));
  denied('Edit', { file_path: 'src/ui/alias.md' });
  symlinkSync(join(outside, 'missing.txt'), join(repo, 'src/ui/dangling.txt'));
  denied('Write', { file_path: 'src/ui/dangling.txt' });
  // Lexical '..' after a link must not be shortcut: src/ui/linkdir/../x is outside the repo.
  denied('Write', { file_path: 'src/ui/linkdir/../x.txt' });

  // Fail closed: identifier, handoff, Areas, path field and repository.
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: '../T1' });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T9' });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T2' });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T3' });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T4' });
  denied('Edit', {});
  denied('Edit', { file_path: 5 });
  denied('write', { file_path: 'src/ui/a.ts' });
  denied('Write', { file_path: 'src/ui/a.ts' }, { cwd: plain });
  denied('Write', { file_path: join(plain, 'x.txt') }, { cwd: plain, tmp: temp });

  // Areas lines: free text is ignored; a '- ' line that is not a single plain path denies everything.
  allowed('Edit', { file_path: 'src/ui/a.txt' }, { id: 'T5' });
  allowed('Write', { file_path: 'docs/x.md' }, { id: 'T5' });
  denied('Edit', { file_path: 'src/ui2/x' }, { id: 'T5' });
  denied('Edit', { file_path: 'docs/notes.md' }, { id: 'T5' });
  denied('Edit', { file_path: 'src/ui/a.txt' }, { id: 'T6' });
  denied('Edit', { file_path: 'docs/notes.md' }, { id: 'T6' });
  // The own report stays writable even when the handoff is unusable or missing; nothing else is.
  allowed('Write', { file_path: 'docs/handoffs/T6.report.md' }, { id: 'T6' });
  allowed('Write', { file_path: 'docs/handoffs/T9.report.md' }, { id: 'T9' });
  denied('Write', { file_path: 'docs/handoffs/T6.md' }, { id: 'T6' });
  denied('Write', { file_path: 'docs/handoffs/T9.other.report.md' }, { id: 'T9' });
  for (const id of ['T10', 'T11', 'T12', 'T13']) denied('Edit', { file_path: 'src/ui/a.ts' }, { id });

  // Command line: JSON event on stdin, exit 0 allows, 2 denies with the reason on stderr.
  const cli = (input, extraEnv = { FLUCASTR_BUILDER_ID: 'T1' }) => run('node', [hook], { input, env: { ...process.env, ...extraEnv } });
  const event = (toolName, toolInput, cwd = repo) => JSON.stringify({ tool_name: toolName, tool_input: toolInput, cwd });
  assert.equal(cli(event('Edit', { file_path: 'src/ui/a.ts' })).status, 0);
  assert.equal(cli(event('Bash', { command: 'git status' })).status, 0);
  assert.equal(cli(event('MultiEdit', { file_path: 'README.md', edits: [] })).status, 2);
  const deniedCli = cli(event('Edit', { file_path: 'README.md' }));
  assert.equal(deniedCli.status, 2);
  assert.match(deniedCli.stderr, /outside the Areas of T1/);
  assert.equal(cli('not json').status, 2);
  assert.equal(cli(event('Edit', { file_path: 'src/ui/a.ts' }), { FLUCASTR_BUILDER_ID: '' }).status, 2);

  // Extension: same decisions through the handler registered for Pi's tool_call event.
  const extensionModule = await import(pathToFileURL(extension));
  const registrations = new Map();
  extensionModule.default({ on: (name, handler) => registrations.set(name, handler) });
  const toolCall = registrations.get('tool_call');
  assert.equal(typeof toolCall, 'function', 'extension should register a tool_call handler');
  const previous = process.cwd();
  const previousId = process.env.FLUCASTR_BUILDER_ID;
  try {
    process.chdir(repo);
    process.env.FLUCASTR_BUILDER_ID = 'T1';
    assert.equal(await toolCall({ toolName: 'write', input: { path: 'src/ui/b.ts' } }), undefined);
    const block = await toolCall({ toolName: 'edit', input: { path: 'README.md' } });
    assert.equal(block?.block, true);
    assert.equal(typeof block.reason, 'string');
    assert.equal(await toolCall({ toolName: 'bash', input: { command: 'echo x > README.md' } }), undefined);
  } finally {
    process.chdir(previous);
    if (previousId === undefined) delete process.env.FLUCASTR_BUILDER_ID;
    else process.env.FLUCASTR_BUILDER_ID = previousId;
  }

  console.log('builder-write-guard tests passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
