import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const kit = resolve(new URL('..', import.meta.url).pathname);
const script = join(kit, 'bin/flucastr-usage');
chmodSync(script, 0o755);

const folder = '/work/synthetic-project';
const sandbox = mkdtempSync(join(tmpdir(), 'flucastr-usage-work-'));
let homes = 0;
const freshHome = () => {
  const home = join(sandbox, `home-${homes++}`);
  mkdirSync(home);
  return home;
};
const write = (path, lines) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.map((line) => JSON.stringify(line)).join('\n') + '\n');
};
const at = (i) => new Date(Date.UTC(2026, 11, 20, 8) + i * 60000).toISOString();

// One planner step per call, in each tool's log format. A call is {name, args}; Codex gets it as a function_call.
const logs = {
  claude(home, calls) {
    write(join(home, '.claude/projects/-work-synthetic-project/c1.jsonl'), calls.map((c, i) => ({ type: 'assistant', timestamp: at(i),
      message: { id: `m${i}`, model: 'claude-x', usage: { input_tokens: 100, output_tokens: 10 },
        content: [{ type: 'tool_use', name: c.name, input: c.args }] } })));
  },
  pi(home, calls) {
    write(join(home, '.pi/agent/sessions/--work-synthetic-project--/s1.jsonl'), calls.map((c, i) => ({ type: 'message', timestamp: at(i),
      message: { role: 'assistant', model: 'pi-x', usage: { input: 100, output: 10, cacheRead: 0, cacheWrite: 0 },
        content: [{ type: 'toolCall', name: c.name, arguments: c.args }] } })));
  },
  codex(home, calls) {
    write(join(home, '.codex/sessions/2026/12/22/rollout-1.jsonl'), [{ type: 'session_meta', timestamp: at(0), payload: { cwd: folder } },
      ...calls.flatMap((c, i) => [
        { type: 'response_item', timestamp: at(i), payload: { type: 'function_call', name: c.name, arguments: JSON.stringify(c.args) } },
        { type: 'event_msg', timestamp: at(i), payload: { type: 'token_count', info: { total_token_usage: { total_tokens: 1000 * (i + 1) },
          last_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10 } } } },
      ])]);
  },
};

