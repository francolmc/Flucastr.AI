import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { contextNotice, handoverReply } from "../hooks/turn-handover.mjs";

/** Text of the last assistant message in the proposed context, or undefined when there is none. */
export function lastAssistantText(contextMessages: unknown): string | undefined {
  if (!Array.isArray(contextMessages)) return undefined;
  for (let index = contextMessages.length - 1; index >= 0; index--) {
    const message = contextMessages[index] as { role?: unknown; content?: unknown } | undefined;
    if (message?.role !== "assistant") continue;
    if (typeof message.content === "string") return message.content;
    if (!Array.isArray(message.content)) return "";
    return message.content
      .filter((block: { type?: unknown; text?: unknown }) => block?.type === "text" && typeof block.text === "string")
      .map((block: { text: string }) => block.text)
      .join("\n");
  }
  return undefined;
}

/** Asks once per agent start for a handover line when a completed reply lacks one (planner only). B113: also warns once per agent start when the context is large. */
export default function (pi: ExtensionAPI) {
  let insisted = false;
  let warned = false;
  // B141.1: ids of background subagents running now; a ⏳ counts only while this set is not empty.
  const running = new Set<unknown>();
  pi.events?.on("subagent:async-started", (data: { id?: unknown; runId?: unknown } | undefined) => {
    const id = data?.id ?? data?.runId;
    if (id !== undefined) running.add(id);
  });
  pi.events?.on("subagent:async-complete", (data: { id?: unknown; runId?: unknown } | undefined) => {
    running.delete(data?.id);
    running.delete(data?.runId);
  });
  pi.on("before_agent_start", async () => {
    insisted = false;
    warned = false;
  });
  pi.on("agent_before_settle", async (event, ctx) => {
    if (!ctx.hasUI || event.outcome !== "completed") return undefined;
    if (!warned) {
      const tokens = (ctx as { getContextUsage?: () => { tokens?: unknown } | undefined }).getContextUsage?.()?.tokens;
      const notice = contextNotice(typeof tokens === "number" ? tokens : undefined);
      if (notice !== undefined) {
        warned = true;
        ctx.ui.notify(notice, "warning");
      }
    }
    if (insisted) return undefined;
    const text = lastAssistantText((event as { context?: { contextMessages?: unknown } }).context?.contextMessages);
    if (text === undefined) return undefined;
    const content = handoverReply(text, [...running], ctx.cwd);
    if (content === undefined) return undefined;
    insisted = true;
    return {
      entries: [
        ...(event.entries ?? []),
        { type: "custom_message", customType: "flucastr-turn-handover", content, display: false },
      ],
      continue: true,
    };
  });
}
