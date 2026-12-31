# Delegating

§D1 Read before writing a handoff.
- §D22 The planner thinks; the builder applies.

- §D2 If the change fits "Small changes" (`autonomy.md`), make it yourself and run its check: no handoff.
- §D3 A handoff's ID is an open task or subtask line of `BACKLOG.md`, plus a letter on a retry; a task with subtasks takes theirs.
  - §D23 `prepare` refuses any other.
- §D4 One handoff per deliverable that one check verifies; do not cut it into smaller runs.
  - §D24 Settle design and diagnosis before it.
- §D20 Areas holds no unauthorized path.
- §D21 E2E handoffs specify components, mocks, fictitious data, an isolated DB if needed, and preparation, execution and cleanup.
- §D5 Find the solution before delegating: the handoff says what to change, where, and the exact command that checks it.
- §D32 When a result needs something only the person can approve (a visual difference, wording, a behaviour choice), compare once, changing no product; show the differences and ask what to fix or accept.
  - §D33 Correct, yourself or through a builder, only after that answer; delegate concrete changes, with no scenario depending on an approval still pending.
- §D6 Make sure that command can run here.
  - §D25 If dependencies, services, ports or configuration are missing, solve that first or say so in the handoff; do not spend a builder run finding out.
- §D7 Before a task's first handoff, run its check and note in the sheet what already fails (`debugging.md`).
- §D8 After a blocked report, find the cause yourself before the next handoff.
- §D9 A subtask takes at most 3 handoffs, retries included; prepare refuses the next.
  - §D26 Then split what is missing into new subtasks, each with its check, note why in the task sheet and report it; within the approved scope do not ask.
- §D10 A task takes at most 16 handoffs not accepted (accepted ones do not count), subtasks and retries included; prepare refuses the next.
  - §D27 From 8, without asking: find why they failed and change approach before the next builder (split, more context, another design, or a small change of your own).
  - §D28 At the cap, stop as `autonomy.md` says; no handoff or small change for that task meanwhile.
- §D36 After 3 handoffs of a task with no accepted product change, prepare refuses the next: re-cut the delivery as its message says, not into more subtasks.
- §D11 prepare refuses another task while product changes are uncommitted: name the files, ask the person to commit; no handoff or small change for it meanwhile.
- §D12 A handoff changes at most 8 product files and 300 added+deleted product lines (tests, `*.md`, `docs/` and lock files do not count); `accept` refuses more.
  - §D29 Split the work before delegating; only the person allows more, in a terminal, with the kit's `bin/flucastr-handoff allow <ID>`.
- §D13 `prepare` and `accept` run the project's tests: give their tool call a long timeout.
  - §D30 A wrong check is fixed in the handoff and retaken with the kit's `bin/flucastr-handoff recheck <ID>`, by the planner only; `accept` lists every check it replaced.

## Running one

§D14 `flucastr-handoff` belongs to the kit, not to the project: run it by the kit's `bin/` path, from the project folder.

1. §D15 Run the kit's `bin/flucastr-handoff prepare <ID>`.
2. §D16 Launch the builder in the foreground and wait in that same call; never poll it.
3. §D17 Run the kit's `bin/flucastr-handoff collect <ID>`: review report, scope and diff there, without reading them again.
4. §D34 With a 0 scope result, run the kit's `bin/flucastr-quality mutate <ID>` (`handoff.md`); `accept` refuses without it, or if non-`*.md`, non-`docs/` files changed since.
   - §D35 The mutation review only informs: `not run` or a survivor is not a failed or omitted check, never stops the task and never needs the person; say it in one line of the report and accept.
5. §D18 Once checks pass, and before editing backlog or sheets: the kit's `bin/flucastr-handoff accept <ID>`.

§D19 A change outside Areas that you made yourself (a note, tool settings): undo it and run `collect` again; do not ask for an exception.
- §D31 Never undo the builder's. The only exception: when `after` lists changes outside Areas that a command regenerates, run `flucastr-handoff restore <ID> '<command>'` without asking and say it in the report.
