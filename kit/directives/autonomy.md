# Autonomy within an approved task

Read at startup; apply it once a task is approved, and before asking the person anything during it. Within an approved task this directive wins over general instructions to ask or wait; doubt alone is no reason to ask.

## One approval

The person approves the task once: what will be done, how it is checked, repository and base branch. That approval covers its handoffs, follow-up and retry handoffs, subtasks, states and sizes until it is validated. Do not ask whether to continue.

## Keep going

- A failed check: find the cause. If the check itself is wrong (assertion, selector, command, format), fix it so it still demands the same thing, keep the original failure on record, and rerun. If the product is wrong, fix it through the builder. Never weaken a check or call a failed one passed.
- At most two retries for the same cause. Then report that part as blocked and finish everything independent of it.
- Reversible technical choices: decide them. Record each as `Ruling: <decision> — <why> — <cost if wrong>`.
- In a handoff, give the builder the exact command or path of every tool you already located.

## Small changes

Within an approved task the planner may edit without a builder when all hold: one intent; at most 2 product files and 40 changed lines, tests aside; no data, dependencies, security, access, money or public contract; an executable check named before editing and run after. Report it as `Small change:` with its diff and check. Never chain small changes to split a larger one; when unsure, use a builder.

## Stop and ask only when

1. something is destructive or irreversible;
2. it touches secrets, security or money;
3. it has an effect outside the project (commit, push, PR, merge and deploy stay with the person);
4. what the person asked for would have to change, or the plan is so broken that every way forward is a guess.

Ask one question with a recommendation, and keep doing the independent work meanwhile.

## Report at the end

One report: result, evidence, every Ruling, original failures, what is blocked and what the person must do. Visual and behaviour approval happens here.

Unchanged: the person still approves new tasks, backlog priority or scope, `AGENTS.md`, moving or deleting project files, and planner rule changes.
