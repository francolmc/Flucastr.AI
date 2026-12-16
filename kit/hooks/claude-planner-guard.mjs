#!/usr/bin/env node
import { basename } from 'node:path';

const isSecretEnvFile = (path) => {
  const name = basename(path);
  return name === '.env' || (name.startsWith('.env.') && name !== '.env.example');
};
const denied = (reason) => {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
};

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
} else if (tool === 'Bash') {
  const command = input.command;
  if (typeof command !== 'string') process.exit(0);
  const trimmed = command.trim();
  if (/^(?:\/\S*\/)?git\s+(?:commit|push)(?:\s|$)/.test(trimmed)) {
    denied('Flucastr Claude planner guard: git commit and push are denied');
  }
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
