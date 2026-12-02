---
name: doctor
description: "Check whether the kit installation in a project is healthy (read-only by default; --fix reinstalls what the kit owns and never overwrites edited values). Use when starting work in a project, after updating the kit, on unexpected permission prompts, or on odd failures."
---

# Doctor

When: when starting in a project, after updating the kit, when permission prompts appear that the rules should prevent, or on odd failures. Do not run it while building a plan; the builder does not use it.

## How

1. From the kit root, run `scripts/kit doctor <project>`. Each repo declared in the project's `AGENTS.md` (`repos: [...]`) gets its own section.
2. Read the findings in this order: ROTO (broken), EDITADO (edited by a person), SIN VERSIÓN (no version marker), FALTANTE (missing), ACTUALIZABLE (kit changed). Read the `Siguiente paso:` line last.
3. Exit codes: 0 healthy; 1 correctable findings; 2 usage or environment (no git and no `AGENTS.md`, or the reference install failed); 3 at least one EDITADO.
4. To repair, run `scripts/kit doctor <project> --fix`. It prints the plan, reinstalls with `install.sh --only claude --project`, and keeps every EDITADO value. Then run the diagnosis again: it must exit 0, or 3 if EDITADO remains.
5. Never overwrite EDITADO by hand. Report it with its expected and real values and let the person decide.

## Limits

- Covers the Claude Code installation only. Pi and Codex are reported as out of scope.
- Does not run hooks, `verify`, or the project's dependencies; it only reports them.
- Do not read or print `.env` files, keys, or credentials while doing this.
