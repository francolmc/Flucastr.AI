---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 14
type: code
memoria: 1
approved_hash: eb8950b4cf95386e
---
# Mejoras del planner
Excepción de tamaño: se conserva la cobertura de 23 requisitos en el mismo plan y las restricciones del tramo activo.

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo incorpora su suite de regresión a verify y a la selección y caché.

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
| 6 | — Resto de exploración y alcance | pending | segment 15 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | A9 Consulta del backlog existente | done | tramo-6.md |
| 8 | A5 Clasificación | done | tramo-3.md |
| 9 | — Lanzamiento | pending | segment 15 |
| 10 | A7 Fin de comando largo | done | tramo-4.md |
| 10 | A14 Recuperación ante evidencia fallida | done | tramo-11.md |
| 10 | A15 Tratamiento consistente de fallo | done | segment 12 |
| 10 | — Resto de recuperación | pending | segment 15 |
| 11 | A11 Evidencia de verificaciones multirrepo | done | tramo-8.md |
| 11 | A12 Selección de comprobaciones | done | tramo-9.md |
| 11 | A13 Niveles y reutilización declarada | done | tramo-10.md |
| 11 | A17 Suite del planner en verify y su mapa de entradas | done | tramo-14.md |
| 11 | — Resto del selector y cobertura de globs | pending | segment 15 |
| 12 | A12 Lint, tipos y pruebas pertinentes | done | tramo-9.md |
| 13 | A8 Documentación de propósito | done | tramo-5.md |
| 13 | — Resto de cierre y memoria | pending | segment 15 |
| 14 | A9 Reconciliación propuesta al cierre | done | tramo-6.md |
| 15 | A16 Modos de traspaso en plan-change | done | tramo-13.md |
| 15 | — Resto de skills | pending | segment 15 |
| 16 | — Tools | pending | segment 15 |
| 17 | — Progreso | pending | segment 15 |
| 18 | A16 Documentos según modo de traspaso | done | tramo-13.md |
| 18 | — Resto de documentos builder | pending | segment 15 |
| 19 | A14 Retorno declarado y verificación independiente | done | tramo-11.md |
| 19 | A15 Coherencia de revisión DONE | done | segment 12 |
| 19 | A16 Descripción del contrato de traspaso | done | tramo-13.md |
| 19 | — Resto de contratos | pending | segment 15 |
| 20 | — Consumo | pending | segment 15 |
| 21 | — Comparación | pending | segment 15 |
| 22 | — Evaluación real | pending | segment 15 |
| 23 | A10 Gestión del cambio de alcance | done | tramo-7.md |

## Exploration
D-01 a D-20; propuesta aceptada para planificación en `cobertura-verify.md`. `verify:115` no corre `tests/planner-validation/`; `tools/verify/areas.json` paso 23 tampoco incluye suite, referencias planner ni docs leídos por ella. Líneas base: suite planner 47/47; `TMPDIR=/var/tmp node --test tests/verify-niveles/areas.test.mjs tests/verify-niveles/lista.test.mjs` 3/3 (≈5 s).

Superficie: `verify` ejecuta el paso; `tools/verify/areas.json` declara entradas y huella; `README.md` describe el paso; test nuevo `tests/verify-niveles/planner-verify.test.mjs` comprueba integración, selección y caché en clones (`tests/verify-niveles/clon.mjs`). Verificar consumidores y límites en `tests/verify-niveles/escenarios.test.mjs`, `cache.test.mjs`, `lista.test.mjs` y `tools/verify/pasos.mjs`. No editar tests existentes ni lógica del selector.

## Decisions already taken
- D-01 a D-21; D-21 confirma la propuesta de `cobertura-verify.md`.
- Executor: builder, because verify y caché requieren pruebas de integración; los requisitos, contexto y comprobaciones son accesibles, sin credenciales ni producción.

## Scope
`verify`, `tools/verify/areas.json`, `README.md`, `tests/verify-niveles/planner-verify.test.mjs`, `core/skills/plan-change/SKILL.md`, `tests/planner-validation/handoff-documents.test.mjs`, `core/references/planner/workflow-detail.md`, `core/references/planner/review-extras.md`, `tests/planner-validation/review-coherence.test.mjs`, `tests/planner-validation/builder-evidence.test.mjs`, `core/skills/plan-change/references/verification.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/verification-cache.test.mjs`, `core/references/planner/planning.md`, `tests/planner-validation/verification-selection.test.mjs`, `tests/planner-validation/multirepo.test.mjs`, `core/references/planner/atascos.md`, `tests/planner-validation/scope-change.test.mjs`, `tests/planner-validation/backlog.test.mjs`, `core/agents/planner.md`, `tests/planner-validation/project-purpose.test.mjs`, `core/skills/define-project/SKILL.md`, `core/skills/prepare-project/SKILL.md`, `tools/run/pegado.mjs`, `tests/kit-run/long-command-regression.test.mjs`, `tests/planner-validation/workspace-definition.test.mjs`, `tests/planner-validation/classification.test.mjs`, `tests/planner-validation/empty-project.test.mjs`, `tests/planner-validation/exploration.test.mjs`. Todos salvo los cuatro primeros son acumulados y no se editan en este tramo. Evidence en el plan; sin datos reales ni tests existentes.

