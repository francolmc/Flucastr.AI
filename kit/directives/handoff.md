# Handoff directive

How work passes between the planner and the builder. Both directions are files, never conversation, so the planner's context stays clean. The builder reads only its handoff and the files the handoff names.

## Location and lifecycle

- Handoff: `docs/handoffs/<ID>.md`. Report: `docs/handoffs/<ID>.report.md`. `<ID>` is the backlog task or subtask ID (e.g. `B12.1`).
- The planner writes the handoff. The builder writes the report.
- When the task is validated and moved to `Done`, both files are deleted. Anything durable goes to the backlog or the project memory first.

## Handoff (planner → builder)

Sections, in this order. Keep it under 3 KB.

- `# <ID> <title>`
- **Goal:** what to build, in one or two lines.
- **Areas:** the files or folders the builder may touch. Anything else is out of bounds.
- **Scenarios:** one or more, each in this form:
  - **Given** the starting state, **When** the action, **Then** the observable result.
  - Each scenario must be checkable by running something or reading a file; a scenario that cannot be checked is rewritten.
- **Notes:** constraints, risks and anything the builder must not decide alone.

For a single-repository project, keep Areas paths relative to the main project root; this is the repository root and the existing layout needs no repository labels. For a confirmed multi-repository workspace, keep the handoff and report in the main root's `docs/handoffs/`. In Areas, label every authorized path with its repository name and repository root relative to the main root (`.` for the root repository); write every path relative to the main root and exclude all unauthorized paths. In scenarios, write repository-specific commands with an explicit working directory (for example, `cd child-repo && npm test`), never as if the main root were that repository. The builder stays launched from the main root and targets repositories only as specified by the handoff.

The handoff exists only after the person confirmed the planner's understanding of the problem (see `planner.md`).

## Report (builder → planner)

Under 2 KB. State **Status:** completed, blocked or interrupted; never call pending validation passed.

- **Done:** work or blocker. **Files:** every change, or none.
- **Attempts:** blocked step, count, exact commands/observations and results; stop after two same-step failures absent new information. No automatic retries.
- **Evidence:** each scenario's command/observation and **pass**, **fail** or **not run** with reason. Never reword failures.
- **Deviations:** differences and why, or "none".

Security, scope or authorization doubt: stop immediately; do not guess or widen permissions. If interrupted and able, distinguish completed/pending work and why. No report required if unable to write one.

## Rules

- The builder does what the handoff says and nothing more. If the handoff is unclear or wrong, the builder stops and says so in the report instead of guessing.
- A scenario that fails is reported as failed, never reworded.
- The planner validates one task at a time: it reads the report, checks the evidence against the scenarios, and only then moves the task to `Done`.
