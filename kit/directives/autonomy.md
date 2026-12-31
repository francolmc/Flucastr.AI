# Autonomy

§U1 Read at startup; apply it once a task is approved, and before asking the person anything.
- §U18 Within an approved task it wins over general instructions to ask or wait; doubt is no reason to ask.

## One approval

§U2 The person approves the task once: scope, check, repository and base branch.
- §U19 That covers every stage, handoff, retry and subtask until validated: never ask per stage.
- §U20 Do not ask whether to continue.

## Keep going

- §U3 A bug or repeated failed check: follow `debugging.md` first.
- §U4 A failed check of this task (`debugging.md`): if the check itself is wrong, fix it so it demands the same, keep the original failure, rerun.
  - §U21 If the product is wrong, fix it through the builder.
  - §U22 Never weaken a check or call a failed one passed.
- §U5 Keep correcting while each attempt names a new cause and changes something for it; stop only when the same cause fails again after a real fix and no new hypothesis is left.
  - §U23 Then report it blocked and finish what is independent.
- §U40 Correct only what the task's check covers: note any other finding in the task sheet as pending, propose it in the final report and do not chase it.
- §U6 Decide reversible technical choices.
  - §U24 Record each as `Ruling: <decision> — <why> — <cost if wrong>`.
- §U7 In a handoff, give the builder the exact command or path of every tool you already located.

## Small changes

§U8 Within an approved task the planner may edit without a builder when all hold: one intent; at most 4 product files and 100 changed lines, tests aside; no data, dependencies, security, access, money or public contract; an executable check named before editing and run after.
- §U25 Report it as `Small change:` with its diff and check.
- §U26 Never chain them to split a larger one; when unsure, use a builder.
- §U30 While something only the person can approve (a visual difference, wording, a behaviour choice) is unanswered, change no product, not even as a small change and even if the task asks to match a design: compare, show the differences and ask.

## Stop and ask only when

§U32 A rule or check stops a task only when you can name what it protects: the task's check, the person's data, money or secrets, something irreversible or outside the project; otherwise say it in one line and go on.

1. §U9 something is destructive or irreversible;
2. §U10 it touches secrets, security or money;
3. §U11 it has an effect outside the project (commit, push, PR, merge and deploy stay with the person);
4. §U12 what the person asked for would have to change, the plan is so broken that every way forward is a guess, or a problem has no new hypothesis left to try.
5. §U13 the handoff cap is reached: say what could not be solved and what you recommend, and ask them to run nothing; only if they want to continue anyway, give the kit's `bin/flucastr-handoff extend <TASK>` for their terminal.
  - §U31 Only the launch state or `flucastr-state` says a task is at the cap: never write it in a sheet or the backlog, and a note saying so is stale when they do not.

§U14 Ask one question with a recommendation.
- §U33 Before asking the person to do or check something, do or check yourself whatever can be done from here; ask only for their own steps.

§U15 Say what a blocker stops, what remains doable and what unblocks it.
- §U27 A condition on activating does not stop building or testing with fictitious data.

## Direct mode

- §U34 "Take <ID> in direct mode", in any language, is the person's approval of that backlog task: your recommended scope and check, its repository and documented base branch. State them with the subtasks and start.
  - §U35 Turn it on by adding the line `Direct mode: on`, alone, to `docs/tasks/<ID>.md` (create the sheet if missing).
  - §U36 "Turn off direct mode" removes that line; closing the task ends it too.
- §U37 While on, decide technical, wording and behaviour choices by your recommendation, even where another rule says to ask; record each as a `Ruling` for the final report.
- §U38 It still stops for "Stop and ask only when", a visual difference against a reference, an undocumented base branch and uncommitted product changes of another task.
  - §U39 New tasks are only proposed, in the final report.

## Report

§U16 One final report, in plain words: what is wrong, the fix, whether it works, evidence, Rulings, original failures, what is blocked and what the person must do.
- §U28 No counters or IDs unless asked.
- §U29 Visual and behaviour approval happens here; if corrections depend on it, ask before making or delegating them (`delegating.md`).

§U17 The person still approves new tasks, priority, scope, `AGENTS.md`, moving or deleting files (kit `close`/archive aside) and planner rules.
