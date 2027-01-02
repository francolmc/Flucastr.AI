#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { closeSync, openSync, readSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
// B173.2: the builder's handover limit, shared by the Pi builder extension and the Claude Code builder (B173.3).
// The limit is the token cap FLUCASTR_BUILDER_CONTEXT (default 100000; 0 turns the handover off), or 70% of the
// model's context window when that is lower. The exports are pure logic, imported by the Pi extension; the
// command-line entry (PostToolUse hook, B173.3) reads the transcript tail and asks each builder once.

export const BUILDER_CONTEXT_DEFAULT = 100000;
export const BUILDER_CONTEXT_SHARE = 0.7;
// B173.3: the Claude Code custom agent types of the builder (the planner's --agents lines).
export const BUILDER_AGENT_TYPES = ['flucastr-builder', 'flucastr-builder-retry'];
const TRANSCRIPT_WINDOW = 512 * 1024;

// The token count at which a builder is asked to hand over, or undefined when the handover is off.
export function builderContextLimit(contextWindow) {
  const raw = process.env.FLUCASTR_BUILDER_CONTEXT;
  let cap = BUILDER_CONTEXT_DEFAULT;
  if (raw !== undefined && raw.trim() !== '') {
    const value = Number(raw);
    if (Number.isFinite(value) && value >= 0) cap = value;
  }
  if (cap === 0) return undefined;
  const limits = [cap];
  if (typeof contextWindow === 'number' && Number.isFinite(contextWindow) && contextWindow > 0) {
    limits.push(contextWindow * BUILDER_CONTEXT_SHARE);
  }
  return Math.min(...limits);
}

// True when `tokens` is a number at or over `limit`; false without a count or without a limit.
export function builderHandoverDue(tokens, limit) {
  return typeof tokens === 'number' && Number.isFinite(tokens) && limit !== undefined && tokens >= limit;
}

// The message that asks a builder to write its handover report (or completed, when nothing is left).
export function handoverRequest(id) {
  const target = id ? ` as docs/handoffs/${id}.report.md` : '';
  return `Flucastr: your context is near its limit. Write the handoff report now${target}, following the report template: **Status:** handover, with what is Done, what is Pending and what was checked. If nothing is left to do, use **Status:** completed instead. Then stop; do not start new work.`;
}

// B173.3: the last assistant usage of a transcript (main or subagent file): input + cache read + cache creation.
// Reads only the last 512 KB and skips lines that are not JSON or carry no usage. Missing file or usage: undefined.
export function lastUsageTokens(path) {
  let text;
  try {
    const size = statSync(path).size;
    const start = Math.max(0, size - TRANSCRIPT_WINDOW);
    const buffer = Buffer.alloc(size - start);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, buffer, 0, buffer.length, start);
    } finally {
      closeSync(fd);
    }
    text = buffer.toString('utf8');
  } catch {
    return undefined;
  }
  const lines = text.split('\n');
  for (let index = lines.length - 1; index >= 0; index--) {
    let entry;
    try {
      entry = JSON.parse(lines[index]);
    } catch {
      continue;
    }
    const usage = entry?.type === 'assistant' ? entry.message?.usage : undefined;
    if (!usage || typeof usage !== 'object') continue;
    const numbers = [usage.input_tokens, usage.cache_read_input_tokens, usage.cache_creation_input_tokens].filter((value) => typeof value === 'number');
    return numbers.length === 0 ? undefined : numbers.reduce((sum, value) => sum + value, 0);
  }
  return undefined;
}

// Claude Code ids are plain words (UUIDs, hex); anything else never becomes part of a path.
const safeId = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value);

// B173.3: which transcript to measure for a PostToolUse event, and the key that asks each builder once.
// A builder subagent (agent_type flucastr-builder or -retry) is measured in its own file, derived from the parent's
// transcript_path as <dir>/<session>/subagents/agent-<agent_id>.jsonl (or transcript_path itself when it is that file).
// A manually launched builder (FLUCASTR_BUILDER_ID set, no agent_type) is measured by its own transcript_path.
// The planner and other subagent types have no target.
export function handoverTarget(event, env) {
  const transcript = event.transcript_path;
  if (typeof transcript !== 'string' || transcript === '') return undefined;
  const session = typeof event.session_id === 'string' && event.session_id !== '' ? event.session_id : basename(transcript, '.jsonl');
  const agentType = event.agent_type;
  if (agentType === undefined || agentType === null || agentType === '') {
    if (!env.FLUCASTR_BUILDER_ID) return undefined;
    return { path: transcript, key: `builder:${session}` };
  }
  if (!BUILDER_AGENT_TYPES.includes(agentType)) return undefined;
  const agentId = event.agent_id;
  if (!safeId(agentId)) return undefined;
  if (basename(dirname(transcript)) === 'subagents') return { path: transcript, key: `agent:${session}:${agentId}` };
  if (!safeId(session)) return undefined;
  return { path: join(dirname(transcript), session, 'subagents', `agent-${agentId}.jsonl`), key: `agent:${session}:${agentId}` };
}

// True the first time `key` is seen on this machine (a marker file under the temp folder); false after, or when it cannot be written.
export function claimOnce(key) {
  const name = `flucastr-builder-handover-${createHash('sha256').update(key).digest('hex').slice(0, 32)}`;
  try {
    writeFileSync(join(tmpdir(), name), '', { flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

// B173.3: the PostToolUse hook. Prints the request as additionalContext once per session and agent at the limit.
// Silent otherwise and always exits 0, so it never blocks a tool call.
async function main() {
  let event;
  try {
    let stdinData = '';
    for await (const chunk of process.stdin) stdinData += chunk;
    event = JSON.parse(stdinData);
  } catch {
    return;
  }
  if (!event || typeof event !== 'object') return;
  const limit = builderContextLimit(undefined);
  if (limit === undefined) return;
  const target = handoverTarget(event, process.env);
  if (target === undefined) return;
  if (!builderHandoverDue(lastUsageTokens(target.path), limit)) return;
  if (!claimOnce(target.key)) return;
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: handoverRequest(process.env.FLUCASTR_BUILDER_ID) },
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(() => {});
}
