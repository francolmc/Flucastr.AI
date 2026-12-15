# Coverage of a plan, planner rules

Format and statuses: `core/skills/plan-change/references/cobertura.md`. Read this when a plan has `cobertura: 1` and `## Coverage`, or when it is asked for a report.

- **Keep Coverage current.** Only the planner edits it, at its review after each segment: rows `done` name their `tramo-N.md`, and the next segment's rows become `in segment`. The builder never edits Coverage.
- **Dropping is the person's call.** Set `dropped` only when the person asks for it, with the reason in `where`. Never drop an item on your own.
- **Pending keeps the plan alive.** A plan with `pending` rows stays in its folder, is not moved to `changes/done/`, and continues with its next `segment:`. For an explicitly deferred item that has no assigned segment yet, use the exact `where` marker `future-unassigned`; only the intermediate segment gate may provisionally set it aside, and only when its rows do not reference active criteria. Final closure and ticket validation still require resolving every pending item. Any extra text in `where` is ambiguous and keeps the blocker.
- **Report the totals.** When asking for approval (Gate 1), repeat the `nota: cobertura` line that `review-plan` prints on stderr. When closing, write one line: totals by status and the pending items by number, for example `Coverage: 5 done, 1 in segment, 2 pending (items 7, 8).` Add `dropped` only when there are some.
- **Close only when clean.** Closing moves the plan to `changes/done/` only when no row is `pending` or `in segment`.
