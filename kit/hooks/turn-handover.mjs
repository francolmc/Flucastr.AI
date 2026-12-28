#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startedTasks } from './open-task.mjs';
// Stop hook for the planner (Claude Code, Codex) and the shared check of the Pi planner extension.
// A reply must end with a handover line: ✅ finished, ❓ question, or ⏳ still running.

export const HANDOVER_MESSAGE = 'Flucastr: your turn ends without a handover. If work remains that you can do now, do it instead of announcing it. Otherwise end your reply with one last line, in the person\'s language: "✅ <finished; what the person must do, or nothing>", "❓ <one question with your recommendation>", or "⏳ <what is still running>".';
// B111: sent once after `flucastr-scope before` ran, so the planner reviews the builder's work.
export const WORK_MESSAGE = 'Flucastr: builder work ran since your last stop. If approved work remains that you can do now, do it instead of stopping or asking; ask only for what autonomy.md lists. Otherwise end with your final handover line (✅, ❓ or ⏳).';
// B141.1: sent when the reply ends with ⏳ but the tool reports no running background work.
export const NOTHING_RUNNING_MESSAGE = 'Flucastr: your reply ends with ⏳ but nothing is running. ⏳ is only for work running now that will call you back. If approved work remains that you can do now, do it. If it is blocked or waits on the person, end with "❓ <one question with your recommendation>".';

// B141.2: sent when the reply ends with ✅ while a task is started and not Done.
export function openTaskMessage(ids) {
  return `Flucastr: task ${ids.join(', ')} is started and not Done, so the reply cannot end with ✅. Finish it; do not start or propose another task or branch. If it is blocked, end with "❓" asking the person how to unblock it or whether to park it (only with their yes: a "Parked: <reason>" line in docs/tasks/<ID>.md).`;
}

function lastLine(message) {
  const lines = String(message ?? '').split('\n').filter((line) => line.trim() !== '');
  return (lines.at(-1) ?? '').replace(/^[\s>*_#-]+/, '');
}

// True when the last non-empty line, after leading `> * _ # -` and spaces, lacks a handover marker.
// ⏳ does not count when the tool reports no background work (background_tasks is an empty array).
export function handoverMissing(message, backgroundTasks) {
  const last = lastLine(message);
  if (last.startsWith('✅') || last.startsWith('❓')) return false;
  if (last.startsWith('⏳')) return Array.isArray(backgroundTasks) && backgroundTasks.length === 0;
  return true;
}

// B111: removes the builder-work marker of the repository at cwd and returns true when it existed.
export function takeBuilderWork(cwd) {
  if (typeof cwd !== 'string' || cwd === '') return false;
  let marker;
  try {
    marker = execFileSync('git', ['rev-parse', '--git-path', 'flucastr-work'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return false;
  }
  const path = resolve(cwd, marker);
  if (!existsSync(path)) return false;
  rmSync(path, { force: true });
  return true;
}

// The message to send back, or undefined when the reply may end. Work takes precedence over a missing
// handover line, but not over a running background task: the marker stays until that task ends.
// B141.1: a ⏳ ending with an empty background list gets NOTHING_RUNNING_MESSAGE, after the work check.
// B141.2: a ✅ is refused last, only with no background work, when startedTasks(cwd) names a task.
export function handoverReply(message, backgroundTasks, cwd) {
  const running = Array.isArray(backgroundTasks) ? backgroundTasks.length > 0 : lastLine(message).startsWith('⏳');
  if (!running && takeBuilderWork(cwd)) return WORK_MESSAGE;
  if (!handoverMissing(message, backgroundTasks)) {
    if (running || !lastLine(message).startsWith('✅')) return undefined;
    const ids = startedTasks(cwd);
    return ids.length > 0 ? openTaskMessage(ids) : undefined;
  }
  return lastLine(message).startsWith('⏳') ? NOTHING_RUNNING_MESSAGE : HANDOVER_MESSAGE;
}

// B113: a session that resends too much context warns the person. FLUCASTR_CONTEXT_WARN sets the token limit; 0 disables it.
const CONTEXT_WARN_DEFAULT = 100000;
const TRANSCRIPT_WINDOW = 512 * 1024;

export function contextLimit() {
  const raw = process.env.FLUCASTR_CONTEXT_WARN;
  if (raw === undefined || raw.trim() === '') return CONTEXT_WARN_DEFAULT;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : CONTEXT_WARN_DEFAULT;
}

// The notice for a context of `tokens` tokens, or undefined when it is under the limit or the limit is 0.
export function contextNotice(tokens) {
  const limit = contextLimit();
  if (limit === 0 || typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens < limit) return undefined;
  return `Flucastr: this session resends about ${Math.round(tokens / 1000)}k tokens on every step. When the current task closes, start a new session: the backlog and task sheet keep the state.`;
}

function usageTotal(values) {
  const numbers = values.filter((value) => typeof value === 'number');
  return numbers.length === 0 ? undefined : numbers.reduce((sum, value) => sum + value, 0);
}

// Tokens of the last reply in a transcript: Claude (last assistant line, not a sidechain) or Codex (last token_count).
// Reads only the last 512 KB and skips lines that are not JSON. Missing file or usage: undefined.
export function transcriptTokens(path) {
  if (typeof path !== 'string' || path === '') return undefined;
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
    if (!entry || typeof entry !== 'object') continue;
    if (entry.type === 'assistant' && entry.isSidechain !== true) {
      const usage = entry.message?.usage;
      if (!usage || typeof usage !== 'object') return undefined;
      return usageTotal([usage.input_tokens, usage.cache_read_input_tokens, usage.cache_creation_input_tokens]);
    }
    if (entry.payload?.type === 'token_count') {
      const input = entry.payload.info?.last_token_usage?.input_tokens;
      return typeof input === 'number' ? input : undefined;
    }
  }
  return undefined;
}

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
  const notice = contextNotice(transcriptTokens(event.transcript_path));
  // stop_hook_active: never block again, but the notice still shows.
  if (event.stop_hook_active !== true) {
    const message = event.last_assistant_message;
    if (typeof message === 'string' && message.trim() !== '') {
      const reply = handoverReply(message, event.background_tasks, event.cwd);
      if (reply !== undefined) {
        process.stdout.write(JSON.stringify({ decision: 'block', reason: reply }));
        return;
      }
    }
  }
  if (notice !== undefined) process.stdout.write(JSON.stringify({ systemMessage: notice }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
