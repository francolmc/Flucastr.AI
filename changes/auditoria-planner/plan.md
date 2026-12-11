---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 10
type: code
memoria: 1
approved_hash: b19f3a692154b18d
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara cuándo la aceptación puede reutilizar pasos verificados.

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
| 6 | — Resto de exploración y alcance | pending | segment 11 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 11 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | — Resto de recuperación | pending | segment 11 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | A13 Niveles y reutilización declarada | done | tramo-10.md |
| 11 | — Selector automático y cobertura de globs | pending | segment 11 |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 11 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | — Skills | pending | segment 11 |
| 16 | — Tools | pending | segment 11 |
| 17 | — Progreso | pending | segment 11 |
| 18 | — Documentos builder | pending | segment 11 |
| 19 | — Contratos | pending | segment 11 |
| 20 | — Consumo | pending | segment 11 |
| 21 | — Comparación | pending | segment 11 |
| 22 | — Evaluación real | pending | segment 11 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-17; `niveles-verificacion.md` documenta contradicción y elección B. `core/skills/plan-change/references/verification.md:4` y `rules.md:27` dicen sin caché; `core/contracts/verification.md` permite reutilización con huella en este proyecto. Línea base `node --test tests/verify-niveles/cache.test.mjs tests/planner-validation/verification-selection.test.mjs`: 9/9, no prueba cobertura de todos los globs ni otros proyectos.

Superficie: cambia `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md` y test nuevo `tests/planner-validation/verification-cache.test.mjs`. Otros en Scope son acumulados. No tocar runtime, tests existentes, Git ni datos.

## Decisions already taken
- D-01 a D-17; D-17 confirma la opción B de `niveles-verificacion.md`.
- Executor: builder, because the plan adjusts lifecycle instructions and tests, with no production or credentials.

## Scope
`core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los tres primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `dac620a3ff31`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 10 — Story: aceptación y reutilización de pasos
Context: `core/skills/plan-change/references/verification.md:4` y `core/skills/plan-change/references/rules.md:27` exigen sin caché; `core/contracts/verification.md` documenta reutilización por huella para este repo. D-17 y `niveles-verificacion.md`.
Edge cases: proyecto sin política declarada; paso fallido; huella distinta; entradas o dependencias desconocidas; evidencia parcial; construcción limpia distinta de caché por paso; opción explícita sin caché.
Contracts to keep: Level 3 final; huella, nivel y puertas; proyecto que exige ejecución limpia conserva su exigencia; no modificar contrato del proyecto ni runtime. No inferir que `VERIFY_RAPIDO` o `--sin-cache` existen en todo proyecto; no presumir que globs cubren dependencias.
Concrete example of the expected result: el verify documentado reutiliza un paso previamente aprobado con huella válida de sus entradas y dependencias, y reporta reutilización; si cobertura o huella es incierta, se ejecuta ese paso y no se afirma que pasó por caché.
Do not touch: runtime, tests existentes, contratos del proyecto, Git y datos reales.
Files: `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`.
WHEN se planifica aceptación final THEN el planner distingue construcción limpia y reutilización de pasos, respetando la política declarada y evidencia válida.
Acceptance:
- A13: La guía y reglas distinguen caché de construcción y pasos, permiten reutilizar solo cuando lo declara el proyecto, existe resultado aprobado y huella vigente que cubre entradas y dependencias, y se informa qué se reutilizó; ante ausencia, fallo, invalidez o cobertura incierta exige ejecutar el paso, conserva Level 3, verificación final y política más estricta del proyecto; check with `node --test tests/planner-validation/verification-cache.test.mjs`; expect exit 0.
TODO:
- [x] 10.1 Crear `tests/planner-validation/verification-cache.test.mjs` con positivos y negativos A13; registrar fallo por aserción previo. Check: `node --test tests/planner-validation/verification-cache.test.mjs`; expect exit distinto de 0.
- [x] 10.2 Alinear `core/skills/plan-change/references/verification.md` y `core/skills/plan-change/references/rules.md` con D-17. Check: `node --test tests/planner-validation/verification-cache.test.mjs`; expect exit 0.
- [x] 10.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/verify-niveles/cache.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/verify-niveles/cache.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A13.

## Evidence
Tramos revisados: `tramo-1.md`, `tramo-2.md`, `tramo-3.md`, `tramo-4.md`, `tramo-5.md`, `tramo-6.md`, `tramo-7.md`, `tramo-8.md`, `tramo-9.md`, `tramo-10.md`.

10.1: `node --test tests/planner-validation/verification-cache.test.mjs` — exit 1 antes de documentar los requisitos (3/3 aserciones fallan por ausencia); después exit 0 (3/3).
10.2: `node --test tests/planner-validation/verification-cache.test.mjs` — exit 0 (3/3).
10.3 y Segment verification: `node --test tests/planner-validation/*.test.mjs tests/verify-niveles/cache.test.mjs tests/context-size/*.test.mjs` — exit 0 (55/55).
`./verify --cambios` — VERIFY OK, Fingerprint: 1133ece6c541 (11 ejecutados, 6 reutilizados, 23 no afectados).
A13 devolución corregida: `node --test tests/planner-validation/verification-cache.test.mjs` — exit 0 (4/4); regresión/Segment verification `node --test tests/planner-validation/*.test.mjs tests/verify-niveles/cache.test.mjs tests/context-size/*.test.mjs` — exit 0 (56/56).
Verification completa: `./verify` — VERIFY OK, Fingerprint: feb72b2cbc9d (40 pasos; 23 ejecutados, 17 reutilizados, 0 no afectados).

10.2:
$ node --test tests/planner-validation/verification-cache.test.mjs
exit 0

10.3:
$ node --test tests/planner-validation/*.test.mjs tests/verify-niveles/cache.test.mjs tests/context-size/*.test.mjs
exit 0

## Notes
APPROVED tramo 10; puerta de tramo exit 0. El cierre ya revisado del tramo 9 se registró retrospectivamente en state.json. Evidencia en `tramo-10.md`.
Devolución A13 resuelta: regla 9 ya no presenta Level 3 como corrida sin caché; sigue la política de reutilización declarada y cualquier requisito de construcción limpia más estricto. Test negativo agregado para prevenir la contradicción; sin tocar contratos ni runtime. Tramo 10 verificado con regresión 56/56 y `./verify` completo (VERIFY OK; huella feb72b2cbc9d). Riesgo residual: las pruebas son estáticas y no demuestran cobertura real de globs ni comportamiento de proyectos externos. Quedan segmentos posteriores.
