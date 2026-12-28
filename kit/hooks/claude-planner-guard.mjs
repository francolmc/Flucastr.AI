#!/usr/bin/env node
import { basename } from 'node:path';
import { branchRefusal } from './open-task.mjs';

const isSecretEnvFile = (path) => {
  const name = basename(path);
  return name === '.env' || (name.startsWith('.env.') && name !== '.env.example');
};
const denied = (reason) => {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
};
// B117: only the person raises a task's handoff cap, in a terminal; the planner does not name its files or extend it.
const capNames = /flucastr-(?:cap|handoffs)\b/;
const capExtend = /flucastr-(?:handoff|scope)["']?\s+extend\b/;
const capReason = 'Flucastr Claude planner guard: the handoff cap is set by the person only (flucastr-cap, flucastr-handoffs and extend are denied)';
// B148.2: a saved tool output is searched or read in parts (at most 200 lines) by the planner and non-builder subagents.
const savedOutput = /\/projects\/[^/]+\/[^/]+\/tool-results\/[^/]+\.txt$/;
const builderAgents = ['flucastr-builder', 'flucastr-builder-retry'];
const outputReason = 'Flucastr Claude planner guard: a saved tool output must not be read whole; search it (grep) or read a part with limit of at most 200 lines';

let event;
try {
  let stdinData = '';
  for await (const chunk of process.stdin) stdinData += chunk;
  event = JSON.parse(stdinData);
} catch {
  denied('Flucastr Claude planner guard: invalid PreToolUse JSON');
}

const tool = event?.tool_name;
const input = event?.tool_input ?? {};
if (tool === 'Read') {
  const filePath = input.file_path;
  if (typeof filePath === 'string' && isSecretEnvFile(filePath)) {
    denied('Flucastr Claude planner guard: reading environment secret files is denied');
  }
  const limit = Number(input.limit);
  const partial = input.limit !== undefined && input.limit !== null && Number.isInteger(limit) && limit > 0 && limit <= 200;
  if (typeof filePath === 'string' && savedOutput.test(filePath) && !builderAgents.includes(event?.agent_type) && !partial) {
    denied(outputReason);
  }
} else if (['Edit', 'MultiEdit', 'Write', 'NotebookEdit'].includes(tool)) {
  const target = input.file_path ?? input.notebook_path;
  if (typeof target === 'string' && capNames.test(target)) denied(capReason);
} else if (tool === 'Bash') {
  const command = input.command;
  if (typeof command !== 'string') process.exit(0);
  const trimmed = command.trim();
  if (/^(?:\/\S*\/)?git\s+(?:commit|push)(?:\s|$)/.test(trimmed)) {
    denied('Flucastr Claude planner guard: git commit and push are denied');
  }
  if (capNames.test(command) || capExtend.test(command)) denied(capReason);
  // B141.3: no branch for another task while a task is started, or from a task branch with uncommitted changes.
  const branch = branchRefusal(command, event?.cwd);
  if (branch !== undefined) denied(`Flucastr Claude planner guard: ${branch}`);
  // Inspect only a direct cat invocation and its simple shell-tokenized arguments.
  const match = trimmed.match(/^(?:(?:command\s+)?(?:\/\S*\/)?cat)(?:\s+|$)(.*)$/);
  if (match) {
    const args = match[1].match(/'[^']*'|"[^"]*"|\\.|\S+/g) ?? [];
    for (const arg of args) {
      if (arg === '--') continue;
      const path = arg.replace(/^(?:'([^']*)'|"([^"]*)"|(.*))$/, (_, single, double, bare) => single ?? double ?? bare);
      if (path.startsWith('-')) continue;
      if (isSecretEnvFile(path)) {
        denied('Flucastr Claude planner guard: reading environment secret files is denied');
      }
    }
  }
}
process.exit(0);
