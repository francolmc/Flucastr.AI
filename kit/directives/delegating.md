# Delegating

Read before writing a handoff. The planner thinks; the builder applies.

- If the change fits "Small changes" (`autonomy.md`), make it yourself and run its check: no handoff.
- A handoff's ID is an open task or subtask line of `BACKLOG.md`, plus a letter on a retry; a task with subtasks takes theirs. `prepare` refuses any other.
- One handoff per deliverable that one check verifies; do not cut it into smaller runs. Settle design and diagnosis before it.
- Find the solution before delegating: the handoff says what to change, where, and the exact command that checks it.
- Make sure that command can run here. If dependencies, services, ports or configuration are missing, solve that first or say so in the handoff; do not spend a builder run finding out.
- Before a task's first handoff, run its check and note in the sheet what already fails (`debugging.md`).
- After a blocked report, find the cause yourself before the next handoff.
- A subtask takes at most 3 handoffs, retries included; prepare refuses the next. Then split what is missing into new subtasks, each with its check, note why in the task sheet and report it; within the approved scope do not ask.
- A task takes at most 8 handoffs, subtasks and retries included; prepare refuses the next. Then say what works and what is missing, and let the person close with what works, cut scope or continue; only they extend it. The task may stay open; no handoff or small change for it meanwhile.
- prepare refuses another task while product changes are uncommitted: name the files, ask the person to commit; no handoff or small change for it meanwhile.
- A handoff changes at most 8 product files and 300 added+deleted product lines (tests, `*.md`, `docs/` and lock files do not count); `accept` refuses more. Split the work before delegating; only the person allows more, in a terminal, with the kit's `bin/flucastr-handoff allow <ID>`.
- `prepare` and `accept` run the project's tests: give their tool call a long timeout. A wrong check is fixed in the handoff and retaken with the kit's `bin/flucastr-handoff recheck <ID>`, by the planner only; `accept` lists every check it replaced.

## Running one

`flucastr-handoff` belongs to the kit, not to the project: run it by the kit's `bin/` path, from the project folder.

1. Run the kit's `bin/flucastr-handoff prepare <ID>`.
2. Launch the builder in the foreground and wait in that same call; never poll it.
3. Run the kit's `bin/flucastr-handoff collect <ID>`: review report, scope and diff there, without reading them again.
4. Once checks pass, and before editing backlog or sheets: the kit's `bin/flucastr-handoff accept <ID>`.

A change outside Areas that you made yourself (a note, tool settings): undo it and run `collect` again; do not ask for an exception. Never undo the builder's.
