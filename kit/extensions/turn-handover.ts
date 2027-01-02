import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { handoverReply } from "../hooks/turn-handover.mjs";
import {
  COMPACT_INSTRUCTIONS,
  SAVE_MESSAGE,
  beforeSettleAction,
  compactFailedNotice,
  compactingNotice,
  createCompaction,
  noteToolResult,
  settledAction,
} from "../hooks/planner-context.mjs";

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

/** Tokens and context window of the session, undefined when Pi does not report them (null tokens count as unknown). */
function contextUsage(ctx: unknown): { tokens?: number; contextWindow?: number } {
  const usage = (ctx as { getContextUsage?: () => { tokens?: unknown; contextWindow?: unknown } | undefined }).getContextUsage?.();
  return {
    tokens: typeof usage?.tokens === "number" ? usage.tokens : undefined,
    contextWindow: typeof usage?.contextWindow === "number" ? usage.contextWindow : undefined,
  };
}

function continueWith(event: { entries?: unknown[] }, content: string) {
  return {
    entries: [
      ...(event.entries ?? []),
      { type: "custom_message", customType: "flucastr-turn-handover", content, display: false },
    ],
    continue: true,
  };
}

/**
 * Planner only. Asks once per agent start for a handover line when a completed reply lacks one (B113: the long-context
 * notice is gone in Pi). B173.4: over the context limit it asks once for the state to be saved, then compacts at the settle.
 */
export default function (pi: ExtensionAPI) {
  let insisted = false;
  // B141.1: ids of background subagents running now; a ⏳ counts only while this set is not empty.
  const running = new Set<unknown>();
  const compaction = createCompaction();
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
  });
  pi.on("tool_result", async (event) => {
    noteToolResult(compaction, event as { toolName?: unknown; input?: unknown; isError?: unknown });
  });
  pi.on("agent_before_settle", async (event, ctx) => {
    if (!ctx.hasUI || event.outcome !== "completed") return undefined;
    if (!insisted) {
      const text = lastAssistantText((event as { context?: { contextMessages?: unknown } }).context?.contextMessages);
      const content = text === undefined ? undefined : handoverReply(text, [...running], ctx.cwd);
      if (content !== undefined) {
        insisted = true;
        return continueWith(event, content);
      }
    }
    const action = beforeSettleAction(compaction, {
      ...contextUsage(ctx),
      outcome: event.outcome,
      hasUI: ctx.hasUI,
      running: running.size > 0,
    });
    if (action !== "save") return undefined;
    // The reply to the save request gets its handover line checked again.
    insisted = false;
    return continueWith(event, SAVE_MESSAGE);
  });
  pi.on("agent_settled", async (event, ctx) => {
    const action = settledAction(compaction, {
      ...contextUsage(ctx),
      // Pi's agent_settled carries `aborted`, not the `outcome` of the boundary events.
      outcome: (event as { aborted?: unknown }).aborted === true ? "aborted" : "completed",
      hasUI: ctx.hasUI,
      running: running.size > 0,
    });
    if (action !== "compact") return;
    const fail = (error: unknown) => ctx.ui.notify(compactFailedNotice(error instanceof Error ? error.message : String(error)), "warning");
    ctx.ui.notify(compactingNotice(), "info");
    try {
      ctx.compact({
        customInstructions: COMPACT_INSTRUCTIONS,
        onComplete: () => undefined,
        onError: fail,
      });
    } catch (error) {
      fail(error);
    }
  });
}
