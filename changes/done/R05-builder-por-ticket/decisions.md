# Decisions — R05-builder-por-ticket

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | A plan uses tickets when `tickets/` exists beside `plan.md`; `tickets/ticket-<n>.md` is the ticket of `segment: <n>` (`<n>` = 1 without `segment:`). A plan without `tickets/` keeps today's path. | Requested by the user; ticket = tramo keeps `state.json`, `runs.jsonl` and `kit-await` unchanged. | 2026-12-02 | active |
| D-02 | `tickets/` replaces R04's "beside plan.md" (R04 D-02 only fixed the `ticket-*.md` basename, which `review-plan` still matches). `references/ticket.md` is updated. | The user named the folder. | 2026-12-02 | active |
| D-03 | In ticket mode the builder reads the ticket, `AGENTS.md` and the contract; it never reads `plan.md`, `tramo-N.md` or `exploracion.md`, and never writes `plan.md`. Its evidence and notes go to `tickets/evidencia-<n>.md` and `tickets/notes.md`. | Requested by the user (clean context per attempt). | 2026-12-02 | active |
| D-04 | The harness already writes the A# evidence into `plan.md` (R02), so R05 adds no copy of the builder's evidence file; the planner reads it in review. | Avoids a second writer of `plan.md`; confirm with the user. | 2026-12-02 | active |
| D-05 | The ticket's `## Return` carries the literal DONE/PAUSED line with `plan=<path>`, so the builder emits it without opening `plan.md`. | `termination.mjs` validates `plan=` and `segment=`. | 2026-12-02 | active |
| D-06 | The subagent launch line becomes `FLUCASTR-LAUNCH: plan=<p>; segment=<n>; ticket=<t>; desde=<d>`; `ticket=` is optional. `plan=` stays: the termination observer needs it; the task text names only the ticket. | The observer matches the return line by plan and segment. | 2026-12-02 | active |
| D-07 | In ticket mode the planner creates the branch and checks the base before launch; the builder skips the branch steps. | The ticket has no `repos:` or `Branch:`. | 2026-12-02 | active |
| D-08 | The real small-change run and the token/DONE comparison with R00 is a separate change after R05 closes. R00 stored no builder tokens, only first-attempt DONE (P15: 3 of 10). | Decided with the user; needs another approved plan. | 2026-12-02 | active |
| D-09 | In ticket mode `promptBuilder` replaces the plan path with `(plan)` in the relaunch text (previous PAUSED return, git status, progress summary), so the relaunch prompt also omits `changes/<name>/plan.md` (A1). | The return line keeps `plan=` (D-05), and the feedback quotes it; A1 forbids the plan path in the prompt. | 2026-12-02 | active |
