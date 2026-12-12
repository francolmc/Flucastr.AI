---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 15
type: code
memoria: 1
approved_hash: 3b9426f037cf6a75
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo distingue progreso declarado y estado del tramo.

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
| 6 | — Resto de exploración y alcance | dropped | decisión de la persona: continuar desde TODO.md |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | dropped | decisión de la persona: fuera del foco actual |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | A14 Recuperación ante evidencia fallida | done | tramo-11.md |
| 10 | A15 Tratamiento consistente de fallo | done | segment 12 |
| 10 | — Resto de recuperación | dropped | decisión de la persona: fuera del foco actual |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | A13 Niveles y reutilización declarada | done | tramo-10.md |
| 11 | A17 Suite del planner en verify y su mapa de entradas | done | tramo-14.md |
| 11 | — Resto del selector y cobertura de globs | dropped | decisión de la persona: revisar desde TODO.md sin comprometer cambios |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | dropped | decisión de la persona: continuar desde TODO.md |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | A16 Modos de traspaso en plan-change | done | tramo-13.md |
| 15 | — Resto de skills | dropped | decisión de la persona: fuera del foco actual |
| 16 | — Tools | dropped | decisión de la persona: fuera del foco actual |
| 17 | A18 Fuentes de progreso declarado y estado del tramo | done | tramo-15.md |
| 17 | — Resto de progreso | dropped | decisión de la persona: fuera del foco actual |
| 18 | A16 Documentos según modo de traspaso | done | tramo-13.md |
| 18 | — Resto de documentos builder | dropped | decisión de la persona: continuar desde TODO.md, reglas del planner |
| 19 | A14 Retorno declarado y verificación independiente | done | tramo-11.md |
| 19 | A15 Coherencia de revisión DONE | done | segment 12 |
| 19 | A16 Descripción del contrato de traspaso | done | tramo-13.md |
| 19 | — Resto de contratos | dropped | decisión de la persona: fuera del foco actual |
| 20 | — Consumo | dropped | decisión de la persona: objetivo de reducir tokens en TODO.md |
| 21 | — Comparación | dropped | decisión de la persona: fuera del foco actual |
| 22 | — Evaluación real | dropped | decisión de la persona: continuar desde TODO.md |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-21; propuesta aceptada para planificación en `fuentes-progreso.md`. `core/references/planner/progress-report.md:3` atribuye orden de pasos a state.json, pero `tools/run/estado.mjs` deriva estado por tramo y `observability/progress/avance.mjs` deriva pasos declarados de eventos. `observability/progress/linea.mjs` usa comandos exitosos y es otra señal. Línea base: `node --test tests/progress/avance.test.mjs tests/progress/linea.test.mjs`: 23/23.

Superficie: cambia `core/references/planner/progress-report.md` y test nuevo `tests/planner-validation/progress-sources.test.mjs`; consumidores y fuentes anteriores se consultan, no se editan. No tocar runtime, pruebas existentes, contratos ni datos.

## Decisions already taken
- D-01 a D-22; D-22 confirma la propuesta de `fuentes-progreso.md`.
- Executor: builder, porque el trabajo sigue el plan global y requiere verificaciones completas; contexto, A# y comprobaciones son accesibles sin credenciales ni producción.

