# Decisions — R09-memoria

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | `templates/AGENTS.project.md` is hand-written, at most 60 lines: exact commands (quick check, tests per area, verify) and 3 to 5 non-obvious constraints; no architecture summary. | User brief; evidence says a summary does not help and costs about 20 % more. | 2026-12-02 | active |
| D-02 | `memory/lessons.md` holds at most 30 lessons; each carries a run id `corrida: <cambio>/<tramo>@<fecha ISO>` (the `plan`, `tramo` and `fecha` of a `runs.jsonl` row) and `repetida en: <cambio>, <cambio>` (2 or more changes). | User brief: promote only on a failure repeated in 2+ changes, with the origin run id. | 2026-12-02 | active |
| D-03 | A checker `tools/check/lecciones.mjs` plus a test reject a lesson without run id, with fewer than 2 changes, or beyond 30; `./verify` runs it as step 29. `review-plan` stays unchanged. | A1 allows review-plan or a test; the test is the smaller change. | 2026-12-02 | active |
| D-04 | The rules (promote, hook-over-rule, prune on close) live in the header of `memory/lessons.md`; `planner.md` only gets two short pointers (read when exploring, prune on closure) and must stay ≤ 8192 bytes. | `planner.md` has 53 bytes free. | 2026-12-02 | active |
| D-05 | The builder never reads `lessons.md`: no mention in `builder.md` or `execute-plan`. | User brief. | 2026-12-02 | active |
