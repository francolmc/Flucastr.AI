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
- §U5 At most two retries for the same cause, and three failed fixes for the same problem, whatever cause each names.
  - §U23 Then report it blocked and finish what is independent.
- §U6 Decide reversible technical choices.
  - §U24 Record each as `Ruling: <decision> — <why> — <cost if wrong>`.
- §U7 In a handoff, give the builder the exact command or path of every tool you already located.

## Small changes

§U8 Within an approved task the planner may edit without a builder when all hold: one intent; at most 2 product files and 40 changed lines, tests aside; no data, dependencies, security, access, money or public contract; an executable check named before editing and run after.
- §U25 Report it as `Small change:` with its diff and check.
- §U26 Never chain them to split a larger one; when unsure, use a builder.
- §U30 While something only the person can approve (a visual difference, wording, a behaviour choice) is unanswered, change no product, not even as a small change and even if the task asks to match a design: compare, show the differences and ask.

## Stop and ask only when

1. §U9 something is destructive or irreversible;
2. §U10 it touches secrets, security or money;
3. §U11 it has an effect outside the project (commit, push, PR, merge and deploy stay with the person);
4. §U12 what the person asked for would have to change, the plan is so broken that every way forward is a guess, or three fixes of one problem failed.
5. §U13 the handoff cap is reached: offer close with what works, cut scope or continue; a yes in chat extends nothing, so never ask to extend it there: give the person the kit's `bin/flucastr-handoff extend <TASK>` for their terminal.

§U14 Ask one question with a recommendation.

§U15 Say what a blocker stops, what remains doable and what unblocks it.
- §U27 A condition on activating does not stop building or testing with fictitious data.

## Report

§U16 One final report, in plain words: what is wrong, the fix, whether it works, evidence, Rulings, original failures, what is blocked and what the person must do.
- §U28 No counters or IDs unless asked.
- §U29 Visual and behaviour approval happens here; if corrections depend on it, ask before making or delegating them (`delegating.md`).

§U17 The person still approves new tasks, priority, scope, `AGENTS.md`, moving or deleting files (kit `close`/archive aside) and planner rules.
