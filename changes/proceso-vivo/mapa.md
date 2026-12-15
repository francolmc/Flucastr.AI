# Mapa de información para explorar y ejecutar

Inventario de esta exploración, no fuente universal para todos los proyectos. Confirmado por lectura de los archivos; no demuestra uso correcto en sesión real.

| Información | Fuente y mantenimiento | Consumidor y momento | Límite |
|---|---|---|---|
| Necesidad y prioridad | `TODO.md`, persona/planner con autorización | Planner al elegir; plan cita códigos | No acredita ejecución ni aceptación. |
| Comportamiento vigente | Código, pruebas y documentación pertinente, contrastados | Planner en exploración; builder mediante referencias del plan | La documentación puede estar desactualizada; registrar dudas. |
| Cambio propuesto y aceptación | `changes/<cambio>/plan.md`, planner y aprobación humana | Builder, tramo activo | Sello protege secciones acordadas; propuesta no equivale a funcionalidad vigente. |
| Decisiones | Plan (`Resuelto:`) o `decisions.md` con IDs e historial | Planner y builder según el traspaso | Los tickets copian literalmente las decisiones necesarias. |
| Historia activa | Plan más `tramo-N.md`, cuando se use; builder lee el tramo activo | Builder en ejecución | Con tickets solo `kit run` entrega `tickets/ticket-N.md`; no debe depender de leer el plan. |
| Actividad y pasos | `progress.jsonl`; `avance.md` y `estado.txt` son vistas generadas | Persona/planner durante ejecución | Actividad y pasos declarados no demuestran aceptación; archivos de vistas se ignoran en Git. |
| Estado y recuperación | Harness deriva `state.json` de `runs.jsonl`, y `handoff.md` de estado | Planner y harness al reanudar | El estado registrado no es revisión independiente; datos ausentes son desconocidos. |
| Evidencia | *Evidence* del plan y resultado/huella de verificación | Builder registra; planner contrasta al revisar | Se exige nivel y huella aplicables; una prueba estática no valida sesión real. |
| Estado funcional posterior | Fuente pertinente existente, actualizada conforme a evidencia, alcance y permisos | Quien mantenga la funcionalidad y futuros cambios | No crear nueva documentación sin autorización ni publicar una propuesta como vigente. |

Referencias: `core/references/planner/planning.md`, `core/skills/plan-change/references/{rules,records,segments,ticket}.md`, `core/references/planner/progress-report.md`, `docs/como-funciona.md`, `core/contracts/verification.md`.
