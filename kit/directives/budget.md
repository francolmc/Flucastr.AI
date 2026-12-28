# Budget directive

Cost and context are a design constraint. Every file an agent loads at the start of a session costs tokens in every session, so what is always loaded stays small.

## Always-loaded files and their caps

Measured in bytes (`wc -c`). If a file goes over its cap, shorten it; do not raise the cap without the person's confirmation.

| File | Cap |
| --- | --- |
| Agent file (`kit/agents/<role>.md`) | 6 KB |
| Each directive (`kit/directives/*.md`) | 4 KB |
| Except `kit/directives/planner.md` | 6 KB |
| `BACKLOG.md` | 6 KB |
| `AGENTS.md` | 3 KB |

Everything else (`docs/project.md`, project memory, the backlog archive, handoffs) is read on demand, only when the task needs it.

## Archiving `Done`

When `Done` holds more than 15 tasks, move all but the 5 most recent to `docs/backlog-archive.md`, keeping their IDs and order. The archive is part of the backlog and is never loaded at start.

## The handoff is the boundary

The builder receives its handoff and may read the repository, but never secrets, the backlog, other handoffs or the planner's conversation. It writes only in Areas. A handoff must therefore be small and state intent, decisions, acceptance and what exists to preserve.

## Models

- The planner uses a large model; the builder uses a smaller, cheaper one.
- Models and reasoning effort are declared in one place, `kit/models.conf`, one line per tool and role: `<tool> <role> <model> <effort>`. Launchers read it; agent files and directives never name a model. `-` or a missing line means the tool's own default.
- Changing a model or effort means editing that file only.
- A planner row may add a fifth column, the token limit of the long-session notice (`context_warn`, B124.1). The launcher passes it as `FLUCASTR_CONTEXT_WARN` unless the person already set that variable.
- The launcher tells each agent which model and effort it runs on, and tells the planner which model the builder runs on, so the planner sizes handoffs for it.
- The kit supports Claude Code, Codex and Pi.

## Measure before optimizing

Before adding a file to the always-loaded set, check its size against the table. Do not build usage tracking yet; that is out of the minimum.

When the planner reviews or edits `docs/project.md`, measure its size in bytes (`wc -c`). If it exceeds 12,000 bytes, propose compacting it while preserving current context and decisions. This is a review threshold, not a requirement to delete content. If the value of information is unclear, or current context cannot be reduced without significant loss, ask the person before removing it or deciding how to proceed. Do not read or measure `docs/project.md` automatically at session start; it remains on-demand and should only be consulted when the task needs it.