## Verification
`./verify` — aceptación completa; última huella `c38980073653`. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Las pruebas estáticas no prueban comportamiento real; ítem 22 sigue pendiente.

## Steps
### Segment 14 — Story: regresiones del planner en verify
Context: `verify:115` omite la suite; `tools/verify/areas.json:36` define selección y huella del paso 23. Ver `cobertura-verify.md`.
Edge cases: fallo de una prueba planner; cambio en test, referencia o documento leído; caché válida y obsoleta; `--cambios`; documentos no relacionados; `--sin-cache`.
Contracts to keep: no debilitar tests existentes, no cambiar IDs ni algoritmo de selección o caché, conservar límites de escenarios, limpieza de clones y política de reutilización.
Concrete example of the expected result: cambiar `core/references/planner/planning.md` selecciona paso 23 e invalida huella; una prueba planner fallida hace fallar paso 23 y verify.
Do not touch: selector `tools/verify/pasos.mjs`, tests existentes, datos reales y deployment.
Files: `verify`, `tools/verify/areas.json`, `README.md`, `tests/verify-niveles/planner-verify.test.mjs`.
WHEN se verifica el proyecto THEN la suite del planner corre o se reutiliza solo con entradas cubiertas.
Acceptance:
- A17: paso 23 ejecuta la suite existente y falla si falla; su mapa cubre suite y todas sus lecturas actuales (incluidos referencias del planner y ambos documentos identificados en Exploration) tanto en selección `--cambios` como huella; README describe el paso; pruebas con clones verifican cambio de test, referencia y documento, caché invalidada y suite fallida; check with `node --test tests/verify-niveles/planner-verify.test.mjs`; expect exit 0.
TODO:
- [x] 14.1 Crear `tests/verify-niveles/planner-verify.test.mjs` con A17 y registrar fallo previo por aserción. Check: `node --test tests/verify-niveles/planner-verify.test.mjs`; expect exit distinto de 0.
- [x] 14.2 Ajustar `verify`, `tools/verify/areas.json` y `README.md`. Check: `node --test tests/verify-niveles/planner-verify.test.mjs`; expect exit 0.
- [x] 14.3 Ejecutar regresiones en `tests/verify-niveles/` y registrar evidencia en `changes/auditoria-planner/plan.md` (≈5 min). Check: `node --test tests/verify-niveles/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/verify-niveles/planner-verify.test.mjs` — level 1; expect exit 0; covers A17.

## Evidence
Tramos revisados: `tramo-1.md` a `tramo-13.md`.
Segmento 14 (revalidación A17): `node --test tests/verify-niveles/planner-verify.test.mjs` 3/3; `node --test tests/verify-niveles/*.test.mjs` 15/15; `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` 61/61. `./verify --cambios` pasó (40 pasos, huella `6cad04bc62af`); `./verify` completo pasó (40 pasos; 2 corridos, 38 reutilizados, huella `6cad04bc62af`). Prueba de integración: clon con caché válida reutilizada, cambio de referencia ejecutado por `./verify --cambios` y suite planner sintéticamente fallida abortando el paso 23 mediante `./verify --cambios --sin-cache`.

14.1, 14.2 y A17:
$ node --test tests/verify-niveles/planner-verify.test.mjs
exit 0

14.3:
$ node --test tests/verify-niveles/*.test.mjs
exit 0

## Notes
APPROVED tramo 14; puerta exit 0. Evidencia en `tramo-14.md`.
Revisión Scope: `kit scope` reporta `verify` fuera aunque aparece expresamente en Scope y Files aprobados; `tools/check/alcance.mjs` exige `./verify` para reconocer archivos de raíz sin extensión. Falso positivo contrastado manualmente; no amplía Scope. El resto de archivos está dentro.
- A17 corregido tras devolución: la prueba de clon ahora registra y confirma primero la reutilización de una caché válida; luego cambia una referencia, confirma selección y que `./verify --cambios` ejecute el paso 23 y lo deje cacheado. Caso aislado de fallo añade una aserción planner sintética y ejecuta `./verify --cambios --sin-cache`; verifica que falla por la suite planner dentro del paso 23. El helper conserva TMPDIR heredado y conClon limpia temporales en finally.
Falla antes de 14.1: `node --test tests/verify-niveles/planner-verify.test.mjs` falló por aserción al demostrar que cambiar `tests/planner-validation/protocol.test.mjs` no invalidaba la huella del paso 23 (huella antes/después idéntica). Implementado el mapa de lecturas y la suite.
Checkpoint tramo 14: cambiados `verify`, `tools/verify/areas.json`, `README.md` y `tests/verify-niveles/planner-verify.test.mjs`; integración de `tests/planner-validation/*.test.mjs` al paso 23 y entradas de selección/caché explicitadas. Corregida la evidencia de caché/integración A17; comprobaciones declaradas y Verification completa en verde. El resto de cobertura de globs permanece pendiente; no se afirma cobertura global.
