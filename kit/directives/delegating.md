# Delegating

§D1 Read before writing a handoff.
- §D22 The planner thinks; the builder applies.

- §D2 If the change fits "Small changes" (`autonomy.md`), make it yourself and run its check: no handoff.
- §D3 A handoff's ID is an open task or subtask line of `BACKLOG.md`, plus a letter on a retry; a task with subtasks takes theirs.
  - §D23 `prepare` refuses any other.
- §D4 One handoff asks for one result: code with its tests. A browser check or other behaviour is another subtask; `prepare` warns over 3 scenarios, and the planner splits without asking.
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
- §D9 A subtask takes three tries: the builder, the retry builder, then you; with two handoffs not accepted, prepare refuses a third.
  - §D26 On yours, finish what is missing if it fits "Small changes", or split it once into smaller subtasks (no approval needed inside the task); if that fails, stop as `autonomy.md` rule U13 says.
- §D11 prepare refuses another task while product changes are uncommitted: name the files, ask the person to commit; no handoff or small change for it meanwhile.
- §D12 A handoff should change at most 8 product files and 300 added+deleted product lines (tests, `*.md`, `docs/` and lock files do not count); `accept` reports a larger change as a large delivery.
  - §D29 Split large work into handoffs of that size before delegating; a large delivery already made is accepted, and the planner splits the next work.
- §D13 `prepare` and `accept` run the project's tests: give their tool call a long timeout.
  - §D30 A wrong check is fixed in the handoff and retaken with the kit's `bin/flucastr-handoff recheck <ID>`, by the planner only; `accept` lists every check it replaced.

## Running one

§D14 `flucastr-handoff` belongs to the kit, not to the project: run it by the kit's `bin/` path, from the project folder.

1. §D15 Run the kit's `bin/flucastr-handoff prepare <ID>`.
2. §D16 Launch the builder in the foreground and wait in that same call; never poll it.
3. §D17 Run the kit's `bin/flucastr-handoff collect <ID>`: review report, scope and diff there, without reading them again.
4. §D18 Once checks pass: the kit's `bin/flucastr-handoff accept <ID>`. Editing `BACKLOG.md`, `AGENTS.md` or `docs/` needs no accept first: `after` lists them as `record changed, not refused`.

§D19 Project records (`BACKLOG.md`, `AGENTS.md`, `docs/` of the root) never block. Any other change outside Areas that you made yourself (a note, tool settings): undo it and run `collect` again; do not ask for an exception.
- §D31 Never undo the builder's by hand. For changes outside Areas that the builder made, keep them with `flucastr-handoff accept <ID> '<why>'` and say it in the report, or have the builder undo them. `flucastr-handoff restore <ID> '<command>'` stays for files a command regenerates: run it without asking and say it in the report.
