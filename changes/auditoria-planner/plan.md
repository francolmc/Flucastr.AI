---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 9
type: code
memoria: 1
approved_hash: a295843dc529fc1b
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo orienta la selección de comprobaciones según riesgo y dependientes.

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
| 6 | — Resto de exploración y alcance | pending | segment 10 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 10 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 10 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | — Contratos de niveles y selección automática | pending | segment 10 |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 10 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 10 |
| 16 | — Tools | pending | segment 10 |
| 17 | — Progreso | pending | segment 10 |
| 18 | — Documentos builder | pending | segment 10 |
| 19 | — Contratos | pending | segment 10 |
| 20 | — Consumo | pending | segment 10 |
| 21 | — Comparación | pending | segment 10 |
| 22 | — Evaluación real | pending | segment 10 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-15; propuesta en `verificacion.md`. `core/skills/prepare-project/SKILL.md:27` declara rápida con tipos, lint y pruebas; `core/contracts/verification.md` regula huella y nivel. Existe tensión de formulación en `core/skills/plan-change/references/verification.md:4`, no se modifica este tramo. Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/multirepo.test.mjs tests/verify/aislamiento-5d.test.mjs`: 7/7. Sin sesión real ni validación completa de globs.

Superficie: Cambia `core/references/planner/planning.md` y `tests/planner-validation/verification-selection.test.mjs` nuevo. Otros en Scope son acumulados. No tocar runtime, tests existentes, contratos ni Git.

## Decisions already taken
- D-01 a D-16; D-16 confirma la propuesta en `verificacion.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los dos primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `7b2b09616c8a`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 9 — Story: seleccionar comprobaciones relevantes
Context: `core/skills/prepare-project/SKILL.md:27` declara capacidades; `core/contracts/verification.md` regula evidencia; propuesta en `verificacion.md`.
Edge cases: linter o tests ausentes; dependiente sin modificar; contrato compartido; check focalizado verde pero integración desconocida; fallo previo; evidencia desactualizada; `--cambios` no cubre dependientes.
Contracts to keep: puertas, selección inicial proporcional, niveles y huella; comprobación focalizada no sustituye aceptación requerida. No asumir Docker ni inventar comandos o cobertura; no cambiar contrato de niveles ni selector automático.
Concrete example of the expected result: al cambiar un módulo compartido se identifican pruebas del módulo y consumidores, tipos y lint pertinentes si existen, e integración si riesgo y contrato la requieren; se deja explícita cualquier cobertura no disponible.
Do not touch: runtime, tests existentes, contratos, Git, información real y deployment.
Files: `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`.
WHEN se prepara un cambio THEN el planner selecciona controles reales por riesgo, superficie y dependientes, sin presentar una selección parcial como aceptación completa.
Acceptance:
- A12: La guía pide identificar superficie y dependientes, elegir pruebas focalizadas y regresiones pertinentes, comprobar tipos, lint y unidades disponibles, y cubrir integración o flujo cuando riesgo o contrato lo requieren; registra comando, cobertura y carencias o fallos sin inventar éxito, conserva nivel, huella y verificación final existentes; check with `node --test tests/planner-validation/verification-selection.test.mjs`; expect exit 0.
TODO:
- [x] 9.1 Crear `tests/planner-validation/verification-selection.test.mjs` con casos A12; registrar fallo por aserción previo. Check: `node --test tests/planner-validation/verification-selection.test.mjs`; expect exit distinto de 0.
- [x] 9.2 Aclarar selección en `core/references/planner/planning.md` conservando contratos. Check: `node --test tests/planner-validation/verification-selection.test.mjs`; expect exit 0.
- [x] 9.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A12.

## Evidence
Tramos revisados: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`, `tramo-6.md`, `tramo-7.md`, `tramo-8.md`, `tramo-9.md`.

9.1: `node --test tests/planner-validation/verification-selection.test.mjs` — exit 0 (4/4).
9.2: `node --test tests/planner-validation/verification-selection.test.mjs` — exit 0 (4/4).
9.3 and Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0 (47/47).
`./verify --cambios` — VERIFY OK, Fingerprint: dac620a3ff31 (TMPDIR=/var/tmp due to /tmp free-space shortage).
Revisión: `TMPDIR=/var/tmp ./verify` — VERIFY OK, fingerprint dac620a3ff31 (13 ejecutados, 27 reutilizados).

9.2:
$ node --test tests/planner-validation/verification-selection.test.mjs
exit 0

9.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0

## Notes
APPROVED tramo 9; puerta de tramo exit 0. Pendientes en Coverage; evidencia en `tramo-9.md`.
Tramo 9 completado: `core/references/planner/planning.md` añade selección de verificaciones por superficie, dependientes y riesgo; `tests/planner-validation/verification-selection.test.mjs` cubre A12. Regresión 47/47 y `./verify --cambios` pasan (huella dac620a3ff31). Pruebas estáticas no demuestran eficacia en sesiones reales ni integración real.
- Test-first: ejecución inicial del test A12 falló por aserciones de guía ausente (3/4); hubo otras ejecuciones rojas por términos de aserción imprecisos durante ajuste de pruebas, corregidos al alinear expresiones con la guía. Resultado final: 4/4.
- El primer `./verify --cambios` no pudo reservar 500 MB porque `/tmp` tenía 49 MB libres; `kit-verificado estado --nivel rapida` informó huella distinta. Repetido como `TMPDIR=/var/tmp ./verify --cambios`: VERIFY OK.
