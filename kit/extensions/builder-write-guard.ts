import { tmpdir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { blockedBuilderWrite } from "../hooks/builder-write-guard.mjs";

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
}
