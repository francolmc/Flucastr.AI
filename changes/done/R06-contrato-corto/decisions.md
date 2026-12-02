# Decisions — R06-contrato-corto

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Protocol codes are English ASCII (`done\|blocked`, `AMBIGUOUS`, `OUT_OF_SCOPE`, `ENV`, `TEST_FAIL`, `DESIGN`); messages from commands stay Spanish. AGENTS.md invariant changes. | Asked and approved by the user. | 2026-12-02 | active |
| D-02 | The 5 KB cap and 15 rules apply to `builder.md` plus `execute-plan/SKILL.md` (5120 bytes combined). `return.md` is a planner/harness doc outside the cap. | Asked and approved by the user. | 2026-12-02 | superseded by D-07 |
| D-03 | Reason map: `AMBIGUOUS`=ambiguous, `OUT_OF_SCOPE`=scope, `ENV`=access, `TEST_FAIL`=verify, `DESIGN`=design. `hecho`, `siguiente` and `no_intentado` fold into `note`. | Asked and approved by the user. | 2026-12-02 | active |
| D-04 | A removed rule is marked `hook` or `harness` only if enforcement exists today (cite file or test); otherwise `descartada` or pending in `TODO.md`. This change implements no new enforcement. | Asked and approved by the user; keeps scope. | 2026-12-02 | active |
| D-05 | Two segments: 1 = parser accepts the JSON line and DONE/PAUSED; 2 = short contract. Segment 1 ships alone because the old contract keeps working. | Asked and approved by the user; one segment cannot stay within 3 product files. | 2026-12-02 | active |
| D-06 | The JSON carries no plan or segment. `ticket` is the ticket path (`<dir>/tickets/ticket-<n>.md`, plan `<dir>/plan.md`, segment `<n>`) or the plan path (segment null). Pi and the stop hook already compare plan and segment with the launch marker; they keep doing so. | Asked and approved by the user. | 2026-12-02 | active |
| D-07 | The 5120 B cap and 15 rules apply to `builder.md` plus `execute-plan/SKILL.md`. Detail (continuity, time caps, proportional tests, `pendientes-plan`, ticket mode) moves to `core/skills/execute-plan/references/detalle.md`, read on demand and outside the cap. | The always-loaded text cannot hold the literal-tested procedure within 5120 B (7543 B measured); chosen by the user. | 2026-12-02 | active |
