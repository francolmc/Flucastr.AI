/** Adds a small footer status without replacing Pi's configured footer. */
export default function (pi) {
  pi.on("session_start", async (_event, ctx) => {
    ctx.ui.setStatus("flucastr-planner", "Flucastr · Planner");
  });
}
