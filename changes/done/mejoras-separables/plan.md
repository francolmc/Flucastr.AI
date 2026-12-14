---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/mejoras-separables
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: d46abc0e60bb70df
memoria: 1
---
# Mejoras separables sin bloquear el cierre

## Goal
B06.2 — Precisar que las mejoras independientes y diferibles se proponen para el backlog sin bloquear el cierre, mientras se corrige lo necesario para la aceptación.

## Request
1. Corregir dentro del alcance lo necesario y proporcionado para cerrar la tarea; registrar mejoras independientes sin bloquear el cierre por ellas.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: distinguir correcciones necesarias de mejoras independientes | done | segment 1 |

## Exploration
La persona confirmó este repositorio y el alcance. `core/skills/plan-change/references/rules.md:21` ya exige corregir defectos relacionados dentro del alcance; `core/references/planner/planning.md:9` propone actualizar el backlog ante hallazgos separables, con autorización; `core/agents/planner.md:62` no devuelve por hallazgos menores y los registra en Notes. `core/references/planner/atascos.md:4` conserva seguridad, aceptación y verify. Falta expresar de forma general que una mejora genuinamente independiente y diferible no bloquea el cierre. `tests/planner-validation/backlog.test.mjs` y `scope-change.test.mjs` comprueban autorización y límites. Línea base: `node --test tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs` pasó 14/14; `./verify` no corrido durante exploración. Las pruebas son estáticas; sesión real pendiente. `README.md` y `docs/como-funciona.md` revisados: no se propone nuevo documento ni cambian flujos de interfaz.
Superficie: Cambia `core/references/planner/planning.md` y prueba nueva. Puede cambiar cómo el planner clasifica hallazgos y propone backlog; pruebas existentes, referencias del plan y `./verify` dependen de estas garantías. No tocar `core/agents/`, builder, permisos, tests existentes, backlog ni runtime.

## Evaluation
Precisar la guía existente evita duplicar procedimientos y conserva permisos. Riesgo: tratar erróneamente una falla o requisito como mejora diferible; la regla debe preservar explícitamente aceptación, seguridad, `verify` y alcance. Se omite diseño de pantallas por no haber interfaz. Prioridad Must sin cambios.

## Decisions already taken
- Resuelto: 2026-12-14 La persona aprobó corregir lo necesario para aceptación y proponer mejoras independientes sin bloquear, manteniendo los bloqueos y la autorización de backlog.
- Executor: builder, porque el cambio de instrucciones operativas no cuenta con una prueba preexistente específica y requiere regresión; contexto, dependencias y comprobaciones disponibles, sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md`, prueba nueva `tests/planner-validation/mejoras-separables.test.mjs`, `changes/mejoras-separables/`. No tocar builder, `core/agents/`, tests existentes, backlog, permisos, runtime, otros proyectos ni `verify`.

## Verification
`node --test tests/planner-validation/mejoras-separables.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs && ./verify` — focalizadas y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: distinguir correcciones de mejoras
Context: `core/references/planner/planning.md:9` propone actualizar el backlog; `core/skills/plan-change/references/rules.md:21` cubre defectos relacionados; `tests/planner-validation/backlog.test.mjs:35` comprueba autorización.
Edge cases: mejora independiente no necesaria para aceptación; defecto dentro de alcance; falla de aceptación o `verify`; seguridad; falta de autorización para editar backlog. No convertir un bloqueo real en mejora diferida.
Contracts to keep: corregir lo necesario y proporcionado en alcance; preservar aprobación y bloqueos vigentes, seguridad, aceptación y `verify`; backlog solo con autorización; no crear planes para mejoras automáticamente ni exigir registrarlas como condición de cierre.
Concrete example of the expected result: ante un defecto que rompe un A#, corregirlo antes del cierre; ante una mejora de presentación independiente y diferible, proponer su registro sin hacerla condición de cierre ni editar el backlog sin permiso.
Do not touch: instrucciones internas del builder, criterios, pruebas existentes y exclusiones de Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/mejoras-separables.test.mjs`.
WHEN aparece un hallazgo durante el trabajo THEN el planner distingue lo necesario para la aceptación de una mejora independiente diferible sin debilitar controles (A1).
Acceptance:
- A1: guía exige resolver lo necesario y proporcionado dentro del alcance; propone registrar mejoras realmente independientes y diferibles sin bloquear cierre ni editar backlog sin permiso; preserva bloqueos, aceptación, seguridad y `verify`. Check with `node --test tests/planner-validation/mejoras-separables.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/mejoras-separables.test.mjs`; esperado exit distinto de 0 después de crear la prueba en inglés y antes de cambiar la guía, por aserción de regla ausente, no por archivo inexistente ni idioma.
TODO:
- [ ] 1.1 Crear prueba inglesa de A1 sin modificar la guía; Check: `node --test tests/planner-validation/mejoras-separables.test.mjs`; expect exit distinto de 0 por regla ausente.
- [ ] 1.2 Precisar la distinción en la guía sin debilitar controles; Check: `node --test tests/planner-validation/mejoras-separables.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones existentes; Check: `node --test tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/mejoras-separables.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- 1.1: `node --test tests/planner-validation/mejoras-separables.test.mjs` antes del cambio — salida distinta de 0 por aserciones de regla A1 ausente con archivo de prueba válido en inglés.
- 1.2: `node --test tests/planner-validation/mejoras-separables.test.mjs` — pasó 3/3 tras precisar la distinción y sus controles en planning.md.
- 1.3: `node --test tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs` — pasó 14/14; autorizaciones, límites, aceptación y bloqueos existentes conservados.
- Segment verification: `node --test tests/planner-validation/mejoras-separables.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs` — pasó 17/17.
- Verification: `node --test tests/planner-validation/mejoras-separables.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/backlog.test.mjs && ./verify` — pasó 17/17 y `VERIFY OK`; Fingerprint: afde3c61000c.
- `./verify --cambios` — `VERIFY OK`, nivel=aceptacion.

## Notes
- Revisión: APPROVED. A1, alcance y bloqueos conservados; fingerprint de aceptación `afde3c61000c` confirmado. Las tres aserciones principales de la prueba final están ausentes en la guía previa (comprobación retrospectiva); no acredita sesión real.
- Checkpoint segmento 1: cambios en `core/references/planner/planning.md`, `tests/planner-validation/mejoras-separables.test.mjs` y el plan. La guía separa trabajo necesario de mejoras diferibles y mantiene bloqueos y autorización de backlog. Checks finales pasaron; no se tocaron Don Financio ni pruebas existentes; sin commit.
- Falla antes: `node --test tests/planner-validation/mejoras-separables.test.mjs` después de crear la prueba y antes de cambiar la guía; exit 1 por reglas A1 ausentes (aserciones de contenido), no por archivo inexistente ni idioma. En ese punto planning.md aún carecía de esas reglas.
- La primera ejecución de 1.2 reveló una expectativa de test que no coincidía con la redacción prevista («in the backlog»); ajustada la aserción y repetido el check, que pasó.
