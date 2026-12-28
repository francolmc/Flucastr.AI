# Budget directive

§M1 Cost and context are a design constraint.
- §M14 Every file an agent loads at the start of a session costs tokens in every session, so what is always loaded stays small.

## Always-loaded files and their caps

§M2 Measured in bytes (`wc -c`).
- §M15 If a file goes over its cap, shorten it; do not raise the cap without the person's confirmation.

| File | Cap |
| --- | --- |
| Planner startup files together (agent file, `planner`, `autonomy`, `backlog`, `budget`) | 19,700 bytes |
| Other agent files (`kit/agents/*.md`) | 6 KB |
| Each other directive (`kit/directives/*.md`) | 6 KB |
| `BACKLOG.md` | 6 KB |
| `AGENTS.md` | 3 KB |

§M3 Everything else (`docs/project.md`, project memory, the backlog archive, handoffs) is read on demand, only when the task needs it.

## Archiving `Done`

§M4 When `Done` holds more than 15 tasks, move all but the 5 most recent to `docs/backlog-archive.md`, keeping their IDs and order.
- §M16 The archive is part of the backlog and is never loaded at start.

## The handoff is the boundary

§M5 The builder receives its handoff and may read the repository, but never secrets, the backlog, other handoffs or the planner's conversation.
- §M17 It writes only in Areas.
- §M18 A handoff must therefore be small and state intent, decisions, acceptance and what exists to preserve.

## Models

- §M6 The planner uses a large model; the builder uses a smaller, cheaper one.
- §M7 Models and reasoning effort are declared in one place, `kit/models.conf`, one line per tool and role: `<tool> <role> <model> <effort>`.
  - §M19 Launchers read it; agent files and directives never name a model.
  - §M20 `-` or a missing line means the tool's own default.
- §M8 Changing a model or effort means editing that file only.
- §M9 A planner row may add a fifth column, the token limit of the long-session notice (`context_warn`, B124.1).
  - §M21 The launcher passes it as `FLUCASTR_CONTEXT_WARN` unless the person already set that variable.
- §M10 The launcher tells each agent which model and effort it runs on, and tells the planner which model the builder runs on, so the planner sizes handoffs for it.
- §M11 The kit supports Claude Code, Codex and Pi.

## Measure before optimizing

§M12 Before adding a file to the always-loaded set, check its size against the table.
- §M22 Do not build usage tracking yet; that is out of the minimum.

§M13 When the planner reviews or edits `docs/project.md`, measure its size in bytes (`wc -c`).
- §M23 If it exceeds 12,000 bytes, propose compacting it while preserving current context and decisions.
- §M24 This is a review threshold, not a requirement to delete content.
- §M25 If the value of information is unclear, or current context cannot be reduced without significant loss, ask the person before removing it or deciding how to proceed.
- §M26 Do not read or measure `docs/project.md` automatically at session start; it remains on-demand and should only be consulted when the task needs it.
