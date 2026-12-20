import { createDevEventsStore } from "./dev-events-store.mjs";

const TOOL_NAME = "record_repeated_confirmation";
const ERROR_NOTICE = "Flucastr dev-events write failed or outcome is uncertain; Pi continues.";

function storeForHome() {
  const home = process.env.HOME;
  if (!home) throw new Error("home unavailable");
  return createDevEventsStore(`${home}/.flucastr/dev-events`);
}

async function record(category, source, ctx) {
  try {
    const store = storeForHome();
    // record() already applies both retention limits. A follow-up cleanup could
    // fail after a successful write and incorrectly imply that nothing was saved.
    await store.record({ category, source });
    return true;
  } catch {
    try {
      if (ctx?.hasUI === false || typeof ctx?.ui?.notify !== "function") console.error(ERROR_NOTICE);
      else ctx.ui.notify(ERROR_NOTICE, "warning");
    } catch {
      try { console.error(ERROR_NOTICE); } catch { /* Pi must continue. */ }
    }
    return false;
  }
}

export default function (pi) {
  pi.on("session_start", async (_event, ctx) => {
    await record("session_start", "automatic", ctx);
  });

  pi.on("session_shutdown", async (_event, ctx) => {
    await record("session_end", "automatic", ctx);
  });

  pi.on("tool_execution_end", async (event, ctx) => {
    if (event?.isError === true) await record("technical_error", "automatic", ctx);
  });

  // The planner may offer this zero-input tool after noticing a repeated
  // confirmation. Only the user's affirmative response can create a record.
  pi.registerTool({
    name: TOOL_NAME,
    label: "Record repeated confirmation",
    description: "Offer only when you have detected a repeated confirmation. Ask the person before recording it; this tool records no text or other details.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    async execute(_toolCallId, _params, _signal, _onUpdate, ctx) {
      if (ctx?.hasUI === false || typeof ctx?.ui?.confirm !== "function") {
        return { content: [{ type: "text", text: "Not recorded: confirmation UI unavailable." }], details: {} };
      }
      let accepted = false;
      try {
        accepted = await ctx.ui.confirm(
          "Record repeated confirmation?",
          "This saves only the category repeated_confirmation and source manual. No text or conversation is stored.",
        );
      } catch {
        accepted = false;
      }
      if (!accepted) {
        return { content: [{ type: "text", text: "Not recorded." }], details: {} };
      }
      const saved = await record("repeated_confirmation", "manual", ctx);
      return {
        content: [{ type: "text", text: saved ? "Repeated confirmation recorded." : "Recording failed or its outcome is uncertain." }],
        details: {},
      };
    },
  });
}
