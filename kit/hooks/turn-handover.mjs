#!/usr/bin/env node
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// Stop hook for the planner (Claude Code, Codex) and the shared check of the Pi planner extension.
// A reply must end with a handover line: ✅ finished, ❓ question, or ⏳ still running.

export const HANDOVER_MESSAGE = 'Flucastr: your turn ends without a handover. If work remains that you can do now, do it instead of announcing it. Otherwise end your reply with one last line, in the person\'s language: "✅ <finished; what the person must do, or nothing>", "❓ <one question with your recommendation>", or "⏳ <what is still running>".';

// True when the last non-empty line, after leading `> * _ # -` and spaces, lacks a handover marker.
// ⏳ does not count when the tool reports no background work (background_tasks is an empty array).
export function handoverMissing(message, backgroundTasks) {
  const lines = String(message ?? '').split('\n').filter((line) => line.trim() !== '');
  const last = (lines.at(-1) ?? '').replace(/^[\s>*_#-]+/, '');
  if (last.startsWith('✅') || last.startsWith('❓')) return false;
  if (last.startsWith('⏳')) return Array.isArray(backgroundTasks) && backgroundTasks.length === 0;
  return true;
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
  if (!handoverMissing(message, event.background_tasks)) return;
  process.stdout.write(JSON.stringify({ decision: 'block', reason: HANDOVER_MESSAGE }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
