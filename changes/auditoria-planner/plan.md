---
status: partial
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/auditoria-planner
base: main
repos: [.]
executor: builder
segment: 3
type: code
approved_hash: 618dd06a73fdf8d1
memoria: 1
---
# Mejoras del planner

## Goal
Mejorar el ciclo completo del planner sin perder solicitudes; este tramo aclara la clasificación de cambios pequeños sin modificar sus condiciones.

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
| 2 | — Preparación multirrepo | pending | segment 4 |
| 3 | — Propósito del proyecto | pending | segment 4 |
| 4 | — Backlog y priorización | pending | segment 5 |
| 5 | A1 Línea base inicial | done | tramo-1.md |
| 6 | A2 Antecedentes durante exploración | done | tramo-1.md |
| 6 | — Resto de exploración y alcance | pending | segment 4 |
| 7 | A2 Lectura y contraste de antecedentes | done | tramo-1.md |
| 7 | — Ciclo de vida del backlog | pending | segment 5 |
| 8 | A5 Ejemplos y pruebas de clasificación | in segment | segment 3 |
| 9 | — Lanzamiento | pending | segment 6 |
| 10 | — Recuperación | pending | segment 6 |
| 11 | — Verificación | pending | segment 7 |
| 12 | — Lint y pruebas | pending | segment 7 |
| 13 | — Cierre | pending | segment 5 |
| 14 | — Backlog | pending | segment 5 |
| 15 | — Skills | pending | segment 8 |
| 16 | — Tools | pending | segment 8 |
| 17 | — Progreso | pending | segment 9 |
| 18 | — Documentos | pending | segment 6 |
| 19 | — Contratos | pending | segment 6 |
| 20 | — Consumo | pending | segment 9 |
| 21 | — Comparación | pending | segment 8 |
| 22 | — Evaluación real | pending | segment 8 |
| 23 | — Cambios de alcance | pending | segment 6 |

## Exploration
D-01 a D-08. `clasificacion.md` compara opciones. `core/agents/planner.md:21` define Gate 0, seis condiciones y parada si aparece riesgo. `core/references/planner/planning.md:9` refiere a esas reglas. `tests/builder-contract.mjs:332` comprueba literales y dos mutaciones, no todas las decisiones ni una sesión real. `docs/evaluaciones/planner.md` aún no aporta resultados reales. La verificación completa del tramo anterior pasó con huella `23bc4df26ddc`.

Superficie: Cambia `core/references/planner/planning.md` (ejemplos), `tests/planner-validation/classification.test.mjs` (prueba nueva). Acumulados: planner, define-project y tests de tramos 1 y 2; se declaran en Scope. No tocar seis reglas, tests existentes, límites, verificación, seguridad o herramientas.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-08
- Executor: builder, because the work needs a plan, tests, and multiple coordinated changes without production or credentials.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/classification.test.mjs`, `core/agents/planner.md`, `core/skills/define-project/SKILL.md`, `tests/planner-validation/exploration.test.mjs`, `tests/planner-validation/empty-project.test.mjs`. Los cuatro últimos son acumulados, no editarlos en este tramo. Evidencia en el plan. No editar tests existentes ni los límites del planner.

## Verification
`./verify` — aceptación completa; la última corrida tardó 475 s con caché. Además `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — exit 0. Pruebas estáticas no demuestran comportamiento real del modelo; evaluación pendiente en ítem 22.

## Steps
### Segment 3 — Story: aplicar la clasificación con ejemplos claros
Context: `core/agents/planner.md:21` contiene Gate 0 y seis condiciones; `core/references/planner/planning.md:9` remite a ellas; `tests/builder-contract.mjs:332` protege literales. D-08.
Edge cases: falta una sola condición, no hay test para conducta nueva, riesgo de seguridad de una línea, builder solicitado, límite superado después de empezar, cambio no recuperable, división artificial.
Contracts to keep: las seis condiciones y umbrales de `core/agents/planner.md` son autoridad; no cambiarlos ni debilitarlos. Los ejemplos no crean excepciones ni sustituyen evidencia de comportamiento real.
Concrete example of the expected result: una corrección de texto en un repo con check previo y todas las condiciones va directo; un cambio de seguridad de una línea va por plan y builder.
Do not touch: `core/agents/planner.md`, pruebas existentes, runtime, permisos y archivos de otros tramos.
Files: `core/references/planner/planning.md`, `tests/planner-validation/classification.test.mjs`.
WHEN el planner decide cómo ejecutar THEN dispone de ejemplos coherentes con las seis condiciones y una prueba estática que protege los casos.
Acceptance:
- A5: La referencia ilustra vía directa, conducta nueva sin test, seguridad de una línea, builder solicitado, límite superado durante edición y cambio no recuperable, sin excepciones ni división artificial; check with `node --test tests/planner-validation/classification.test.mjs`; expect exit 0.
TODO:
- [ ] 3.1 Crear `tests/planner-validation/classification.test.mjs` con casos positivos y negativos; guardar el fallo por ausencia de ejemplos. Check: `node --test tests/planner-validation/classification.test.mjs`; expect exit distinto de 0.
- [ ] 3.2 Añadir ejemplos breves en `core/references/planner/planning.md` sin repetir ni cambiar las seis condiciones. Check: `node --test tests/planner-validation/classification.test.mjs`; expect exit 0.
- [ ] 3.3 Registrar evidencia en `changes/auditoria-planner/plan.md` y ejecutar regresiones. Check: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/*.test.mjs tests/context-size/*.test.mjs` — level 1; expect exit 0; covers A5.

## Evidence
Tramos previos y sus huellas: `tramo-1.md`, `tramo-2.md`.

## Notes
- PAUSED tramo 3: builder informó ENV antes de editar por cambios acumulados sin commit en el árbol. Preflight informó LISTO, pero el builder rechazó la base; no existe `builder-3-*.log` local y la devolución identifica los cambios previos. Recomendar revisión y commit por la persona antes de relanzar.
Tramos 1 y 2 revisados; la aprobación anterior no autoriza el tramo 3. No afirmar que tests estáticos prueban la decisión real del modelo.
