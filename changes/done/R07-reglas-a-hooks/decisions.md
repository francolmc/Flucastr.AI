# Decisions — R07-reglas-a-hooks

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | With `tickets/` beside the plan, `kit-scope` allows only the ticket's `## Files you may edit` plus `changes/<name>/**`; the plan's Scope is ignored in that run. Without `tickets/` nothing changes. | Asked and answered by the user (one source of truth). | 2026-12-02 | active |
| D-02 | With `tickets/`, `kit-check` runs the ticket's `## Acceptance` commands (≤ 3) instead of the plan's A#; a red one blocks through the existing gate and goes back to the builder. | Asked and answered by the user. | 2026-12-02 | active |
| D-03 | An exit-0 builder return that is neither valid JSON nor `DONE`/`PAUSED` is a task failure, signal `retorno_invalido`: relaunch the builder with the exact reason inside the existing 2-relaunch quota; once spent, stay `INVALIDO`/`partial`. Supersedes R06b D-07 only on "no relaunch". Never class `infra`. | Returned with a clear reason; the user asked "devuelto", not paused. | 2026-12-02 | active |
| D-04 | Not duplicated: commit/push/PR/merge, `.env` reads, `git -C/-c` stay in `guardrails/`. | Deny rules already cover them (`reglas.md` rows 2, 6, 7). | 2026-12-02 | active |
