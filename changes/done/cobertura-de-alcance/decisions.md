# Decisions — cobertura-de-alcance

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Reglas completas en `references/cobertura.md` (skill) y `core/references/planner/cobertura.md`; SKILL.md y planner.md solo las nombran. | SKILL.md (6127/6144) y planner.md (8176/8192) casi no tienen margen. | 2026-12-03 | active |
| D-02 | Encabezados `## Request` y `## Coverage` en inglés; tabla `item \| scope \| status \| where`; estados `in segment`, `done`, `pending`, `dropped`. | Coherencia con la plantilla; evitar `## Alcance`, que lee `tools/check/alcance.mjs`. | 2026-12-03 | active |
| D-03 | Solo la persona aprueba `dropped`, con motivo en la fila; solo el planner edita Coverage, nunca el builder. | Evita pérdida silenciosa de alcance. | 2026-12-03 | active |
| D-04 | Fuera de alcance: `scripts/review-plan.mjs`, `tools/check/cierre.mjs`, `runtime/kit-doctor.mjs`, `AGENTS.md` (cambio 2/2). | Pedido de la persona. | 2026-12-03 | active |
