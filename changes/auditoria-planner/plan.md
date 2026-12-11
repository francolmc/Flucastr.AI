---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: planner
segment: 12
type: code
memoria: 1
approved_hash: 9f1b260a2b19400e
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo alinea las referencias de revisión y evita repetición innecesaria de verificaciones.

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
| 6 | — Resto de exploración y alcance | pending | segment 13 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 13 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | A14 Recuperación ante evidencia fallida | done | tramo-11.md |
| 10 | A15 Tratamiento consistente de fallo | done | segment 12 |
| 10 | — Resto de recuperación | pending | segment 13 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | A13 Niveles y reutilización declarada | done | tramo-10.md |
| 11 | — Selector automático y cobertura de globs | pending | segment 13 |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 13 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 13 |
| 16 | — Tools | pending | segment 13 |
| 17 | — Progreso | pending | segment 13 |
| 18 | — Documentos builder | pending | segment 13 |
| 19 | A14 Retorno declarado y verificación independiente | done | tramo-11.md |
| 19 | A15 Coherencia de revisión DONE | done | segment 12 |
| 19 | — Resto de contratos | pending | segment 13 |
| 20 | — Consumo | pending | segment 13 |
| 21 | — Comparación | pending | segment 13 |
| 22 | — Evaluación real | pending | segment 13 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-18; propuesta en `revision-coherencia.md`. `core/references/planner/review-extras.md:9` aún agrupa exit 1 y 3, contradictorio con `core/references/planner/workflow-detail.md:9` y `core/contracts/verification.md`. El tramo 11 anotó posible repetición en bajo riesgo, sin evidencia de sesión. Línea base `node --test tests/planner-validation/builder-evidence.test.mjs tests/kit-await/await.test.mjs tests/contracts/antes-de-done.test.mjs`: 12/12.

Superficie: cambia `core/references/planner/workflow-detail.md`, `core/references/planner/review-extras.md` y test nuevo `tests/planner-validation/review-coherence.test.mjs`. Otros en Scope son acumulados. No tocar runtime, pruebas existentes, contratos de retorno, Git ni datos.

## Decisions already taken
- D-01 a D-19; D-19 confirma la propuesta de `revision-coherencia.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/references/planner/workflow-detail.md`, `core/references/planner/review-extras.md`, `tests/planner-validation/review-coherence.test.mjs`, `tests/planner-validation/builder-evidence.test.mjs`, `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los tres primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `99f568052739`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 12 — Story: revisión DONE coherente y proporcional
Context: `core/references/planner/review-extras.md:9` contradice `core/references/planner/workflow-detail.md:9` en exit 3; D-18 y `revision-coherencia.md`.
Edge cases: exit 3 en mismo árbol; verificación rápida suficiente en bajo riesgo; evidencia ausente; verificación requerida roja; entorno no disponible; `escalada: pedir`.
Contracts to keep: DONE es declarado, no verificado; Scope y A#, permisos, gates, reglas de daño y escalera; no cerrar con verify rojo ni repetir fallo sin corregir. No modificar contrato o runtime.
Concrete example of the expected result: en bajo riesgo con check requerido suficiente y revisado no repetir verify completo; en alto riesgo con exit 3 investigar y corregir antes de reintentar, no lanzar Verification idéntica.
Do not touch: runtime, tests existentes, contratos de retorno, Git y datos reales.
Files: `core/references/planner/workflow-detail.md`, `core/references/planner/review-extras.md`, `tests/planner-validation/review-coherence.test.mjs`.
WHEN se revisa DONE THEN las referencias siguen un mismo procedimiento y la comprobación es proporcional sin perder evidencia.
Acceptance:
- A15: La referencia secundaria remite al procedimiento vigente sin pedir repetir exit 3 ni contradecir límites; la guía activa conserva A14 y distingue bajo riesgo con check suficiente sin repetir verify completo de evidencia ausente que no permite afirmar éxito; alto riesgo valida huella y nivel, exit 3 no se repite sin corrección; conserva Scope, A#, gates y permisos; check with `node --test tests/planner-validation/review-coherence.test.mjs`; expect exit 0.
TODO:
- [x] 12.1 Crear `tests/planner-validation/review-coherence.test.mjs` con casos A15; registrar fallo por aserción previo. Check: `node --test tests/planner-validation/review-coherence.test.mjs`; expect exit distinto de 0.
- [x] 12.2 Alinear `core/references/planner/workflow-detail.md` y `core/references/planner/review-extras.md` preservando A14. Check: `node --test tests/planner-validation/review-coherence.test.mjs tests/planner-validation/builder-evidence.test.mjs`; expect exit 0.
- [x] 12.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A15.

## Evidence
Tramos revisados: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`, `tramo-6.md`, `tramo-7.md`, `tramo-8.md`, `tramo-9.md`, `tramo-10.md`, `tramo-11.md`.
12.1: `node --test tests/planner-validation/review-coherence.test.mjs` — falló inicialmente con las tres aserciones A15 esperadas antes del cambio.
12.2: `node --test tests/planner-validation/review-coherence.test.mjs tests/planner-validation/builder-evidence.test.mjs` — exit 0 (7/7).
12.3 y Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0 (58/58).
Verification completa solicitada: `./verify` — VERIFY OK; Fingerprint: 160ba82d455f (40 pasos; 21 ejecutados, 19 reutilizados, 0 no afectados).
Reejecución solicitada de Verification completa: `./verify` — VERIFY OK; Fingerprint: 160ba82d455f (40 pasos; 3 ejecutados, 37 reutilizados, 0 no afectados).
Parche del planner tras dos devoluciones: la nueva aserción falló antes de corregir el párrafo, y después pasó. `TMPDIR=/var/tmp ./verify` — VERIFY OK; Fingerprint: 09b033576b4f (20 pasos ejecutados, 20 reutilizados).

12.1 y A15:
$ node --test tests/planner-validation/review-coherence.test.mjs
exit 0

12.2:
$ node --test tests/planner-validation/review-coherence.test.mjs tests/planner-validation/builder-evidence.test.mjs
exit 0

12.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0
## Notes
APPROVED tramo 12; puerta exit 0. Evidencia en `tramo-12.md`.
- Devuelto: defecto — tramo 12 — core/references/planner/review-extras.md:11, A15: por segunda vez permanecía la instrucción de ejecutar Verification con exit 3; la nota de corrección del builder no coincidía con el diff. Aplicada `atascos.md` regla 1: parche mínimo en Scope, sin debilitar pruebas; verificación completa posterior pasó.
Tramo 12: unificada la revisión DONE; `review-extras.md` remite a `workflow-detail.md`; bajo riesgo con comprobación requerida suficiente no repite Verification completa y evidencia ausente no permite afirmar éxito. Alto riesgo conserva validación de huella y trata exit 3 sin reintentar el mismo árbol. Chequeos y `./verify` completos pasaron. Riesgo residual: pruebas estáticas no demuestran sesiones reales del planner.
