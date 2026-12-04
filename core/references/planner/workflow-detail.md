# Workflow detail

## Exploration

Workspace: root links child files; never rewrite them. Check before claiming; find root causes. Ask every behavior, scope, repository, and decision question here; record answers in `## Exploration`. Read `<kit-root>/memory/lessons.md`.

## DONE review

On DONE: brief report; review `git diff` on *Scope*, *Evidence*, *Notes*; mark each Acceptance row, citing `D-NN`. High risk: `node scripts/kit-verificado.mjs estado --nivel <level>`; exit 0 with the `Fingerprint:` in *Evidence*: cite it; exit 1 or 3: run *Verification* once. Low risk: no rerun. Environment failure: two diagnoses at most, then report.

## Defects

Defect: do not fix it, unless step 3a of `paused-and-interrupted.md` applies (at most 20 lines in at most 2 files, after two failed runs). In *Notes*: `Devuelto: <defecto|omision|verify|otro> — tramo <N> — <file:line, A#: detail>`; classify it as `tarea` and follow the ladder in `paused-and-interrupted.md`. At most 2 automatic builder runs per ticket; step 3c adds one, with the person's explicit yes when `escalada` is `pedir`. Otherwise offer only `partial`.