const run = (home) => spawnSync(script, ['--since', '2026-01-01', folder], { env: { PATH: process.env.PATH, HOME: home }, encoding: 'utf8' });
// Planner steps of a task row ("task handoffs planner steps ..."), or null when the task has no row.
const stepsOf = (out, task) => {
  const m = new RegExp(`^${task}\\s+\\d+\\s+(\\d+)\\s`, 'm').exec(out);
  return m ? Number(m[1]) : null;
};
const scenario = (tool, calls) => {
  const home = freshHome();
  logs[tool](home, calls);
  const r = run(home);
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const bash = (command) => ({ name: 'Bash', args: { command } });
const TOOLS = ['claude', 'pi', 'codex'];

for (const tool of TOOLS) {
  test(`${tool}: reads, quoted text and heredoc bodies of another task do not change the task`, () => {
    const out = scenario(tool, [
      bash('flucastr-handoff prepare B1'),
      { name: 'Read', args: { file_path: '/work/synthetic-project/docs/handoffs/T1.md' } },
      bash('cat docs/handoffs/T1.md'),
      bash('grep -n x docs/handoffs/T1.md'),
      bash('echo "flucastr-handoff prepare T1"'),
      bash("cat <<'EOF' > notes.txt\nflucastr-handoff prepare T1\nEOF"),
    ]);
    assert.doesNotMatch(out, /^T1\s/m);
    assert.equal(stepsOf(out, 'B1'), 6);
  });

  test(`${tool}: real flucastr-handoff and flucastr-scope commands set the task in every position`, () => {
    const forms = [
      'flucastr-handoff prepare B10.1', 'flucastr-handoff collect B11', 'flucastr-handoff accept B12',
      'flucastr-handoff recheck B13', 'flucastr-scope before B14.1', 'cd /x && flucastr-handoff prepare B15',
      'true; flucastr-handoff prepare B16', 'false || flucastr-handoff prepare B17', 'echo x | flucastr-handoff prepare B18',
      'echo x\nflucastr-handoff prepare B19', 'for i in 1; do flucastr-handoff prepare B20; done',
      'if true; then flucastr-scope before B21; fi', 'bash ~/.flucastr/kit/bin/flucastr-handoff prepare B22',
      'node "$kit/bin/flucastr-handoff" prepare B23', '"$kit/bin/flucastr-handoff" prepare B24',
    ];
    const out = scenario(tool, forms.map(bash));
    forms.forEach((_, i) => assert.equal(stepsOf(out, `B${10 + i}`), 1, `form ${i} sets B${10 + i}`));
  });

  test(`${tool}: writing docs/handoffs/<ID>.md sets the task; reading it and .report.md do not`, () => {
    const out = scenario(tool, [
      { name: 'Write', args: { file_path: '/work/synthetic-project/docs/handoffs/B40.md' } },
      { name: 'Edit', args: { file_path: '/work/synthetic-project/docs/handoffs/B41.md' } },
      { name: 'write', args: { path: 'docs/handoffs/B42.md' } },
      { name: 'edit', args: { path: 'docs/handoffs/B43.md' } },
      { name: 'Read', args: { file_path: '/work/synthetic-project/docs/handoffs/B44.md' } },
      { name: 'Write', args: { file_path: '/work/synthetic-project/docs/handoffs/B45.report.md' } },
    ]);
    assert.equal(stepsOf(out, 'B40'), 1);
    assert.equal(stepsOf(out, 'B41'), 1);
    assert.equal(stepsOf(out, 'B42'), 1);
    assert.equal(stepsOf(out, 'B43'), 3);
    assert.equal(stepsOf(out, 'B44'), null);
    assert.equal(stepsOf(out, 'B45'), null);
  });

  test(`${tool}: git switch -c and checkout -b to a task branch set the task`, () => {
    const out = scenario(tool, [
      bash('git switch -c fix/b50-texto'),
      bash('git checkout -b chore/b51-y'),
      bash('git switch -c docs/b52-z'),
      bash('git switch -c other/b53'),
    ]);
    assert.equal(stepsOf(out, 'B50'), 1);
    assert.equal(stepsOf(out, 'B51'), 1);
    assert.equal(stepsOf(out, 'B52'), 2);
    assert.equal(stepsOf(out, 'B53'), null);
  });

  test(`${tool}: a close counts its own step to its task, then the task is "-"; closing another task changes nothing`, () => {
    const out = scenario(tool, [
      bash('flucastr-handoff prepare B60'),
      bash('flucastr-handoff close B60'),
      bash('ls'),
      bash('flucastr-handoff prepare B61'),
      bash('flucastr-handoff close B9'),
      bash('ls'),
    ]);
    assert.equal(stepsOf(out, 'B60'), 2);
    assert.equal(stepsOf(out, '-'), 1);
    assert.equal(stepsOf(out, 'B61'), 3);
  });
}

test('codex: exec code, argv shell calls, apply_patch and tool output', () => {
  const home = freshHome();
  const meta = { type: 'session_meta', timestamp: at(0), payload: { cwd: folder } };
  const usage = (i) => ({ type: 'event_msg', timestamp: at(i), payload: { type: 'token_count', info: {
    total_token_usage: { total_tokens: 1000 * (i + 1) }, last_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10 } } } });
  const item = (i, payload) => [{ type: 'response_item', timestamp: at(i), payload }, usage(i)];
  write(join(home, '.codex/sessions/2026/12/22/rollout-1.jsonl'), [meta,
    ...item(1, { type: 'custom_tool_call', name: 'exec',
      input: 'tools.exec_command({cmd:"cd /x && /k/flucastr-handoff prepare B70"})' }),
    ...item(2, { type: 'function_call', name: 'shell', arguments: JSON.stringify({ command: ['bash', '-lc', 'cd /x && flucastr-handoff prepare B71'] }) }),
    ...item(3, { type: 'custom_tool_call', name: 'apply_patch',
      input: '*** Begin Patch\n*** Update File: docs/handoffs/B72.md\n@@\n-a\n+b\n*** End Patch' }),
    ...item(4, { type: 'function_call', name: 'exec_command', arguments: JSON.stringify({ cmd: 'cat docs/handoffs/B73.md' }) }),
    ...item(5, { type: 'function_call_output', call_id: 'c1', output: 'flucastr-handoff prepare B74' }),
    ...item(6, { type: 'function_call', name: 'exec_command', arguments: JSON.stringify({ cmd: 'ls' }) }),
  ]);
  const out = run(home).stdout;
  assert.equal(stepsOf(out, 'B70'), 1);
  assert.equal(stepsOf(out, 'B71'), 1);
  assert.equal(stepsOf(out, 'B72'), 4);
  assert.equal(stepsOf(out, 'B73'), null);
  assert.equal(stepsOf(out, 'B74'), null);
});

