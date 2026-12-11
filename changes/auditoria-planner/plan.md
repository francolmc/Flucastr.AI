---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 8
type: code
memoria: 1
approved_hash: 570c752073b9613f
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo orienta la coordinación y verificación de cambios multirrepo.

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
| 6 | — Resto de exploración y alcance | pending | segment 9 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 9 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 9 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | — Resto de verificación | pending | segment 9 |
| 12 | — Lint y pruebas | pending | segment 9 |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 9 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 9 |
| 16 | — Tools | pending | segment 9 |
| 17 | — Progreso | pending | segment 10 |
| 18 | — Documentos builder | pending | segment 9 |
| 19 | — Contratos | pending | segment 9 |
| 20 | — Consumo | pending | segment 10 |
| 21 | — Comparación | pending | segment 9 |
| 22 | — Evaluación real | pending | segment 9 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-14; propuesta en `multirrepo.md`. `core/agents/planner.md:21` exige vía completa; `core/skills/plan-change/references/rules.md:23` limita `repos:` a carpetas tocadas. `core/skills/prepare-project/SKILL.md:88` sitúa plan y verify en raíz; `core/contracts/verification.md` regula huella y nivel. Línea base: `node --test tests/planner-validation/workspace-definition.test.mjs tests/planner-validation/exploration.test.mjs tests/kit-run/preflight.test.mjs tests/kit-scope/alcance.test.mjs`: 67/67. Sin sesión real ni validación integral multirrepo.

Superficie: Cambia `core/references/planner/planning.md` y `tests/planner-validation/multirepo.test.mjs` nuevo. Otros en Scope son acumulados. No tocar runtime, tests existentes, hijos, Git ni contratos.

## Decisions already taken
- D-01 a D-15; D-15 confirma la propuesta conservadora en `multirrepo.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los dos primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `e84f07d89b99`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 8 — Story: planificar trabajo y evidencia multirrepo
Context: `core/agents/planner.md:21` exige un plan raíz; `core/skills/plan-change/references/rules.md:23` define `repos:`; `core/skills/prepare-project/SKILL.md:88` define raíz del workspace. Propuesta en `multirrepo.md`.
Edge cases: raíz sin Git; repo dependiente no modificado; bases diferentes; dependencia incierta; verificación ausente o fallida; cambios solo en un hijo; evidencia sin huella válida.
Contracts to keep: la persona decide tipo de repositorio y ejecuta Git reservado; repos: solo carpetas tocadas, bases por repo; no reescribir instrucciones hijas, modificar runtime, inventar soporte o debilitar puertas ni verificación. Vía completa para cambios multirrepo; atajo de un hijo solo si cumple las seis condiciones.
Concrete example of the expected result: cambio en servicio y cliente: un plan raíz enumera ambos en repos:, bases y orden, dependiente no modificado separado, comandos locales y recorrido de integración realmente disponibles con evidencia o pendiente. No inicializar Git raíz automáticamente.
Do not touch: runtime, tests existentes, repos hijos, datos reales, Git y deployment.
Files: `core/references/planner/planning.md`, `tests/planner-validation/multirepo.test.mjs`.
WHEN un cambio afecta varios repositorios THEN el planner identifica dependencias y coordina plan y evidencia desde la raíz sin suponer verificaciones.
Acceptance:
- A11: La guía indica explorar repos tocados y dependientes, registrar orden e interfaces y dudas; un plan raíz lista solo carpetas tocadas en repos: y bases pertinentes, sin suponer Git raíz; define comprobaciones locales e integración basadas en comandos existentes y evidencia por repo, mantiene huella y nivel y reporta faltantes o fallos sin afirmar éxito, conservando vía completa, puertas y permisos; check with `node --test tests/planner-validation/multirepo.test.mjs`; expect exit 0.
TODO:
- [x] 8.1 Crear `tests/planner-validation/multirepo.test.mjs` con casos A11; registrar fallo por aserción previo. Check: `node --test tests/planner-validation/multirepo.test.mjs`; expect exit distinto de 0.
- [x] 8.2 Aclarar coordinación multirrepo en `core/references/planner/planning.md`, conservando contratos. Check: `node --test tests/planner-validation/multirepo.test.mjs`; expect exit 0.
- [x] 8.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A11.

## Evidence
Tramos revisados: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`, `tramo-6.md`, `tramo-7.md`, `tramo-8.md`.

8.1 test-first: `node --test tests/planner-validation/multirepo.test.mjs` — exit 1 with missing contract assertions (3 of 4 failed after adding the test); initial run before file creation also reported the expected missing test file. The test then passed after 8.2: exit 0 (4/4).
8.2: `node --test tests/planner-validation/multirepo.test.mjs` — exit 0 (4/4).
8.3 and Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0 (43/43). `./verify --cambios` — VERIFY OK, Fingerprint: 2221abe10814.
A11 correction: `./verify --cambios` y `./verify` — VERIFY OK, fingerprint 7b2b09616c8a.

8.2:
$ node --test tests/planner-validation/multirepo.test.mjs
exit 0

8.3:
$ node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs
exit 0

## Notes
APPROVED tramo 8; puerta de tramo exit 0. Pendientes en Coverage; evidencia en `tramo-8.md`.
- Devuelto: defecto — tramo 8 — core/references/planner/planning.md:15, A11: prohibir modificar runtime es restricción de este ticket, no regla global de todo proyecto; eliminarla de la guía y ajustar el test nuevo sin debilitar A11. Además, Verification exige `./verify` completo; solo consta `--cambios`, ejecutar y registrar el completo.
Tramo 8 completado: `core/references/planner/planning.md` añade coordinación multirrepo; `tests/planner-validation/multirepo.test.mjs` valida A11. Regresión 43/43 y `./verify --cambios` pasan (huella 2221abe10814). Pruebas estáticas no demuestran sesión real ni ejecución integral multirrepo.
- Corrección de devolución A11: eliminado de la guía el veto global a modificar runtime, que era una restricción de este ticket, y retirado su aserto de prueba; se conservan los límites específicos multirrepo y los controles de aprobación, permisos y verificación. A11 pasa en test dirigido y regresión.
- Verification completa prescrita: `./verify` — VERIFY OK, fingerprint 7b2b09616c8a (13 pasos ejecutados, 27 reutilizados). Riesgo residual: las pruebas estáticas no acreditan comportamiento real ni integración multirrepo.
