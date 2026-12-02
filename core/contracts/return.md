# Builder return contract

## Canonical literal rules and correspondence

- `core/agents/builder.md`, “Return”: “The first line of your final response is one of these. Omit `segment=<n>` when the plan has no `segment:`.”
- `core/agents/builder.md`, “Return”: “`DONE: plan=<path>; segment=<n>; verify=pasa`, then `cambios:`, `decisiones:`, and `revisar:`; at most four lines in total.”
- `core/agents/builder.md`, “Return”: “`PAUSED: plan=<path>; segment=<n>; motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<exact step>; no_intentado=<reason>`, then `problema:`, `opciones:` (2 or 3 fixed options, one marked “(recommended)”), `cambios:`, and `retomar:`.”
- `core/agents/builder.md`, “Return”: “End your turn only with `DONE` or `PAUSED`; never end with a progress report, except on a cut-off warning, when the state stays `in progress` (see the skill).”
- `core/skills/execute-plan/SKILL.md`, “Counting, context, and pausing”: “If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not report `DONE`. The state stays `in progress` (it is not a product `PAUSED`); the planner reconstructs it and reapproves before resuming.”
- `core/contracts/termination.md`, “Builder termination contract”: “`DONE: plan=<path>; [segment=<n>; ]verify=pasa` means success.”
- `core/contracts/termination.md`, “Builder termination contract”: “`PAUSED: plan=<path>; [segment=<n>; ]motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>` requests a pause.”
- `core/agents/planner.md`, “Builder interface”: “Returns: `DONE: plan=<path>; segment=<n>; verify=pasa` and 5 lines at most, or `PAUSED: …; motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>` and problem with options (plan `partial`). Interrupted: stays `in progress`.”

## After DONE (harness, A4)

After `DONE`, the harness (`kit run` or `kit-escalera`) runs these commands from the project root, in order, and does not close the plan. The builder does not run them and writes no self-review lines.

1. `node scripts/kit.mjs check <plan>` (with `--segment <n>` when the plan declares `segment:`)
2. `node scripts/kit.mjs scope <plan>`
3. `node scripts/kit.mjs close <plan> --resultado DONE` (it reads the plan and Git; it does not close the plan)

The harness records in `runs.jsonl`, per A#, its `id`, `command`, `tail` (at most 40 lines), `exit` and `fingerprint`. Failure: exit 1 or 2, or any row `error` or `falla`. The harness then returns the item to the builder as `devuelto` with the failing A#, its command and its exit. Exit 3 without such rows is not a failure: the non-verifiable item is recorded in *Notes* with its manual check per A#.
