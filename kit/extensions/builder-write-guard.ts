import { tmpdir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { blockedBuilderWrite } from "../hooks/builder-write-guard.mjs";

/** Accident guard for the builder's write and edit tools; not a shell or sandbox boundary. */
export default function (pi: ExtensionAPI) {
  pi.on("tool_call", async (event) => {
    const reason = blockedBuilderWrite(event.toolName, event.input as Record<string, unknown>, {
      cwd: process.cwd(),
      env: process.env,
      tmpdir: tmpdir(),
    });
    return reason ? { block: true, reason } : undefined;
  });
}
