---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 13
type: code
memoria: 1
approved_hash: 7d2d7d743a8823f8
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara los documentos de traspaso al builder.

## Request
1. Detectar proyecto vacío e inicializar kit.
2. Definir proyecto de uno o varios repos.
3. Mantener AGENTS y proyecto con el espíritu del producto.
4. Backlog y priorización de requisitos.
5. Comprobar estado de proyecto existente antes de trabajar.
6. Explorar, entender solicitud y alcance.
7. Usar memoria, proyecto, AGENTS y backlog para descubrir antecedentes.
8. Ejecutar directamente cambios pequeños.
9. Preparar documentos y lanzar builder para cambios complejos.
10. Resolver entre planner y builder hasta terminar.
11. Verificar módulo o aplicación según complejidad.
12. Validar lint, unit tests y otras comprobaciones.
13. Actualizar proyecto, AGENTS, memoria y changes.
14. Mantener backlog ligero con lo implementado en proyecto.
15. Revisar, mejorar y optimizar skills actuales.
16. Evaluar y optimizar tools y permisos efectivos.
17. Visualizar todo y avance.
18. Mejorar legibilidad de documentos del builder.
19. Revisar contratos de traspaso.
20. Mostrar estadísticas y consumo de sesión.
21. Investigar y comparar con otros.
22. Evaluar evidencias y mejoras.
23. Gestionar cambios de alcance durante el desarrollo sin perder solicitud ni evidencia.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A3, A4 definición e inicialización | done | tramo-2.md |
| 2 | A3, A4 selección y reentrada | done | tramo-2.md |
| 2 | A6 Workspace declarado y raíz Git | done | tramo-4.md |
| 2 | A11 Coordinación de trabajo multirrepo | done | tramo-8.md |
| 3 | A8 Propósito y fuente existente | done | tramo-5.md |
| 4 | A9 Backlog opcional y priorización existente | done | tramo-6.md |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes | done | tramo-1.md |
| 6 | A10 Cambio de alcance durante ejecución | done | tramo-7.md |
| 6 | A11 Exploración de dependencias entre repos | done | tramo-8.md |
| 6 | — Resto de exploración y alcance | pending | segment 14 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 14 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | A14 Recuperación ante evidencia fallida | done | tramo-11.md |
| 10 | A15 Tratamiento consistente de fallo | done | segment 12 |
| 10 | — Resto de recuperación | pending | segment 14 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | A13 Niveles y reutilización declarada | done | tramo-10.md |
| 11 | — Selector automático y cobertura de globs | pending | segment 14 |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 14 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | A16 Modos de traspaso en plan-change | done | tramo-13.md |
| 15 | — Resto de skills | pending | segment 14 |
| 16 | — Tools | pending | segment 14 |
| 17 | — Progreso | pending | segment 14 |
| 18 | A16 Documentos según modo de traspaso | done | tramo-13.md |
| 18 | — Resto de documentos builder | pending | segment 14 |
| 19 | A14 Retorno declarado y verificación independiente | done | tramo-11.md |
| 19 | A15 Coherencia de revisión DONE | done | segment 12 |
| 19 | A16 Descripción del contrato de traspaso | done | tramo-13.md |
| 19 | — Resto de contratos | pending | segment 14 |
| 20 | — Consumo | pending | segment 14 |
| 21 | — Comparación | pending | segment 14 |
| 22 | — Evaluación real | pending | segment 14 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-19; propuesta aceptada para planificación en `documentos-builder.md`. `core/skills/plan-change/SKILL.md` afirma que el plan es el único documento entregado, pero `references/segments.md` y `core/skills/execute-plan/references/detalle.md` describen plan con tramo activo; `runtime/kit-run.mjs:243`, `tools/run/prompts.mjs:38` y `docs/kit-run.md:231` confirman modo ticket bajo kit run. Línea base `node --test tests/context-size/*.test.mjs`: 14/14. Skill mide 6000 bytes, límite 6144.

Superficie: cambia `core/skills/plan-change/SKILL.md` y test nuevo `tests/planner-validation/handoff-documents.test.mjs`. Otros en Scope son acumulados. No tocar runtime, pruebas existentes, contratos, plantillas, Git ni datos.

