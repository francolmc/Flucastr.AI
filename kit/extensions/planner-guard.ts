import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { branchRefusal } from "../hooks/open-task.mjs";

// B117: only the person raises a task's handoff cap, in a terminal; the planner does not name its files or extend it.
const capNames = /flucastr-(?:cap|handoffs)\b/;
const capExtend = /flucastr-(?:handoff|scope)["']?\s+extend\b/;
const capReason = "The handoff cap is set by the person only: flucastr-cap, flucastr-handoffs and extend are blocked by the planner guard.";

// B141.3: cwd is the session folder; without it no branch is refused.
/** Accidental-error guard for direct planner tool calls; not a security boundary. */
export function blockedToolCall(toolName: string, input: Record<string, unknown>, cwd?: string): string | undefined {
  if (toolName === "read") {
    const target = typeof input.path === "string" ? input.path : "";
    if (/(^|[\\/])\.env(?:\.(?!example$)[^\\/]+)?$/.test(target)) {
      return "Reading .env and .env.* files is blocked by the planner guard.";
    }
  }

  if (toolName === "write" || toolName === "edit") {
    const target = typeof input.path === "string" ? input.path : "";
    if (capNames.test(target)) return capReason;
  }

  if (toolName !== "bash" || typeof input.command !== "string") return undefined;
  const command = input.command;
  // Deliberately catches direct git subcommands, not indirect shell constructs.
  if (/(^|[;&|]\s*|\b)git\s+(?:-[^\s]+\s+)*(?:commit|push)\b/i.test(command)) {
    return "Direct git commit and push commands are blocked by the planner guard.";
  }
  const branch = branchRefusal(command, cwd);
  if (branch !== undefined) return branch;
  if (capNames.test(command) || capExtend.test(command)) return capReason;
  // Match cat arguments whose basename is .env or any .env.* except .env.example.
  const catCall = /(^|[;&|]\s*|\b)cat\s+([^;&|\n]*)/gi;
  for (const match of command.matchAll(catCall)) {
    const args = match[2].match(/(?:"[^"]*"|'[^']*'|\S+)/g) ?? [];
    for (const raw of args) {
      if (raw.startsWith("-") || raw === "--") continue;
      const target = raw.replace(/^(?:['"])(.*)(?:['"])$/, "$1");
      if (/(^|[\\/])\.env(?:\.(?!example$)[^\\/]+)?$/.test(target)) {
        return "Reading .env and .env.* files with cat is blocked by the planner guard.";
      }
    }
  }
  return undefined;
}

export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event, ctx) => {
    const reason = blockedToolCall(event.toolName, event.input as Record<string, unknown>, ctx?.cwd);
    return reason ? { block: true, reason } : undefined;
  });
}
