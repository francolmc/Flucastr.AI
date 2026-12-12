---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/propuesta-ruta-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 394cf697a6a21251
memoria: 1
---
# Proponer una ruta para el backlog ausente

## Goal
Cuando no haya backlog acordado, el planner propone una ruta concreta para crearlo sin imponerla ni crear archivos sin autorización.

## Request
1. Proponer la creación del backlog y la ruta del archivo, que puede ser `TODO.md` en la raíz.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: creación, ruta sugerida y autorización | done | segment 1 |

## Exploration
Repositorio único confirmado; `TODO.md` es el backlog acordado aquí. `core/references/planner/planning.md` ya exige proponer creación y esperar autorización, pero no especifica una ruta; `tests/planner-validation/backlog.test.mjs` protege ese contrato. Línea base: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`, 12/12. No se ejecutó `./verify`. Búsqueda en core, docs, tests y README: no se hallaron otros consumidores relevantes del comportamiento de creación ausente. Instalación y sesión real no verificadas.
Superficie: Cambia `core/references/planner/planning.md` y su prueba; Puede cambiar la propuesta del planner en proyectos sin backlog; No tocar instaladores, backlogs de proyectos, otras pruebas ni builder.

## Evaluation
Se amplía la regla existente en lugar de imponer formato o automatizar la creación; una prueba estática protege las instrucciones, pero no demuestra una sesión real.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, porque cambia comportamiento operativo y su prueba; requisitos, contexto y comprobaciones están disponibles, sin credenciales ni producción.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs` y registros de este cambio. No instalar, ejecutar sesiones externas, modificar `TODO.md` ni debilitar pruebas existentes.

## Verification
`node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify`

## Steps
### Segment 1 — Story: sugerir ubicación del backlog ausente
Context: `core/references/planner/planning.md:9` contiene la regla y `tests/planner-validation/backlog.test.mjs:15` comprueba sus salvaguardas.
Edge cases: existe backlog acordado; el proyecto sugiere otra ubicación; la persona rechaza la creación.
Contracts to keep: sin nombre ni formato universal; no crear ni migrar sin permiso; respetar un backlog acordado y los conflictos existentes.
Concrete example of the expected result: sin backlog ni ubicación preferible, proponer crear `TODO.md` en la raíz y esperar decisión; si hay una ruta más adecuada, proponerla.
Do not touch: `TODO.md`, instaladores, otras pruebas y proyectos externos.
Dependencies: ninguna externa; Node y `./verify` del repositorio ejecutan las comprobaciones.
Paths likely to change: las rutas de producto permanecen en su ubicación; la prueba lee directamente la referencia.
Files: `core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`.
WHEN no hay backlog acordado THEN el planner propone crearlo indicando una ruta concreta, con `TODO.md` en la raíz como sugerencia por defecto adaptable, y espera autorización (A1).
Acceptance:
- A1: la referencia y regresión cubren ruta concreta, alternativa contextual y permiso, preservando salvaguardas; check with `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
TODO:
- [x] 1.1 Añadir regresión A1 sin debilitar las existentes; después de añadirla y antes de editar la referencia, check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit distinto de 0 por la nueva regresión; registrar salida (D-03).
- [x] 1.2 Actualizar la referencia para A1; check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence
$ node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs
A1: 13/13 (confirmado por kit-check).
exit 0

- 1.1: `node --test tests/planner-validation/backlog.test.mjs` tras añadir la regresión: el test nuevo `planner suggests a concrete adaptable path for a missing backlog` falla por ausencia de ruta concreta; las 7 pruebas preexistentes pasan (7/8 total; exit 1), fallo esperado antes de cambiar la referencia.
- 1.2: `node --test tests/planner-validation/backlog.test.mjs` tras actualizar la referencia: 8/8 pasan (exit 0).
- Segment verification: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`: 13/13 pasan (exit 0).
- Verification: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify`: pasa; `Fingerprint: d7a6609a9898`.

## Notes
- Revisión final APPROVED: A1 y Scope revisados; kit-check pasa A1, aceptación vigente Fingerprint d7a6609a9898. kit-scope avisa de `TODO.md`, excluido expresamente; sin errores. kit-close exit 3 por pasos no verificables automáticamente; fallo previo y resultados revisados en Evidence. D-03 aclara secuencia sin cambiar A1.
- Pausa: `git status --short` solo muestra `?? changes/propuesta-ruta-backlog/`; `git diff --stat` vacío; ningún archivo de producto editado. La línea base del test anterior pasó 7/7; falta demostrar el fallo tras añadir la regresión (D-03).
- Pausa antes de iniciar: `node --test tests/planner-validation/backlog.test.mjs` pasó (7/7; exit 0), aunque A1 declara `Falla antes` con resultado esperado distinto de 0. No existe evidencia previa de ese fallo en Notes; no se editaron archivos de producto. `kit-nota blocked` anotó el bloqueo. Reanudar tras resolver la discrepancia del prerequisito de prueba fallida.
- Reanudación D-03: se agregó la prueba de ruta concreta adaptable; ejecutada antes de cambiar la referencia, falló solo la nueva aserción; las pruebas preexistentes pasaron 7/7. Salida registrada en Evidence, paso 1.1 satisfecho.
- Punto de control del tramo 1: cambiados `tests/planner-validation/backlog.test.mjs` y `core/references/planner/planning.md`; regresión verde tras ajuste; prueba de segmento 13/13 y `./verify` completos aprobados (Fingerprint `d7a6609a9898`). Sin commits/push.