test('codex: quoted cmd key, template literal and a patch inside exec set the task; a comment hides nothing', () => {
  const home = freshHome();
  const meta = { type: 'session_meta', timestamp: at(0), payload: { cwd: folder } };
  const usage = (i) => ({ type: 'event_msg', timestamp: at(i), payload: { type: 'token_count', info: {
    total_token_usage: { total_tokens: 1000 * (i + 1) }, last_token_usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10 } } } });
  const exec = (i, input) => [{ type: 'response_item', timestamp: at(i), payload: { type: 'custom_tool_call', name: 'exec', input } }, usage(i)];
  write(join(home, '.codex/sessions/2026/12/22/rollout-1.jsonl'), [meta,
    ...exec(1, 'tools.exec_command({"cmd":"flucastr-handoff prepare B80"})'),
    ...exec(2, 'tools.exec_command({cmd:`cd /x\nflucastr-handoff prepare B81`})'),
    ...exec(3, 'const patch = "*** Begin Patch\\n*** Add File: docs/handoffs/B82.md\\n+x\\n*** End Patch";'),
    ...exec(4, 'const patch = `*** Begin Patch\n*** Add File: notes.md\n+*** Add File: docs/handoffs/T1.md\n*** End Patch`;'),
    ...exec(5, 'tools.exec_command({cmd:"# it\'s ready\\nflucastr-handoff prepare B83"})'),
  ]);
  const out = run(home).stdout;
  assert.equal(stepsOf(out, 'B80'), 1);
  assert.equal(stepsOf(out, 'B81'), 1);
  assert.equal(stepsOf(out, 'B82'), 2);
  assert.equal(stepsOf(out, 'B83'), 1);
  assert.equal(stepsOf(out, 'T1'), null);
});

test('claude: a command after a heredoc counts; escaped quotes and a quoted argv script stay quoted', () => {
  const out = scenario('claude', [
    bash('cat <<EOF > f\ntext\nflucastr-handoff prepare T1\nEOF\nflucastr-handoff prepare B90'),
    bash('cat <<-END > f\n\ttext\n\tEND\nflucastr-handoff prepare B91'),
    bash('echo "say \\" ; flucastr-handoff prepare T2"'),
    { name: 'shell', args: { command: ['bash', '-lc', 'echo "x; flucastr-handoff prepare T3"'] } },
    bash('echo "x" ; flucastr-handoff prepare B92'),
    bash('echo "xy" ; flucastr-handoff prepare B93'),
    { name: 'shell', args: { command: ['bash', '-lc', 'flucastr-handoff prepare B94'] } },
  ]);
  assert.equal(stepsOf(out, 'B90'), 1);
  assert.equal(stepsOf(out, 'B92'), 1);
  assert.equal(stepsOf(out, 'B93'), 1);
  assert.equal(stepsOf(out, 'B94'), 1);
  assert.equal(stepsOf(out, 'B91'), 3);
  assert.equal(stepsOf(out, 'T1'), null);
  assert.equal(stepsOf(out, 'T2'), null);
  assert.equal(stepsOf(out, 'T3'), null);
});

test.after(() => rmSync(sandbox, { recursive: true, force: true }));
