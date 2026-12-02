# Decisions — R04-plan-y-tickets

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | The ticket layout of plan.md is opt-in with `format: 3`; `format: 2` stays the default. | The builder still reads `## Steps`; replacing the default would leave new plans unexecutable. | 2026-12-02 | active |
| D-02 | review-plan treats a file named `ticket-*.md` as a ticket. | Simple, no new directory convention; tickets sit next to plan.md. | 2026-12-02 | active |
| D-03 | The size cap stays 8192 bytes, and a non-empty `Excepción de tamaño:` raises it to 12288 instead of removing it. | P15 (42 KB) and P16 (32 KB) pass or warn only because the exception was unlimited. | 2026-12-02 | active |
| D-04 | Ticket limits: 2048 bytes, at most 3 files in `Files you may edit`, at most 3 checks in `Acceptance`. | Requested by the user. | 2026-12-02 | active |
| D-05 | The builder and execute-plan do not change: they do not use tickets yet. | Requested by the user (one segment, tooling and templates only). | 2026-12-02 | active |
