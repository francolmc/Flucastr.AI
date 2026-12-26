#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// Stop hook for the planner (Claude Code, Codex) and the shared check of the Pi planner extension.
// A reply must end with a handover line: ✅ finished, ❓ question, or ⏳ still running.

export const HANDOVER_MESSAGE = 'Flucastr: your turn ends without a handover. If work remains that you can do now, do it instead of announcing it. Otherwise end your reply with one last line, in the person\'s language: "✅ <finished; what the person must do, or nothing>", "❓ <one question with your recommendation>", or "⏳ <what is still running>".';
// B111: sent once after `flucastr-scope before` ran, so the planner reviews the builder's work.
export const WORK_MESSAGE = 'Flucastr: builder work ran since your last stop. If approved work remains that you can do now, do it instead of stopping or asking; ask only for what autonomy.md lists. Otherwise end with your final handover line (✅, ❓ or ⏳).';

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
export function handoverReply(message, backgroundTasks, cwd) {
  const running = Array.isArray(backgroundTasks) ? backgroundTasks.length > 0 : lastLine(message).startsWith('⏳');
  if (!running && takeBuilderWork(cwd)) return WORK_MESSAGE;
  return handoverMissing(message, backgroundTasks) ? HANDOVER_MESSAGE : undefined;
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
  if (!event || typeof event !== 'object' || event.stop_hook_active === true) return;
  const message = event.last_assistant_message;
  if (typeof message !== 'string' || message.trim() === '') return;
  const reply = handoverReply(message, event.background_tasks, event.cwd);
  if (reply === undefined) return;
  process.stdout.write(JSON.stringify({ decision: 'block', reason: reply }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