## Scope
`core/references/planner/progress-report.md`, `tests/planner-validation/progress-sources.test.mjs`, `./verify`, `tools/verify/areas.json`, `README.md`, `tests/verify-niveles/planner-verify.test.mjs`, `core/skills/plan-change/SKILL.md`, `tests/planner-validation/handoff-documents.test.mjs`, `core/references/planner/workflow-detail.md`, `core/references/planner/review-extras.md`, `tests/planner-validation/review-coherence.test.mjs`, `tests/planner-validation/builder-evidence.test.mjs`, `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los dos primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `6cad04bc62af`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 15 — Story: progreso declarado y estado contrastado
Context: `core/references/planner/progress-report.md:3` atribuye pasos a state.json; `observability/progress/avance.mjs:77` deriva pasos de eventos. Ver `fuentes-progreso.md`.
Edge cases: state presente sin pasos, ausencia de eventos o avance, eventos antiguos o insuficientes, comando exitoso sin A# validado, builder activo y verificación roja.
Contracts to keep: cuatro líneas, Git por repo, evidencia independiente de aceptación, sin consultas al builder ni sondeo automático; mantener límites de inmovilidad y datos desconocidos.
Concrete example of the expected result: un evento de casilla marcado se informa como declarado; state sin pasos no da orden ni permite afirmar verify o A# aprobados.
Do not touch: runtime, tests existentes, contratos y datos reales.
Files: `core/references/planner/progress-report.md`, `tests/planner-validation/progress-sources.test.mjs`.
WHEN se solicita progreso THEN el planner diferencia pasos declarados, señales de actividad y estado revisado del tramo.
Acceptance:
- A18: la guía usa avance y eventos para pasos declarados, state para estado por tramo, kit-status como señal y evidencia independiente para aceptación; en ausencia o conflicto marca desconocido sin inferir orden de pasos de state ni verificación por casilla o comando; mantiene cuatro líneas y protecciones anteriores; check with `node --test tests/planner-validation/progress-sources.test.mjs`; expect exit 0.
TODO:
- [x] 15.1 Crear `tests/planner-validation/progress-sources.test.mjs` para A18 y registrar fallo por aserción previo. Check: `node --test tests/planner-validation/progress-sources.test.mjs`; expect exit distinto de 0.
- [x] 15.2 Ajustar `core/references/planner/progress-report.md` preservando protecciones. Check: `node --test tests/planner-validation/progress-sources.test.mjs`; expect exit 0.
- [x] 15.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/progress/avance.test.mjs tests/progress/linea.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/progress/avance.test.mjs tests/progress/linea.test.mjs` — level 1; expect exit 0; covers A18.

## Evidence
Tramos revisados: `tramo-1.md` a `tramo-14.md`.
Verificación completa: `TMPDIR=/var/tmp ./verify` — VERIFY OK, 40 pasos (3 corridos, 37 reutilizados), huella `2c7510063971`.
15.2 / A18: `node --test tests/planner-validation/progress-sources.test.mjs` — 3/3.
15.3 / Segment verification: `node --test tests/planner-validation/*.test.mjs tests/progress/avance.test.mjs tests/progress/linea.test.mjs` — 73/73.
`./verify --cambios` — VERIFY OK, 40 pasos (21 corridos, 19 reutilizados), huella `bb533ea05af4`.
Verification: `./verify` — VERIFY OK, 40 pasos (3 corridos, 37 reutilizados), huella `bb533ea05af4`.
`node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — 64/64.
Tras corrección puntual del planner: regresiones 73/73 y `TMPDIR=/var/tmp ./verify` — VERIFY OK, huella `8cdea5bfbc76`, 21 pasos ejecutados y 19 reutilizados.

15.1, 15.2 y A18:
$ node --test tests/planner-validation/progress-sources.test.mjs
exit 0

15.3:
$ node --test tests/planner-validation/*.test.mjs tests/progress/avance.test.mjs tests/progress/linea.test.mjs
exit 0

## Notes
Cierre parcial solicitado por la persona: detener el trabajo y preparar commit/PR. El plan conserva `status: partial`; las filas pendientes no se presentan como completadas. Resumen de resultados: `mapa-resultados.md`.
APPROVED tramo 15; puerta exit 0. Evidencia en `tramo-15.md`.
Revisión: corrección puntual del planner (paso 3a, dos líneas dentro de Scope): state.json registra estado pero no demuestra revisión independiente; verificación completa posterior aprobada.
- Devuelto: omision — tramo 15 — A18: el builder devolvió done pero declaró que no ejecutó las tareas ni las pruebas específicas; no hay cambios de producto. Completar exclusivamente el tramo aprobado, probar A18 y ejecutar la Verification; no considerar la línea DONE evidencia de implementación.
Tramo 15 propuesto. La evaluación real de progreso y el resto de temas siguen pendientes.
- Falla antes de 15.1 (requisito prueba-primero): `node --test tests/planner-validation/progress-sources.test.mjs` falló por aserciones: faltaban las fuentes de avance/eventos y los límites para estado desconocido/aceptación. Implementados test A18 y guía de reporte.
- Checkpoint tramo 15: añadidos `tests/planner-validation/progress-sources.test.mjs` y corrección de `core/references/planner/progress-report.md`; regresión A18, suite del segmento, `./verify --cambios`, `./verify` y suite general planner/context-size pasaron. La evaluación real de sesiones sigue pendiente y no se afirma como probada.
