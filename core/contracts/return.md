# Builder return contract

## Canonical literal rules and correspondence

- `core/agents/builder.md`, “Return”: “The first line of your final response is one of these. Omit `segment=<n>` when the plan has no `segment:`.”
- `core/agents/builder.md`, “Return”: “`DONE: plan=<path>; segment=<n>; verify=pasa`, then `cambios:`, `evidencia:` (command, `exit N`, `Fingerprint`), `decisiones:`, and `revisar:`; at most five lines in total.”
- `core/agents/builder.md`, “Return”: “`PAUSED: plan=<path>; segment=<n>; motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<exact step>; no_intentado=<reason>`, then `problema:`, `opciones:` (2 or 3 fixed options, one marked “(recommended)”), `cambios:`, and `retomar:`.”
- `core/agents/builder.md`, “Return”: “End your turn only with `DONE` or `PAUSED`; never end with a progress report, except on a cut-off warning, when the state stays `in progress` (see the skill).”
- `core/skills/execute-plan/SKILL.md`, “Counting, context, and pausing”: “If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not report `DONE`. The state stays `in progress` (it is not a product `PAUSED`); the planner reconstructs it and reapproves before resuming.”
- `core/contracts/termination.md`, “Builder termination contract”: “`DONE: plan=<path>; [segment=<n>; ]verify=pasa` means success.”
- `core/contracts/termination.md`, “Builder termination contract”: “`PAUSED: plan=<path>; [segment=<n>; ]motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>` requests a pause.”
- `core/agents/planner.md`, “Builder interface”: “Returns: `DONE: plan=<path>; segment=<n>; verify=pasa` and 5 lines at most, or `PAUSED: …; motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>` and problem with options (plan `partial`). Interrupted: stays `in progress`.”

## Before DONE (A4)

Before returning `DONE`, with the plan's status already `done` (set only after its verification passed), run these three commands from the project root; `<kit-root>` is in `~/.flucastr-ai/raiz`, so outside the project use `node "<kit-root>/scripts/kit.mjs" …`. Record each in *Evidence* with a header line `A4 — <what it checks>` directly before its `$ <command>` line, the real output tail, and `exit N`. `check` takes `--segment <n>` when the plan declares `segment:` (the active segment). Only `scope` and `close` are read-only; `check` runs the plan's commands and may have effects.

1. `node scripts/kit.mjs check <plan>` (with `--segment <n>` when the plan declares `segment:`)
2. `node scripts/kit.mjs scope <plan>`
3. `node scripts/kit.mjs close <plan> --resultado DONE` (it reads the plan and Git; it does not close the plan)

Failure: exit 1 or 2, or any row `error` or `falla`. Exit 3 without such rows is not a failure: record the non-verifiable item in *Notes* with its manual check per A#. If a command fails, fix all failing items together in one pass, then rerun the three. The same correction applied twice is a second failure: return `PAUSED` with `motivo=verify`.

Self-review: for each `A#` of the segment's *Acceptance*, write one line `A#: <archivo>:<línea>` in *Notes* that points to the code or text that meets it. An `A#` without a location is unmet: do not return `DONE`.

Four frequent defects to check before `DONE`:

1. An `A#` without a header and `$` command with `exit N` in *Evidence*.
2. `status` other than `done` while returning `DONE`.
3. Changes outside *Scope* in `git status` (the `scope` command reports them).
4. A check or *Verification* run before the last edit, so its `Fingerprint` is stale.
