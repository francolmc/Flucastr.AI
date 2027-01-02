import { tmpdir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { blockedBuilderWrite } from "../hooks/builder-write-guard.mjs";
import { builderContextLimit, builderHandoverDue, handoverRequest } from "../hooks/builder-context.mjs";

/** Accident guard for the builder's write and edit tools; not a shell or sandbox boundary. */
export default function (pi: ExtensionAPI) {
  // B139.2: judged by the session's cwd (ctx.cwd) and the builder record; process.cwd() when no context is given.
  pi.on("tool_call", async (event, ctx) => {
    const reason = blockedBuilderWrite(event.toolName, event.input as Record<string, unknown>, {
      cwd: ctx?.cwd ?? process.cwd(),
      env: process.env,
      tmpdir: tmpdir(),
    });
    return reason ? { block: true, reason } : undefined;
  });
  // B173.2: after a turn that ran tools, asks the builder once per session to write its handover report
  // when its context reaches the limit. A failure here must never break the builder.
  let asked = false;
  pi.on("turn_end", async (event, ctx) => {
    try {
      if (asked) return;
      const toolResults = (event as { toolResults?: unknown }).toolResults;
      if (!Array.isArray(toolResults) || toolResults.length === 0) return;
      const usage = (ctx as { getContextUsage?: () => { tokens?: unknown; contextWindow?: unknown } | undefined }).getContextUsage?.();
      const window = typeof usage?.contextWindow === "number" ? usage.contextWindow : undefined;
      const tokens = typeof usage?.tokens === "number" ? usage.tokens : undefined;
      if (!builderHandoverDue(tokens, builderContextLimit(window))) return;
      asked = true;
      await pi.sendMessage(
        { customType: "flucastr-builder-handover", content: handoverRequest(process.env.FLUCASTR_BUILDER_ID), display: false },
        { deliverAs: "steer" },
      );
    } catch {
      // The handover request is a courtesy; the builder keeps working.
    }
  });
}
