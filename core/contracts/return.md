# Builder return contract

## Canonical literal rules and correspondence

- `core/agents/builder.md`, “Return”: “Your final response starts with one JSON line, with exactly these keys:”
- `core/agents/builder.md`, “Return”: “`{"ticket":"<ticket or plan path>","status":"done|blocked","reason":null|"AMBIGUOUS"|"OUT_OF_SCOPE"|"ENV"|"TEST_FAIL"|"DESIGN","note":"<one line, 300 characters>"}`”
- `core/agents/builder.md`, “Return”: “`reason` is `null` only with `done`. `AMBIGUOUS`: a step has readings that change the result. `ENV`: missing access, tool or credential. `TEST_FAIL`: a check failed twice. `DESIGN`: the plan's solution does not work. `note` carries progress, the next step and what was not tried; for `done`, the changed paths and `D-NN` rows. No line breaks.”
- `core/agents/builder.md`, “Rules”: “Your first line is the JSON return; end your turn with it unless the harness warns of a cut-off.”
- `core/skills/execute-plan/SKILL.md`, “Pausing”: “If the harness warns that execution may be cut off, persist progress and the next action in *Notes*; do not return `done`. The state stays `in progress`.”
- `core/contracts/termination.md`, “Builder termination contract”: “A JSON line with `"status":"done"` means success; `DONE: plan=<path>; [segment=<n>; ]verify=pasa` is the same success in the older format.”
- `core/contracts/termination.md`, “Builder termination contract”: “A JSON line with `"status":"blocked"` requests a pause, and `reason` maps to `motivo` (`AMBIGUOUS` ambiguous, `OUT_OF_SCOPE` scope, `ENV` access, `TEST_FAIL` verify, `DESIGN` design). The older `PAUSED: plan=<path>; [segment=<n>; ]motivo=<ambiguous|design|scope|access|verify>; hecho=<n>/<total>; siguiente=<step>; no_intentado=<reason>` line also requests a pause.”
- `core/agents/planner.md`, “Builder interface”: “Returns: the builder's JSON line (`status` `done` or `blocked`, `reason` as in `builder.md`), read as in `contracts/return.md`; a `blocked` return leaves the plan `partial` with options. Interrupted: stays `in progress`.”

## After DONE (harness, A4)

After `DONE`, the harness (`kit run` or `kit-escalera`) runs these commands from the project root, in order, and does not close the plan. The builder does not run them and writes no self-review lines.

1. `node scripts/kit.mjs check <plan>` (with `--segment <n>` when the plan declares `segment:`)
2. `node scripts/kit.mjs scope <plan>`
3. `node scripts/kit.mjs close <plan> --resultado DONE` (it reads the plan and Git; it does not close the plan)

The harness records in `runs.jsonl`, per A#, its `id`, `command`, `tail` (at most 40 lines), `exit` and `fingerprint`. Failure: exit 1 or 2, or any row `error` or `falla`. The harness then returns the item to the builder as `devuelto` with the failing A#, its command and its exit. Exit 3 without such rows is not a failure: the non-verifiable item is recorded in *Notes* with its manual check per A#.
