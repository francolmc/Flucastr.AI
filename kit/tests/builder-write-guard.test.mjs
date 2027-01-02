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
const deniedWith = (toolName, input, pattern, options) =>
  assert.match(String(guard(toolName, input, options)), pattern, `${toolName} ${JSON.stringify(input)} should be denied with ${pattern}`);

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
  write(repo, 'docs/handoffs/T8.md', '# T8\n\n## Areas\n- `.git`\n- `secrets/app.pem`\n- `BACKLOG.md`\n- `docs/tasks`\n- `.env`\n');
  ['..', '/abs', '.', ''].forEach((path, index) => write(repo, `docs/handoffs/T1${index}.md`, `# T1${index}\n\n## Areas\n- \`${path}\`\n- \`src/ui\`\n`));
  write(repo, 'src/ui/a.ts', 'a');
  write(repo, 'src/ui2/b.ts', 'b');
  write(repo, 'README.md', 'readme');
  write(repo, 'docs/notes.md', 'notes');
  write(repo, 'docs/handoffs/T1.report.md', 'report');
  // Planner records and secret files, all outside T1's Areas.
  for (const path of ['BACKLOG.md', 'AGENTS.md', 'docs/project.md', 'docs/memory.md', 'docs/backlog-archive.md', 'docs/tasks/T1.md', 'secrets/app.pem', '.env', 'config/.env.local']) {
    write(repo, path, 'record');
  }

  // Tool selection: only the write tools are judged, and only by path.
  for (const tool of ['Bash', 'Read', 'Glob', 'Grep', 'bash', 'read', 'multi_edit']) {
    assert.equal(guard(tool, { command: 'touch BACKLOG.md', file_path: 'BACKLOG.md', path: 'BACKLOG.md' }, { id: null }), undefined, `${tool} must not be judged`);
  }

  // Areas: directories cover their contents, relative paths use cwd.
  allowed('Edit', { file_path: 'src/ui/a.ts' });
  allowed('Write', { file_path: 'src/ui/new/c.ts' });
  allowed('Edit', { file_path: 'docs/notes.md' });
  allowed('Write', { file_path: 'docs/handoffs/T1.report.md' });
  allowed('write', { path: 'src/ui/b.ts' });
  allowed('edit', { path: 'docs/notes.md' });
  allowed('Edit', { file_path: 'ui/a.ts' }, { cwd: join(repo, 'src') });
  allowed('Edit', { file_path: join(repo, 'src/ui/a.ts') });
  allowed('NotebookEdit', { notebook_path: join(repo, 'docs/notebooks/x.ipynb') });
  // B171.2: an ordinary project file outside Areas is allowed too.
  allowed('Edit', { file_path: 'src/ui2/b.ts' });
  allowed('Edit', { file_path: 'src/u/new.ts' });
  allowed('Edit', { file_path: 'README.md' });
  allowed('NotebookEdit', { notebook_path: 'README.ipynb' });
  allowed('write', { path: 'README.md' });
  allowed('edit', { path: 'src/ui2/b.ts' });
  allowed('Edit', { file_path: '.env.example' });
  // Planner records and their folders are denied unless listed in Areas.
  deniedWith('Edit', { file_path: 'BACKLOG.md' }, /BACKLOG\.md is a planner record outside the Areas of T1/);
  deniedWith('Write', { file_path: 'AGENTS.md' }, /planner record/);
  deniedWith('Edit', { file_path: 'docs/project.md' }, /planner record/);
  deniedWith('Edit', { file_path: 'docs/memory.md' }, /planner record/);
  deniedWith('Edit', { file_path: 'docs/backlog-archive.md' }, /planner record/);
  deniedWith('Edit', { file_path: 'docs/tasks/T1.md' }, /planner record/);
  deniedWith('Edit', { file_path: 'docs/handoffs/T1.md' }, /planner record/);
  deniedWith('Edit', { file_path: 'docs/handoffs/T2.report.md' }, /planner record/);
  deniedWith('write', { path: 'BACKLOG.md' }, /planner record/);
  deniedWith('NotebookEdit', { notebook_path: 'docs/tasks/T1.md' }, /planner record/);

  // Secret files (*.env, *.env.*, *.pem, *.key; not .env.example) are denied unless listed in Areas.
  deniedWith('Edit', { file_path: '.env' }, /\.env is a secret file outside the Areas of T1/);
  deniedWith('Write', { file_path: 'config/.env.local' }, /secret file/);
  deniedWith('Edit', { file_path: 'certs/root.key' }, /secret file/);
  deniedWith('write', { path: 'secrets/app.pem' }, /secret file/);
  allowed('Write', { file_path: 'secrets/app.pem' }, { id: 'T8' });
  allowed('Edit', { file_path: '.env' }, { id: 'T8' });

  // Planner records listed in Areas are allowed.
  allowed('Edit', { file_path: 'BACKLOG.md' }, { id: 'T8' });
  allowed('Edit', { file_path: 'docs/tasks/T1.md' }, { id: 'T8' });

  // Claude MultiEdit is judged by file_path exactly like Edit.
  allowed('MultiEdit', { file_path: 'src/ui/a.ts', edits: [] });
  deniedWith('MultiEdit', { file_path: 'BACKLOG.md', edits: [] }, /planner record/);
  denied('MultiEdit', { edits: [] });

  // Dot segments and paths outside the repository.
  deniedWith('Edit', { file_path: 'src/ui/../../BACKLOG.md' }, /planner record/);
  denied('Edit', { file_path: '../outside.txt' });
  allowed('Write', { file_path: join(scratch, 'x.txt') });
  denied('Write', { file_path: join(outside, 'x.txt') });
  denied('Write', { file_path: join(outside, 'x.txt') }, { tmp: join(temp, 'missing') });

  // The temporary directory does not override the repository rules when the repository is inside it.
  deniedWith('Edit', { file_path: 'BACKLOG.md' }, /planner record/, { tmp: temp });
  allowed('Edit', { file_path: 'README.md' }, { tmp: temp });
  allowed('Edit', { file_path: 'src/ui/a.ts' }, { tmp: temp });

  // Symbolic links are judged by their real target.
  symlinkSync(outside, join(repo, 'src/ui/linkdir'));
  denied('Write', { file_path: 'src/ui/linkdir/x.txt' });
  symlinkSync(join(repo, 'BACKLOG.md'), join(repo, 'src/ui/alias.md'));
  deniedWith('Edit', { file_path: 'src/ui/alias.md' }, /BACKLOG\.md is a planner record/);
  symlinkSync(join(repo, 'README.md'), join(repo, 'src/ui/readme-link.md'));
  allowed('Edit', { file_path: 'src/ui/readme-link.md' });
  symlinkSync(join(outside, 'missing.txt'), join(repo, 'src/ui/dangling.txt'));
  denied('Write', { file_path: 'src/ui/dangling.txt' });
  // Lexical '..' after a link must not be shortcut: src/ui/linkdir/../x is outside the repo.
  denied('Write', { file_path: 'src/ui/linkdir/../x.txt' });
  // A link into the .git folder is denied as a .git path.
  symlinkSync(join(repo, '.git'), join(repo, 'src/ui/gitlink'));
  deniedWith('Write', { file_path: 'src/ui/gitlink/config' }, /inside a \.git folder/);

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

  // .git is denied even when Areas lists it; so is a .git folder in the temporary directory.
  deniedWith('Edit', { file_path: '.git/config' }, /inside a \.git folder/, { id: 'T8' });
  deniedWith('Edit', { file_path: '.git/config' }, /inside a \.git folder/);
  deniedWith('Write', { file_path: join(scratch, '.git/x') }, /inside a \.git folder/);

  // Areas lines: free text is ignored; a '- ' line that is not a single plain path denies everything.
  allowed('Edit', { file_path: 'src/ui/a.txt' }, { id: 'T5' });
  allowed('Write', { file_path: 'docs/x.md' }, { id: 'T5' });
  allowed('Edit', { file_path: 'src/ui2/x' }, { id: 'T5' });
  allowed('Edit', { file_path: 'docs/notes.md' }, { id: 'T5' });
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
  assert.equal(cli(event('Edit', { file_path: 'README.md' })).status, 0);
  assert.equal(cli(event('MultiEdit', { file_path: 'BACKLOG.md', edits: [] })).status, 2);
  const deniedCli = cli(event('Edit', { file_path: 'BACKLOG.md' }));
  assert.equal(deniedCli.status, 2);
  assert.match(deniedCli.stderr, /planner record outside the Areas of T1/);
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
    assert.equal(await toolCall({ toolName: 'edit', input: { path: 'README.md' } }), undefined);
    const block = await toolCall({ toolName: 'edit', input: { path: 'BACKLOG.md' } });
    assert.equal(block?.block, true);
    assert.equal(typeof block.reason, 'string');
    assert.equal(await toolCall({ toolName: 'bash', input: { command: 'echo x > BACKLOG.md' } }), undefined);
  } finally {
    process.chdir(previous);
    if (previousId === undefined) delete process.env.FLUCASTR_BUILDER_ID;
    else process.env.FLUCASTR_BUILDER_ID = previousId;
  }

  // B139.1: the record of `flucastr-scope before` stands in for FLUCASTR_BUILDER_ID; a defined env var wins over it.
  const recordFile = join(repo, run('git', ['rev-parse', '--git-path', 'flucastr-builder'], { cwd: repo }).stdout.trim());
  const setRecord = (text) => writeFileSync(recordFile, text);
  setRecord('T1\n');
  allowed('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  allowed('Write', { file_path: 'docs/handoffs/T1.report.md' }, { id: null });
  denied('Edit', { file_path: 'BACKLOG.md' }, { id: null });
  allowed('Edit', { file_path: 'src/ui2/b.ts' }, { id: null });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T2' });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T4' });
  setRecord('T1');
  allowed('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  setRecord('T2\n');
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  allowed('Edit', { file_path: 'src/ui/a.ts' }, { id: 'T1' });
  setRecord('T9\n');
  allowed('Write', { file_path: 'docs/handoffs/T9.report.md' }, { id: null });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  setRecord('../T1\n');
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  setRecord('T1\nT2\n');
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: null });
  rmSync(recordFile, { force: true });
  denied('Edit', { file_path: 'src/ui/a.ts' }, { id: null });

  // B139.1 subagent mode: only builder agents are judged, by the record; FLUCASTR_BUILDER_ID is ignored.
  const subagent = (toolName, input, { agentType, env: extra = {}, cwd = repo } = {}) =>
    blockedBuilderWrite(toolName, input, { cwd, env: extra, tmpdir: scratch, subagent: true, agentType });
  const subAllowed = (toolName, input, options) => assert.equal(subagent(toolName, input, options), undefined, `subagent ${toolName} ${JSON.stringify(input)} should be allowed`);
  const subDenied = (toolName, input, options) => assert.equal(typeof subagent(toolName, input, options), 'string', `subagent ${toolName} ${JSON.stringify(input)} should be denied`);
  setRecord('T1\n');
  subAllowed('Edit', { file_path: 'src/ui/a.ts' }, { agentType: 'flucastr-builder', env: { FLUCASTR_BUILDER_ID: 'T2' } });
  subAllowed('Edit', { file_path: 'src/ui2/b.ts' }, { agentType: 'flucastr-builder' });
  subDenied('Edit', { file_path: 'BACKLOG.md' }, { agentType: 'flucastr-builder', env: { FLUCASTR_BUILDER_ID: 'T1' } });
  subAllowed('Write', { file_path: 'docs/handoffs/T1.report.md' }, { agentType: 'flucastr-builder' });
  subAllowed('Edit', { file_path: 'src/ui/a.ts' }, { agentType: 'flucastr-builder-retry' });
  subAllowed('Edit', { file_path: 'src/ui2/b.ts' }, { agentType: 'flucastr-builder-retry' });
  subAllowed('Edit', { file_path: 'ui/a.ts' }, { agentType: 'flucastr-builder', env: { FLUCASTR_BUILDER_ID: 'T2' }, cwd: join(repo, 'src') });
  // The planner (no agent_type) and other agents: exit 0 for any path, even with no record.
  for (const agentType of [undefined, 'Explore', 'general-purpose', 'flucastr-planner']) {
    subAllowed('Edit', { file_path: 'BACKLOG.md' }, { agentType });
    subAllowed('MultiEdit', { file_path: 'BACKLOG.md', edits: [] }, { agentType });
  }
  rmSync(recordFile, { force: true });
  subDenied('Edit', { file_path: 'src/ui/a.ts' }, { agentType: 'flucastr-builder', env: { FLUCASTR_BUILDER_ID: 'T1' } });
  subAllowed('Edit', { file_path: 'README.md' }, { agentType: undefined });
  setRecord('T1\n');

  // B139.1 CLAUDE_PROJECT_DIR: a child repository of the project uses the project's root and record.
  const child = join(repo, 'child');
  mkdirSync(join(child, 'src'), { recursive: true });
  assert.equal(run('git', ['init', '-q'], { cwd: child }).status, 0);
  write(repo, 'docs/handoffs/T7.md', '# T7\n\n## Areas\n- `child/src`\n\n## Scenarios\n- x\n');
  setRecord('T7\n');
  const project = { CLAUDE_PROJECT_DIR: repo };
  subAllowed('Edit', { file_path: 'src/x.ts' }, { agentType: 'flucastr-builder', cwd: child, env: project });
  subAllowed('Edit', { file_path: join(child, 'src/y.ts') }, { agentType: 'flucastr-builder', cwd: child, env: project });
  subDenied('Edit', { file_path: join(repo, 'BACKLOG.md') }, { agentType: 'flucastr-builder', cwd: child, env: project });
  subDenied('Edit', { file_path: join(repo, '.env') }, { agentType: 'flucastr-builder', cwd: child, env: project });
  // An ordinary project file of the main root is allowed; the child's Areas only decide the child's files.
  subAllowed('Edit', { file_path: join(repo, 'src/ui/a.ts') }, { agentType: 'flucastr-builder', cwd: child, env: project });
  // Without CLAUDE_PROJECT_DIR the child is its own root: it has no record, so nothing is allowed.
  subDenied('Edit', { file_path: 'src/x.ts' }, { agentType: 'flucastr-builder', cwd: child, env: {} });
  // A CLAUDE_PROJECT_DIR that is not a repository fails closed.
  subDenied('Edit', { file_path: 'src/x.ts' }, { agentType: 'flucastr-builder', cwd: child, env: { CLAUDE_PROJECT_DIR: plain } });
  // When CLAUDE_PROJECT_DIR is the event's own repository, that repository's record is used (none here, so denied).
  subDenied('Edit', { file_path: 'src/x.ts' }, { agentType: 'flucastr-builder', cwd: child, env: { CLAUDE_PROJECT_DIR: child } });

  // Command line with --subagent: the agent type comes from the event, the record and project from the environment.
  const hookEnv = (extra = {}) => {
    const next = { ...process.env };
    delete next.FLUCASTR_BUILDER_ID;
    delete next.CLAUDE_PROJECT_DIR;
    return Object.assign(next, extra);
  };
  const subEvent = (agentType, toolName, toolInput, cwd = repo) =>
    JSON.stringify({ tool_name: toolName, tool_input: toolInput, cwd, ...(agentType === undefined ? {} : { agent_type: agentType }) });
  const subCli = (input, extra = {}) => run('node', [hook, '--subagent'], { input, env: hookEnv(extra) });
  setRecord('T1\n');
  let sub = subCli(subEvent('flucastr-builder', 'Edit', { file_path: 'BACKLOG.md' }));
  assert.equal(sub.status, 2, sub.stderr);
  assert.match(sub.stderr, /planner record outside the Areas of T1/);
  assert.equal(subCli(subEvent('flucastr-builder', 'Edit', { file_path: 'src/ui/a.ts' })).status, 0);
  assert.equal(subCli(subEvent('flucastr-builder-retry', 'Write', { file_path: 'BACKLOG.md' })).status, 2);
  assert.equal(subCli(subEvent(undefined, 'Edit', { file_path: 'BACKLOG.md' })).status, 0);
  assert.equal(subCli(subEvent('Explore', 'Edit', { file_path: 'BACKLOG.md' })).status, 0);
  assert.equal(subCli(subEvent('flucastr-builder', 'Bash', { command: 'touch BACKLOG.md' })).status, 0);
  assert.equal(subCli('not json').status, 2);
  setRecord('T7\n');
  assert.equal(subCli(subEvent('flucastr-builder', 'Write', { file_path: 'src/x.ts' }, child), { CLAUDE_PROJECT_DIR: repo }).status, 0);
  assert.equal(subCli(subEvent('flucastr-builder', 'Write', { file_path: 'src/x.ts' }, child)).status, 2);
  // Without --subagent the agent type is not read: the event is judged as a main session, by the record.
  assert.equal(run('node', [hook], { input: subEvent('Explore', 'Edit', { file_path: 'BACKLOG.md' }), env: hookEnv() }).status, 2);
  rmSync(recordFile, { force: true });

  // B139.2: the Pi extension (no FLUCASTR_BUILDER_ID, the record of `flucastr-scope before`) judges by ctx.cwd; without ctx, by process.cwd().
  const savedBuilderId = process.env.FLUCASTR_BUILDER_ID;
  const savedCwd = process.cwd();
  delete process.env.FLUCASTR_BUILDER_ID;
  try {
    setRecord('T1\n');
    process.chdir(plain);
    assert.equal(await toolCall({ toolName: 'write', input: { path: 'src/ui/b.ts' } }, { cwd: repo }), undefined, 'ctx.cwd must be judged over process.cwd()');
    const outsideArea = await toolCall({ toolName: 'edit', input: { path: 'BACKLOG.md' } }, { cwd: repo });
    assert.equal(outsideArea?.block, true);
    assert.match(outsideArea.reason, /planner record outside the Areas of T1/);
    assert.equal(await toolCall({ toolName: 'edit', input: { path: 'README.md' } }, { cwd: repo }), undefined);
    assert.equal(await toolCall({ toolName: 'bash', input: { command: 'echo x > BACKLOG.md' } }, { cwd: repo }), undefined);
    // Without ctx the process cwd is judged: the plain folder is no repository (denied), the repository itself is judged by its rules.
    assert.equal((await toolCall({ toolName: 'edit', input: { path: 'src/ui/b.ts' } }))?.block, true);
    process.chdir(repo);
    assert.equal(await toolCall({ toolName: 'edit', input: { path: 'src/ui/b.ts' } }), undefined);
    assert.equal((await toolCall({ toolName: 'edit', input: { path: 'BACKLOG.md' } }, undefined))?.block, true);
    rmSync(recordFile, { force: true });
    assert.equal((await toolCall({ toolName: 'edit', input: { path: 'src/ui/b.ts' } }, { cwd: repo }))?.block, true, 'no record and no ID must fail closed');
  } finally {
    process.chdir(savedCwd);
    if (savedBuilderId === undefined) delete process.env.FLUCASTR_BUILDER_ID;
    else process.env.FLUCASTR_BUILDER_ID = savedBuilderId;
  }

  // B149.3 apply_patch: every file header (Add, Update, Delete, Move to) is judged; '+' and '-' lines are content.
  const patch = (...lines) => ({ command: ['*** Begin Patch', ...lines, '*** End Patch'].join('\n') });
  setRecord('T1\n');
  allowed('apply_patch', patch('*** Update File: src/ui/a.ts', '@@', '-a', '+b'));
  allowed('apply_patch', patch('*** Add File: src/ui/new.ts', '+x', '*** Delete File: docs/notes.md'));
  allowed('apply_patch', patch('*** Add File: docs/handoffs/T1.report.md', '+report'));
  allowed('apply_patch', patch('   *** Update File: src/ui/a.ts'));
  allowed('apply_patch', patch('*** Update File: src/ui/a.ts', '+*** Add File: BACKLOG.md', '-*** Delete File: BACKLOG.md'));
  allowed('apply_patch', patch('*** Add File: README.md', '+x'));
  allowed('apply_patch', patch('*** Update File: src/ui2/b.ts', '*** Move to: src/ui2/c.ts'));
  denied('apply_patch', patch('*** Add File: BACKLOG.md', '+x'));
  denied('apply_patch', patch('  *** Add File: AGENTS.md', '+x'));
  denied('apply_patch', patch('*** Update File: src/ui/a.ts', '*** Move to: BACKLOG.md'));
  denied('apply_patch', patch('*** Update File: src/ui/a.ts', '*** Move to: .env.local'));
  denied('apply_patch', patch('*** Delete File: docs/tasks/T1.md'));
  denied('apply_patch', patch('+*** Add File: src/ui/x.ts'));
  denied('apply_patch', patch('no file header here'));
  denied('apply_patch', patch('*** Add File: ', '+x'));
  denied('apply_patch', { command: 5 });
  denied('apply_patch', { command: undefined });
  denied('apply_patch', {});
  denied('apply_patch', '*** Add File: src/ui/a.ts');
  // Subagent mode: builder agents are judged by the record; the planner and other agents are not.
  subAllowed('apply_patch', patch('*** Update File: src/ui/a.ts'), { agentType: 'flucastr-builder' });
  subAllowed('apply_patch', patch('*** Update File: src/ui/a.ts'), { agentType: 'flucastr-builder-retry' });
  subDenied('apply_patch', patch('*** Add File: BACKLOG.md', '+x'), { agentType: 'flucastr-builder' });
  subDenied('apply_patch', patch('*** Add File: BACKLOG.md', '+x'), { agentType: 'flucastr-builder-retry' });
  for (const agentType of [undefined, 'Explore']) subAllowed('apply_patch', patch('*** Add File: BACKLOG.md', '+x'), { agentType });
  // Command line with --subagent, as the launcher registers it for Codex.
  assert.equal(subCli(subEvent('flucastr-builder', 'apply_patch', patch('*** Update File: src/ui/a.ts'))).status, 0);
  const patchDenial = subCli(subEvent('flucastr-builder', 'apply_patch', patch('*** Add File: BACKLOG.md', '+x')));
  assert.equal(patchDenial.status, 2, patchDenial.stderr);
  assert.match(patchDenial.stderr, /planner record outside the Areas of T1/);
  assert.equal(subCli(subEvent(undefined, 'apply_patch', patch('*** Add File: BACKLOG.md', '+x'))).status, 0);
  assert.equal(subCli(subEvent('flucastr-builder', 'apply_patch', { command: 7 })).status, 2);
  rmSync(recordFile, { force: true });

  console.log('builder-write-guard tests passed');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
