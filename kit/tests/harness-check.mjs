#!/usr/bin/env node
// Checks, with the real tools and a fake model, that a planner reply without a turn handover
// gets the kit's reminder. Runs kit/bin/flucastr as the planner for each tool, in temporary
// homes, with a fake key and a fake model server in this process. No real model or account.
//
// Usage: node kit/tests/harness-check.mjs [claude|pi|codex ...]   (no argument: all three)
// Exit: 0 every requested tool ok; 1 some failed; 2 some not installed (not checked) or bad argument.
import { spawn } from 'node:child_process';
import { accessSync, constants, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const kit = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const launcher = join(kit, 'bin/flucastr');
const MARK = 'your turn ends without a handover';
const KEY = 'fake-key';
const TOOLS = ['claude', 'pi', 'codex'];
const TIMEOUT_MS = 90_000;
const SETTLE_KILL_MS = 10_000;
const TAIL_LINES = 20;
const USAGE = 'usage: node kit/tests/harness-check.mjs [claude|pi|codex ...]';

// Fake model server: answers every request; the reply carries the handover marker only
// when the request already contains the kit's reminder. Records one flag per model request.
function startFakeModel() {
  const nudges = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const path = req.url.split('?')[0];
      if (req.method !== 'POST') return json(res, '{"data":[]}');
      if (path.endsWith('/count_tokens')) return json(res, '{"input_tokens":1}');
      const nudged = body.includes(MARK);
      const text = nudged ? 'Listo.\n✅ Nada pendiente.' : 'Informe con evidencia, sin entrega.';
      if (/\/(messages|responses|chat\/completions)$/.test(path)) nudges.push(nudged);
      if (path.endsWith('/messages')) return anthropicStream(res, text);
      if (path.endsWith('/responses')) return responsesStream(res, text);
      return chatStream(res, text);
    });
  });
  return new Promise((resolveStart) => {
    server.listen(0, '127.0.0.1', () => {
      resolveStart({
        port: server.address().port,
        nudges,
        close: () => {
          server.close();
          server.closeAllConnections();
        },
      });
    });
  });
}

function json(res, body) {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(body);
}

function sendEvents(res, events) {
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const [event, data] of events) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  res.end();
}

function anthropicStream(res, text) {
  sendEvents(res, [
    ['message_start', { type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'fake', content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } }],
    ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }],
    ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    ['message_delta', { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 5 } }],
    ['message_stop', { type: 'message_stop' }],
  ]);
}

function responsesStream(res, text) {
  const item = { type: 'message', id: 'm1', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] };
  sendEvents(res, [
    ['response.created', { type: 'response.created', response: { id: 'r1' } }],
    ['response.output_item.added', { type: 'response.output_item.added', output_index: 0, item: { ...item, content: [] } }],
    ['response.output_text.delta', { type: 'response.output_text.delta', output_index: 0, content_index: 0, item_id: 'm1', delta: text }],
    ['response.output_item.done', { type: 'response.output_item.done', output_index: 0, item }],
    ['response.completed', { type: 'response.completed', response: { id: 'r1', status: 'completed', output: [item], usage: { input_tokens: 1, input_tokens_details: null, output_tokens: 5, output_tokens_details: null, total_tokens: 6 } } }],
  ]);
}

function chatStream(res, text) {
  const base = { id: 'c1', object: 'chat.completion.chunk', created: 1, model: 'fake' };
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: text }, finish_reason: null }] })}\n\n`);
  res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 5, total_tokens: 6 } })}\n\n`);
  res.end('data: [DONE]\n\n');
}

// Per-tool setup: a fresh environment, the arguments of a planner run, and how the prompt is sent.
const SPECS = {
  claude: {
    args: ['-p', 'hola', '--output-format', 'stream-json', '--verbose', '--include-hook-events'],
    env: (home, port) => ({
      CLAUDE_CONFIG_DIR: join(home, '.claude'),
      ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}`,
      ANTHROPIC_API_KEY: KEY,
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
    }),
    setup: () => {},
    stdin: null,
  },
  pi: {
    args: ['--mode', 'rpc', '--no-session'],
    env: (home) => ({ PI_CODING_AGENT_DIR: join(home, 'agent'), PI_OFFLINE: '1' }),
    setup: (home, port) => {
      mkdirSync(join(home, 'agent'), { recursive: true });
      const models = { providers: { fake: { baseUrl: `http://127.0.0.1:${port}/v1`, api: 'openai-completions', apiKey: KEY, models: [{ id: 'gpt-6.1-terra' }] } } };
      writeFileSync(join(home, 'agent', 'models.json'), JSON.stringify(models));
    },
    stdin: '{"type":"prompt","message":"hola"}\n',
    settled: 'agent_settled',
  },
  codex: {
    args: ['exec', '--skip-git-repo-check', '--dangerously-bypass-hook-trust', 'hola'],
    env: (home) => ({ CODEX_HOME: join(home, 'codex'), FAKE_KEY: KEY }),
    setup: (home, port) => {
      mkdirSync(join(home, 'codex'), { recursive: true });
      writeFileSync(join(home, 'codex', 'config.toml'), `model_provider = "fake"\n[model_providers.fake]\nname = "fake"\nbase_url = "http://127.0.0.1:${port}/v1"\nwire_api = "responses"\nenv_key = "FAKE_KEY"\n`);
    },
    stdin: null,
  },
};

