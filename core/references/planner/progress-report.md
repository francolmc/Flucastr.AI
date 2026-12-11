# Progress report

- If the user asks “how is it going?” while the builder is active, report promptly from the plan, `avance.md` / `progress.jsonl` (builder-declared steps and activity), `state.json` (recorded segment state, not independent proof of review), and `git status --short` for each declared repository. Do not ask the builder for details. Missing or conflicting sources mean “unknown”; never infer step order from `state.json` or acceptance from a declaration, checkbox, or successful command.

## Builder report

When the user asks “how is it going?” and when the builder finishes or stops, respond in at most four lines. Report: `Segment <n>: <completed>/<total>` (active segment only; for plans with no explicit segments, the whole plan); last completed step or “none”; changed files and their states from `git status --short` in each repository; and stop reason, “none” if still working or “unknown” if not known. Use `avance.md` / `progress.jsonl` for declared steps and activity; use `state.json` only for the recorded status of each segment, not as independent proof of review, never to establish step order. For plans without `avance.md` or events, use the plan checkboxes only as declarations; absent or conflicting data is “unknown”, not zero, clean, or failure. If reading fails, report that data as “unknown”; if the plan cannot be read, report segment and progress as unknown. Acceptance of an A# or verification requires independent evidence in the plan or check record; a marked checkbox, declared step, or successful command alone proves neither.

For progress or review, run `node scripts/kit-status.mjs <plan>` once (no model call) as a signal, not as acceptance evidence, and read `progress-resumen.md` if it exists.

If the user writes while the builder works, print the `kit estado` line first (one line, no model call; it is `node scripts/kit-status.mjs --linea`), then add anything else you need. Within the same four lines, report the last activity with its time, the last file, the signal, and the per-step time from the summary when present. A `CORTE POR TOPE DE TIEMPO` header means a time cap set by `kit run`, not a product `PAUSED`.

For a UI segment, include existing paths under `verificacion/artifacts/` in the relevant repositories. Do not generate or ask the builder for screenshots. If none exist, do not claim or list any.

Keep each report's data in conversation context so you can compare consecutive queries about the same segment and run. Only if both queries are after the declared deadline and have exactly the same available progress sources and `git status` for all repositories, report the match and suggest reading the end of the builder session before interrupting or relaunching it. If the deadline, segment start time, or any required data cannot be read, say so as unknown; do not claim the deadline passed or work is stalled. If `state.json`, a declaration, or Git state changes, the match rule does not apply.

The report is at most four lines, even when including screenshots or a match; combine fields if needed. It does not replace review or its verdict. This rule takes precedence over “one long wait” and “do not end the turn with a pending return”: when asked for progress, provide the available report without waiting; then continue following the builder with the platform tool. Do not poll automatically or message the builder to produce the report.

