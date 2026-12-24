# Handoff directive

How work passes between the planner and the builder. Both directions are files, never conversation, so the planner's context stays clean. The builder reads the repository, never the planner's conversation, and writes only in Areas.

## Location and lifecycle

- Handoff: `docs/handoffs/<ID>.md`. Report: `docs/handoffs/<ID>.report.md`. `<ID>` is the backlog task or subtask ID (e.g. `B12.1`).
- The planner writes the handoff. The builder writes the report.
- When the task is validated and moved to `Done`, both files are deleted. Anything durable goes to the backlog or the project memory first.

## Handoff (planner → builder)

Sections, in this order. Keep it under 3 KB.

- `# <ID> <title>`
- **Goal:** what to build, in one or two lines.
- **Areas:** the only files or folders the builder may change, one per line as `` - `path` `` with nothing else on the line. It may read the rest of the repository, never secrets.
- **Scenarios:** one or more, each in this form:
  - **Given** the starting state, **When** the action, **Then** the observable result.
  - Each scenario must be checkable by running something or reading a file; a scenario that cannot be checked is rewritten.
- **Notes:** constraints, risks, existing files to match or preserve, and anything the builder must not decide alone.

For a single-repository project, keep Areas paths relative to the main project root. For a confirmed multi-repository workspace, keep the handoff and report in the main root's `docs/handoffs/`. Areas use the same format: paths relative to the main root, so a child repository's path starts with its folder; no labels. Name repositories and roles in Notes. In scenarios, write repository-specific commands with an explicit working directory (for example, `cd child-repo && npm test`), never as if the main root were that repository. The builder stays launched from the main root and targets repositories only as specified by the handoff.

The handoff exists only within a task the person approved (see `autonomy.md`). Immediately before delegating, measure handoff bytes; after any edit, measure again immediately before delegation. If measurement fails or size is at least 3,000 decimal bytes, do not delegate. Count bytes, not characters. Reduce without losing requirements, approval or scope, or propose a split; never truncate automatically. This is guidance, not an automatic barrier.

## Report (builder → planner)

Fields and order: `templates/report.md`. Under 2,500 decimal bytes. State **Status:** completed, blocked or interrupted; never call pending validation passed. The builder measures its report with `wc -c` before finishing and keeps it under 2,500 bytes. The planner measures the report with `wc -c` before validating it; at 2,500 bytes or more, it records the excess as a deviation without truncating, rewriting or validating silently, and asks the person.

- Fill every field. **Existing** (what was read, reused and preserved, or why nothing applied) is required: the planner does not validate a report without it.
- **Attempts:** blocked step, count, exact commands/observations and results; rerun after fixing the cause, at most twice for the same cause. Never reword failures.

Security, scope or authorization doubt: stop immediately; do not guess or widen permissions. If interrupted and able, distinguish completed/pending work and why. No report required if unable to write one.

## Rules

- Do only what the handoff asks, nothing more. If unclear or wrong, stop and report; do not guess.
- Scope: only the planner runs the kit's `bin/flucastr-scope before <ID>` before delegating and `after <ID>` before validating; `clear <ID>` retakes it. Any result but 0 blocks validation.
- Quality: after a 0 scope result, run `bin/flucastr-quality mutate <ID>`; cover each survivor or record why.
- The planner validates one task at a time: it reads the report, checks the evidence against the scenarios, and only then moves the task to `Done`.
