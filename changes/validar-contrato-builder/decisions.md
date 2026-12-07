# Decisions — validar contrato builder

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Revisar y mejorar el builder únicamente en el repositorio Flucastr.AI. | Alcance recomendado confirmado por la persona. | 2026-12-06 | active |
| D-02 | Priorizar coherencia de tickets y cierre, evidencia y edición portable, con pruebas y propuesta de medición. | Enfoque de mejora confirmado por la persona tras la revisión. | 2026-12-06 | active |
| D-03 | No cambiar modelos, niveles, esfuerzo ni tarifas y no ejecutar inferencia de evaluación sin autorización posterior de presupuesto. | La evidencia existente no permite decidir un A/B válido. | 2026-12-06 | active |
| D-04 | Ampliar el alcance a tools/run/prompts.mjs y una prueba del flujo de ticket sin lectura del plan. | La persona autorizó resolver la garantía que falta en el lanzamiento. | 2026-12-06 | active |
| D-05 | Ampliar el alcance a runtime/kit-run.mjs para coordinar el cierre del modo ticket sin que el builder toque el plan. | La persona autorizó corregir la incompatibilidad de la puerta. | 2026-12-07 | active |
| D-06 | Ampliar el alcance a runtime/kit-close.mjs, tools/check/cierre.mjs, tools/run/puerta.mjs y pruebas relacionadas para evitar persistir done provisional. | La persona autorizó rediseñar la coordinación sin debilitar el cierre existente. | 2026-12-07 | active |
| D-07 | El planner corrige el tramo 1: Coverage pending falla cerrado salvo lista de tramos solo futuros sin A# activo; sin A# propios se exigen los globales; prueba del flujo real. | Pedido explícito de la persona tras la devolución del tramo. | 2026-12-07 | active |