## Decisions already taken
- D-01 a D-20; D-20 confirma la propuesta de `documentos-builder.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/skills/plan-change/SKILL.md`, `tests/planner-validation/handoff-documents.test.mjs`, `core/references/planner/workflow-detail.md`, `core/references/planner/review-extras.md`, `tests/planner-validation/review-coherence.test.mjs`, `tests/planner-validation/builder-evidence.test.mjs`, `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los dos primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `09b033576b4f`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 13 — Story: documentos de traspaso comprensibles
Context: `core/skills/plan-change/SKILL.md:3` contradice modos ya definidos en `core/skills/plan-change/references/segments.md`, `core/skills/execute-plan/references/detalle.md` y `docs/kit-run.md`; ver `documentos-builder.md`.
Edge cases: plan normal sin tramos externos; plan con tramo activo externo; ticket con kit run; lanzador sin garantías; límite de 6144 bytes.
Contracts to keep: ticket sustituye instrucciones y Scope del plan solo en kit run; harness garantiza aprobación, verification y estado, no el ticket; no prometer ejecución mediante subagentes ni modificar selección de archivos o formatos.
Concrete example of the expected result: el lector distingue plan normal, plan más tramo activo y ticket exclusivo con kit run; sabe dónde buscar las reglas de cada modalidad.
Do not touch: runtime, tests existentes, contratos, plantillas, Git y datos reales.
Files: `core/skills/plan-change/SKILL.md`, `tests/planner-validation/handoff-documents.test.mjs`.
WHEN el planner prepara el traspaso THEN la descripción identifica los documentos y garantías según el modo.
Acceptance:
- A16: la descripción y la introducción de la skill eliminan la afirmación absoluta de que el plan es el único documento; describen plan normal, tramo vinculado activo y ticket solo mediante kit run, sin inferir aprobación o verificación del ticket; refieren a las reglas existentes, preservan el resto y el límite de 6144 bytes; check with `node --test tests/planner-validation/handoff-documents.test.mjs`; expect exit 0.
TODO:
- [x] 13.1 Crear `tests/planner-validation/handoff-documents.test.mjs` con casos A16; registrar fallo por aserción previo. Check: `node --test tests/planner-validation/handoff-documents.test.mjs`; expect exit distinto de 0.
- [x] 13.2 Alinear descripción e introducción de `core/skills/plan-change/SKILL.md`. Check: `node --test tests/planner-validation/handoff-documents.test.mjs`; expect exit 0.
- [x] 13.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y correr regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A16.

## Evidence
Tramos revisados: `tramo-1.md` a `tramo-12.md`.
13.1: `node --test tests/planner-validation/handoff-documents.test.mjs` — salida distinta de 0 antes del ajuste, como se esperaba para la línea base.
13.2: `node --test tests/planner-validation/handoff-documents.test.mjs` — exit 0 (3/3); SKILL.md mide 6140 bytes (límite 6144).
13.3 y Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0 (61/61).
Verification completa: `./verify` — VERIFY OK; Fingerprint: c38980073653 (40 pasos; 23 ejecutados, 17 reutilizados, 0 no afectados).

13.1, 13.2 y A16:
$ node --test tests/planner-validation/handoff-documents.test.mjs
exit 0

13.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0

## Notes
APPROVED tramo 13; puerta exit 0. Se reconstruyó state.json y registró retrospectivamente el cierre del tramo 12 (parche del planner revisado), necesario para la puerta del 13. Evidencia en `tramo-13.md`.
Nota menor: la descripción abreviada de la skill ya no menciona expresamente su activación para cambios de varios pasos o capas; evaluar impacto al revisar activación de skills, sin afirmar fallo real. La skill queda a 4 bytes del límite.
Tramo 13: aclarados plan normal, tramo activo enlazado y ticket exclusivo de `kit run`; harness mantiene garantías de aprobación, Verification y estado. Riesgo residual: pruebas estáticas no prueban comprensión humana ni sesiones reales del planner; ítem 22 sigue pendiente.
