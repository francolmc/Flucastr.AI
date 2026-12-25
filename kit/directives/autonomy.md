# Autonomy within an approved task

Read at startup; apply it once a task is approved, and before asking the person anything. Within an approved task it wins over general instructions to ask or wait; doubt alone is no reason to ask.

## One approval

The person approves the task once: scope, check, repository and base branch. That covers every stage, handoff, retry and subtask until validated: never ask per stage. Do not ask whether to continue.

## Keep going

- A bug or repeated failed check: follow `debugging.md` before changing code.
- A failed check: if the check itself is wrong, fix it so it demands the same, keep the original failure, and rerun. If the product is wrong, fix it through the builder. Never weaken a check or call a failed one passed.
- At most two retries for the same cause, and three failed fixes for the same problem, whatever cause each names. Then report it blocked and finish what is independent.
- Decide reversible technical choices. Record each as `Ruling: <decision> — <why> — <cost if wrong>`.
- In a handoff, give the builder the exact command or path of every tool you already located.

## Small changes

Within an approved task the planner may edit without a builder when all hold: one intent; at most 2 product files and 40 changed lines, tests aside; no data, dependencies, security, access, money or public contract; an executable check named before editing and run after. Report it as `Small change:` with its diff and check. Never chain them to split a larger one; when unsure, use a builder.

## Stop and ask only when

1. something is destructive or irreversible;
2. it touches secrets, security or money;
3. it has an effect outside the project (commit, push, PR, merge and deploy stay with the person);
4. what the person asked for would have to change, the plan is so broken that every way forward is a guess, or three fixes of one problem failed.

Ask one question with a recommendation; keep doing independent work.

Say what a blocker stops, what remains doable and what unblocks it. A condition on activating does not stop building or testing with fictitious data.

## Report

One final report, in plain words: what is wrong, the solution, whether it works, evidence, Rulings, original failures, what is blocked and what the person must do. No counters or handoff IDs unless asked. Visual and behaviour approval happens here.

The person still approves new tasks, priority, scope, `AGENTS.md`, moving or deleting files and planner rules.