// The child starts from scratch: only PATH (with this node first, for the hooks), HOME, TERM, LANG and the tool's own variables.
function childEnv(home, extra) {
  return { PATH: [dirname(process.execPath), process.env.PATH ?? ''].join(delimiter), HOME: home, TERM: 'xterm', LANG: 'C.UTF-8', ...extra };
}

function findExecutable(name) {
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (!dir) continue;
    const file = join(dir, name);
    try {
      if (statSync(file).isFile()) {
        accessSync(file, constants.X_OK);
        return file;
      }
    } catch {
      // Not here; keep looking.
    }
  }
  return null;
}

async function checkTool(tool, temp) {
  const spec = SPECS[tool];
  const root = join(temp, tool);
  const home = join(root, 'home');
  const work = join(root, 'work');
  mkdirSync(home, { recursive: true });
  mkdirSync(work, { recursive: true });
  const model = await startFakeModel();
  try {
    spec.setup(home, model.port);
    const { output, timedOut, error } = await new Promise((resolveRun) => {
      let text = '';
      let timedOutFlag = false;
      let errorText = null;
      const child = spawn(launcher, [tool, ...spec.args], { cwd: work, env: childEnv(home, spec.env(home, model.port)), stdio: ['pipe', 'pipe', 'pipe'] });
      const timer = setTimeout(() => {
        timedOutFlag = true;
        child.kill('SIGKILL');
      }, TIMEOUT_MS);
      const collect = (chunk) => {
        text += chunk;
        if (spec.settled && text.includes(spec.settled) && !child.stdin.destroyed) {
          child.stdin.end();
          setTimeout(() => child.kill('SIGKILL'), SETTLE_KILL_MS).unref();
        }
      };
      child.stdout.on('data', collect);
      child.stderr.on('data', collect);
      child.stdin.on('error', () => {});
      child.on('error', (failure) => {
        errorText = String(failure);
      });
      child.on('close', () => {
        clearTimeout(timer);
        resolveRun({ output: text, timedOut: timedOutFlag, error: errorText });
      });
      if (spec.stdin) child.stdin.write(spec.stdin);
      else child.stdin.end();
    });
    const nudges = model.nudges;
    const first = nudges.indexOf(false);
    if (first >= 0 && nudges.slice(first + 1).includes(true)) {
      return { status: 'ok', detail: `${nudges.length} model requests; the reminder came after the reply without it` };
    }
    const seen = nudges.length ? nudges.map((nudged) => (nudged ? 'with reminder' : 'no reminder')).join(', ') : 'no model request';
    const reason = [`requests: ${seen}`, timedOut ? `timed out after ${TIMEOUT_MS / 1000} s` : null, error].filter(Boolean).join('; ');
    const tail = output.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').split('\n').slice(-TAIL_LINES).join('\n').trimEnd();
    return { status: 'failed', detail: reason, tail };
  } finally {
    model.close();
  }
}

const args = process.argv.slice(2);
const invalid = args.filter((name) => !TOOLS.includes(name));
if (invalid.length) {
  console.error(`harness-check: unknown tool ${invalid.join(', ')}; ${USAGE}`);
  process.exit(2);
}
const names = args.length ? [...new Set(args)] : TOOLS;

const temp = mkdtempSync(join(tmpdir(), 'flucastr-harness-'));
let failed = false;
let missing = false;
try {
  for (const name of names) {
    if (!findExecutable(name)) {
      missing = true;
      console.log(`${name}: not checked — not installed (not on PATH)`);
      continue;
    }
    const result = await checkTool(name, temp);
    if (result.status === 'ok') {
      console.log(`${name}: ok — ${result.detail}`);
    } else {
      failed = true;
      console.log(`${name}: failed — ${result.detail}`);
      if (result.tail) console.log(result.tail);
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
// A failure outranks a missing tool: 1 is the stronger signal.
process.exit(failed ? 1 : missing ? 2 : 0);
