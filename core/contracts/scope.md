# Scope contract

## Canonical literal rules and correspondence

- `core/agents/builder.md`, “Rules”: “Work only when `status: approved`; otherwise change nothing and return `blocked`, `ENV`.”
- `core/agents/builder.md`, “Rules”: “Work only in `repos:` folders; never use `git -C` or `git -c`, which are blocked.”
- `core/agents/builder.md`, “Rules”: “Git reads: `status`, `diff`, `log`, `show`, `branch --show-current`, `rev-parse --verify --quiet`, `symbolic-ref`; one `switch -c` for the branch.”
- `core/agents/builder.md`, “Rules”: “Change code only in *Scope*; other work returns `blocked`, `OUT_OF_SCOPE`.”
- `core/agents/builder.md`, “Rules”: “In the plan, edit only `status`, *Evidence*, and *Notes*; never tick steps off or edit *Scope* or *Acceptance*.”
- `core/agents/builder.md`, “Rules”: “With `continuity: continuous` only, update `segment:` and add minor decisions to *Decisions*.”
- `core/agents/builder.md`, “Rules”: “Add decisions as rows in `decisions.md`; cite `D-NN` in your return.”
- `core/skills/execute-plan/references/detalle.md`, “Segment”: “Scope ampliable: edit only the paths the plan lists under its ampliable scopes, noting each in *Notes*; other paths return `blocked`, `OUT_OF_SCOPE`.”
- `core/agents/builder.md`, “Rules”: “Append to `progress.jsonl` only through `kit-nota`; never edit it or touch `progress-resumen.md`.”
- `core/agents/builder.md`, “Rules”: “Close nothing; never move a plan to `done/`.”
- `core/agents/builder.md`, “Rules”: “Never commit, push, open a PR, merge, or deploy. Do not commit between segments.”
- `core/agents/builder.md`, “Rules”: “Never read or print `.env`, keys, or credentials; `.env.example` is allowed.”
- `core/agents/builder.md`, “Rules”: “Ask no questions and call no other agents; if a choice changes the result, return `blocked`, never guess.”
- `core/skills/execute-plan/SKILL.md`, “Before starting”: “Set `status: in progress`. `done` only after active work, evidence, and check pass; not from harness checkboxes. `partial` only with `blocked`. Closing belongs to the planner.”
