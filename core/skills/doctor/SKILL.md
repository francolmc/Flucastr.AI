---
name: doctor
description: "Check whether the kit installation in a project is healthy (read-only by default; --fix reinstalls what the kit owns and never overwrites edited values). Use when starting work in a project, after updating the kit, on unexpected permission prompts, or on odd failures."
---

# Doctor

When: when starting in a project, after updating the kit, when permission prompts appear that the rules should prevent, or on odd failures. Do not run it while building a plan; the builder does not use it.

## How

1. From the kit root, run `scripts/kit doctor <project>`. Each repo declared in the project's `AGENTS.md` (`repos: [...]`) gets its own section.
2. The doctor covers Claude Code, Codex and Pi. A tool whose config folder is missing is reported as `<tool>: no instalada` and is not a finding. A tool whose folder exists but the kit's manifest does not register is reported as `<tool>: presente sin el kit (instalar: bash install.sh)`; it is also not a finding, and `--fix` does not install it. Each present tool gets a line `OK  <tool>: instalación sana (N entradas)` when clean, or its own findings, each naming the tool (for example `FALTANTE     Codex: falta archivo en ~/.codex/agents/planner.toml`).
3. Read the findings in this order: ROTO (broken), EDITADO (edited by a person), SIN VERSIÓN (no version marker), FALTANTE (missing), ACTUALIZABLE (kit changed). Read the `Siguiente paso:` line last.
4. Exit codes: 0 healthy; 1 correctable findings; 2 usage or environment (no git and no `AGENTS.md`, or the reference install failed); 3 at least one EDITADO.
5. To repair, run `scripts/kit doctor <project> --fix`. It prints the plan, removes broken symlinks, reinstalls with `install.sh --project` (adding `--only claude` only when the manifest registers no Codex or Pi), renews outdated kit files (ACTUALIZABLE, judged by the global marker `~/.flucastr-ai/marca.json`), and keeps every EDITADO value. An install made before the marker existed shows its changed files as EDITADO with a hint to run `bash install.sh`; the doctor does not overwrite them. Then run the diagnosis again: it must exit 0, or 3 if EDITADO remains.
6. Never overwrite EDITADO by hand. Report it with its expected and real values and let the person decide.
7. When the doctor runs inside Codex, Codex may ask permission to write outside the project (the Codex folder in HOME). Only approve that write for a `--fix` the person asked for; otherwise report it.

## Limits

- Reads the Claude Code, Codex and Pi installations; each tool's folder is its own (`CODEX_HOME`, `PI_CODING_AGENT_DIR`, or the defaults in HOME).
- Does not run hooks, `verify`, or the project's dependencies; it only reports them.
- Do not read or print `.env` files, keys, or credentials while doing this.
