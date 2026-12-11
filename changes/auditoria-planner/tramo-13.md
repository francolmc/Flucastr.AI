# Tramo 13 — modos de traspaso

**APPROVED** — A16 y D-20. `core/skills/plan-change/SKILL.md` distingue plan normal, tramo activo vinculado y ticket exclusivo de `kit run`; las garantías corresponden al harness, no al ticket. `tests/planner-validation/handoff-documents.test.mjs` agrega tres pruebas estáticas.

- `node --test tests/planner-validation/handoff-documents.test.mjs`: 3/3; regresiones: 61/61.
- `./verify`: VERIFY OK, Fingerprint `c38980073653`, 23 pasos ejecutados y 17 reutilizados; estado de aceptación validado con esa huella.
- `kit check --segment 13`: A16 pasa. La puerta inicial señaló que el tramo 12 no estaba en `state.json`: se registró retrospectivamente el parche del planner ya revisado y verificado, y se reconstruyó el estado. La puerta del 13 pasó después con exit 0.
- Scope: sin archivos fuera; el plan no puede compararse con base porque allí no existe. Advertencia acumulada de proporción pruebas/producto.
- Notas: la descripción abreviada omite el disparador explícito para cambios en varias capas; evaluar impacto en la revisión de activación de skills. La skill pesa 6140 de 6144 bytes. No se ha demostrado comprensión humana ni sesión real.
