# Paused and interrupted builder

When the builder does not finish (`PAUSED`, a crash, or an interruption), follow this ladder. Take the first step that applies. `kit run` runs it by itself. In the subagent flow, the planner runs `node "<kit-root>/scripts/kit-escalera.mjs" <plan> --salida <file> --herramienta <claude|pi|codex> --raiz <project>` with the builder's return or error; the command prints class, action and step, and records the attempt in `changes/<name>/runs.jsonl`. Pass a reviewer's return as `PAUSED: …; motivo=verify; <defecto>`. After review, close the segment with `--resuelto --revision-aprobada`, plus `--paso 3` when the DONE comes from step 3c. The flag is an explicit declaration by the person running the command; it does not prove that a review happened. `kit run` writes `resuelto_por` on its DONE line; in the subagent flow, `--resuelto` writes it. To correct a premature latest DONE close, use `--rectificar <fecha-ISO-UTC-completa>` with the exact close timestamp (for example, `--rectificar 2026-11-30T01:11:21.981Z`). It refuses absent, ambiguous, already rectified, or non-latest closes; the timestamp is a selector, not authorization.

## Classes

Classify before acting. Class names are the ones `kit run` writes to `runs.jsonl`:

- `infra`: the process died (thrashing, `invalid_request`, or a cut by the builder's or reviewer's limit).
- `entorno`: space, Docker, permissions, browser, usage limit, network, or a timeout cut in the check.
- `plan`: the builder reports scope, or a result that does not match the plan (`motivo=scope`, or an unknown reason).
- `decision`: the builder asks for a decision (`motivo=ambiguous` or `design`).
- `tarea`: a verification, gate, or reviewer failure (`motivo=verify`, `RETURNED`), or an invalid return (`retorno_invalido`).

## Budget

Automatic runs: at most 2 builder runs per ticket. Every failure counts: infra cuts, invalid returns, verify, gate and reviewer failures. The plan's `tope_min` (default 25 minutes) is the total builder time per ticket, summed since the last DONE; when it is spent, there is no other run.

## Step 0: infra, entorno, plan, decision

- `infra` relaunches with the same model while a run is left. It counts against the budget and does not advance the step.
- `entorno`, `plan` and `decision` never relaunch from the ladder. For `entorno`, diagnose the issue, fix what is possible locally, and record a one-line diagnosis in *Notes*. If the sandbox denies a command, use the `fuera_sandbox` handoff below; do not ask the person to fix local setup or retry the command inside the sandbox. `decision` (`AMBIGUOUS` or `DESIGN`) goes straight to the planner, with no retry.
- `plan`: under `auto`, correct the exact *Scope* or segment in `changes/` by `atascos.md` rule 4 and record a `D-NN`; a change to an `A#` is asked, as rule 4 (c) says. With `escalada: pedir`, show the change in at most five lines and ask for an explicit yes first. Then set `status: approved` and relaunch.
- `entorno`: do not relaunch from the ladder. After a local fix (under `auto`, by `atascos.md` rule 4), resume only through the normal approved flow; never raise the level. If blocked specifically by sandbox policy, use the single `fuera_sandbox` handoff below.
- `decision`: under `auto`, resolve it by `atascos.md` rule 4 and record a `D-NN` row (without `decisions.md`, `Resuelto:` in the plan). With `escalada: pedir`, present the unresolved choices and ask which one to record in `changes/<name>/decisions.md` (without that file, `Resuelto:` in the plan). Relaunch only after that is recorded or confirmed and the plan is approved.

## Step 1: first task failure

Relaunch with a clean context and a handoff: the last error (up to 40 lines), the `git diff` of the failed attempt (cut at 300 lines with a notice), the files changed, and the check states. This is the second and last automatic run.

## Step 2: second task failure

The run stops as `PAUSED` and the plan becomes `partial`. There is no third automatic run. The output lists the step 3 options; do not relaunch from here. Under `auto`, the planner picks the step 3 option by `atascos.md` rule 4 instead of asking.

## Step 3: one fix (needs a choice)

- **3a, planner fix**: the planner corrects the defect itself when it is at most 20 lines in at most 2 files, inside *Scope*. For authorization after two consecutive rejections, follow rule 1 in `atascos.md`; this does not change step 3a's limits. Its DONE closes with `--resuelto --revision-aprobada`.
- **3b, rewrite or split**: rewrite or split the ticket, then approve the plan again.
- **3c, higher model**: one launch with a higher model (Claude Code and Codex only). Codex uses `kit run --paso 3`; Claude Code uses the subagent's `model` for that launch only. Its DONE closes with `--resuelto --revision-aprobada --paso 3`.

Step 3 needs a task failure before it and budget left. The plan field `escalada` decides who picks: `auto` (default) applies one option without asking, including 3c once; `pedir` asks the person to approve one option and require the person's explicit yes every time for 3c.

Pi never gets 3c: there is no single-launch mechanism for a higher level, because `kit run` maps only Codex. Pi offers 3a and 3b, or `partial`. Pi subagent runs are not verified; a real run needs model calls and network access. Record that limit in *Notes*; do not assume a higher level ran.

## Step 4: partial

A task failure after step 3 closes the ladder. Set the plan to `partial` and write a message of at most 8 lines with 2–3 closed options, one recommended: rewrite or split the ticket; correct the plan and relaunch; close as partial. Under `auto`, the rescue ends here by `atascos.md` rule 4: `partial` with one recommendation. No relief: the planner does not take over the builder's work.

## Always

- Before any relaunch, choose one step 3 option or fix the named cause, and set `status: approved`. A vague `PAUSED` is not a reason to relaunch: name the cause first.
- After a deadline interruption, clean up only Docker resources belonging to this project's `verify`; never run `docker system prune`, which would remove resources from other projects.
- After `PAUSED` or interruption, do not trust checkboxes: reconstruct state with `git status` and `git diff --stat` in each `repos:` folder and record it in *Notes* before relaunching.
- Do not edit `models.json` to change the level.
- Before relaunching or asking about an `ambiguous` or `access` pause, search `changes/<name>/decisions.md`: if an `active` row answers it, relaunch citing its ID and do not ask again.
- A pause with `causa: fuera_sandbox`: `state.json` holds one `pendiente_persona` with the exact denied command. Ask the person once to run that command outside the sandbox, then read the result in `state.json` before proceeding. Never retry the denied command inside the sandbox or relaunch it from the ladder.
