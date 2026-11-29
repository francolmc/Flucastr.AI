import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AgentMessage } from "@earendil-works/pi-agent-core";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

/**
 * Passive, self-contained probe loaded directly by the temporary builder agent
 * profile. It recognizes the P08C-A3-... token in the final answer and logs
 * event summaries beside this file. Never logs transcript contents.
 */
export default function (pi: ExtensionAPI) {
  const logPath = process.env.FLUCASTR_PI_PROBE_LOG || join(dirname(fileURLToPath(import.meta.url)), "sonda-events.jsonl");
  const probeTokenPattern = /P08C-A3-[A-Z0-9-]{8,}/;

  const record = (value: Record<string, unknown>) => {
    if (!logPath) return;
    appendFileSync(logPath, `${JSON.stringify({ at: new Date().toISOString(), ...value })}\n`, {
      encoding: "utf8",
      mode: 0o600,
    });
  };

  const textOf = (message: AgentMessage): string =>
    "content" in message
      ? message.content
          .filter((part): part is Extract<(typeof message.content)[number], { type: "text" }> => part.type === "text")
          .map((part) => part.text)
          .join("\n")
      : "";

  const summarizeAssistantMessages = (messages: AgentMessage[]) => {
    const assistant = messages.filter((message) => message.role === "assistant");
    const final = assistant.at(-1);
    const finalText = final ? textOf(final) : "";
    return {
      assistantMessageCount: assistant.length,
      finalAssistantRole: final?.role ?? null,
      finalAssistantTextLength: finalText.length,
      matchingProbeToken: finalText.match(probeTokenPattern)?.[0] ?? null,
    };
  };

  pi.on("session_start", (_event, ctx) => {
    record({ kind: "extension-loaded", sessionId: ctx.sessionManager.getSessionId() });
  });

  pi.on("agent_end", (event, ctx) => {
    record({ kind: "agent_end", sessionId: ctx.sessionManager.getSessionId(), ...summarizeAssistantMessages(event.messages) });
  });

  pi.on("agent_before_settle", (event, ctx) => {
    // entries are boundary proposals, not the agent's response. The projected session
    // context is the message-bearing field; agent_end.messages is also captured above.
    record({
      kind: "agent_before_settle",
      sessionId: ctx.sessionManager.getSessionId(),
      outcome: event.outcome,
      ...summarizeAssistantMessages(event.context.contextMessages),
    });
  });

  pi.on("agent_settled", (event, ctx) => {
    record({ kind: "agent_settled", sessionId: ctx.sessionManager.getSessionId(), aborted: Boolean(event.aborted) });
  });
}
