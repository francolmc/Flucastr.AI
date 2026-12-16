import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

/** Accidental-error guard for direct planner tool calls; not a security boundary. */
export function blockedToolCall(toolName: string, input: Record<string, unknown>): string | undefined {
  if (toolName === "read") {
    const target = typeof input.path === "string" ? input.path : "";
    if (/(^|[\\/])\.env(?:\.(?!example$)[^\\/]+)?$/.test(target)) {
      return "Reading .env and .env.* files is blocked by the planner guard.";
    }
  }

  if (toolName !== "bash" || typeof input.command !== "string") return undefined;
  const command = input.command;
  // Deliberately catches direct git subcommands, not indirect shell constructs.
  if (/(^|[;&|]\s*|\b)git\s+(?:-[^\s]+\s+)*(?:commit|push)\b/i.test(command)) {
    return "Direct git commit and push commands are blocked by the planner guard.";
  }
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
  pi.on("tool_call", async (event) => {
    const reason = blockedToolCall(event.toolName, event.input as Record<string, unknown>);
    return reason ? { block: true, reason } : undefined;
  });
}
