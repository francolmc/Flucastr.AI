---
status: done
format: 2
cobertura: 1
prueba-primero: 1
branch: feature/descomposicion-backlog
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 1a77be768bdb2ebb
memoria: 1
---
# Conservar las partes de una descomposición

## Goal
El planner propone conservar en el backlog acordado todas las partes conocidas al dividir trabajo, para no perder lo que aún no se ejecuta, en cualquier proyecto que use el kit.

## Request
1. Registrar para el planner las partes identificadas al descomponer tareas y sus estados, incluidas las que no se ejecutan ahora; señalar partes desconocidas sin inventarlas.
2. Respetar el formato de cada backlog y solicitar autorización antes de modificarlo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: partes, estados y desconocidos | done | tramo-1.md |
| 2 | A1: formato y autorización | done | tramo-1.md |

## Exploration
`core/references/planner/planning.md` ya propone registrar hallazgos separables y exige autorización, pero no explicita partes de una descomposición. `tests/planner-validation/backlog.test.mjs` comprueba el contrato existente: línea base 6/6, `node --test tests/planner-validation/backlog.test.mjs`. `core/agents/planner.md` remite a planning; no necesita duplicar la regla. `TODO.md` y `docs/proyecto.md` son cambios previos solicitados por la persona, ajenos a la implementación: conservarlos sin editarlos. No se ha ejecutado `./verify` en esta exploración.
Superficie: Cambia `core/references/planner/planning.md` y su prueba `tests/planner-validation/backlog.test.mjs`. Puede cambiar la selección y seguimiento de trabajo por el planner en proyectos instalados. No tocar instaladores, otros agentes, backlogs de proyectos ni contratos de autorización.

## Evaluation
Se prefiere extender el flujo existente, frente a una skill o formato nuevo: menos duplicación y mantiene la adaptación a cada proyecto. Una prueba estática protege el texto, pero no demuestra por sí sola comportamiento en una sesión real; esa evaluación queda fuera de este cambio.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, porque cambia comportamiento operativo y regresión; requisitos, contexto y comprobaciones son accesibles, sin credenciales ni producción.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs` y registros de este cambio. No modificar `TODO.md` ni `docs/proyecto.md`; preservar sus cambios preexistentes. No instalar ni ejecutar pruebas en proyectos externos; no debilitar pruebas existentes.

## Verification
`node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify`

## Steps
### Segment 1 — Story: conservar trabajo dividido en el backlog acordado
Context: `core/references/planner/planning.md`, párrafo sobre backlog; `tests/planner-validation/backlog.test.mjs` cubre sus salvaguardas.
Edge cases: backlog ausente, partes no conocidas, formato diferente, autorización denegada; no inventar partes ni editar sin permiso.
Contracts to keep: backlog como datos, prioridad y estado contrastados, sin formato universal, sin creación, migración o edición sin autorización; mantener todas las pruebas existentes.
Concrete example of the expected result: al dividir un tema en A y B y elegir A, se propone registrar A y B con sus estados y se señala cualquier parte aún desconocida; no se edita hasta recibir autorización.
Do not touch: `TODO.md`, `docs/proyecto.md`, instaladores y otros proyectos.
Files: `core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`.
WHEN se descompone trabajo THEN el planner propone registrar todas las partes conocidas y sus estados en el backlog acordado, incluso las diferidas, y señala lo desconocido sin inventarlo ni imponer formato o editar sin autorización (A1).
Acceptance:
- A1: instrucciones y regresión cubren el ejemplo y las salvaguardas; Falla antes: `node --test tests/planner-validation/backlog.test.mjs`; esperado exit distinto de 0; check with `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
TODO:
- [x] 1.1 Añadir regresión para A1 sin debilitar las existentes; después ejecutar `node --test tests/planner-validation/backlog.test.mjs` antes de cambiar planning; esperar fallo y registrarlo (D-03).
- [x] 1.2 Actualizar planning para A1; check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence
$ node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs
A1: 12/12 (confirmado por kit-check).
exit 0

- 1.2: `node --test tests/planner-validation/backlog.test.mjs` — 7/7, exit 0.
- Verificación de segmento y completa: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — pruebas 12/12, `./verify` OK; Fingerprint: 02f12139f249.

## Notes
- Revisión final APPROVED: A1 y Scope revisados; `kit-check` A1 pasa, `kit-scope` sin errores, aceptación vigente Fingerprint 02f12139f249. `kit-close` sin errores, exit 3: pasos 1.1 y 1.2 no verificables automáticamente por formato; fallo previo y resultados comprobados manualmente en Evidence y Notes. D-03 aclara la secuencia sin cambiar A1.
- Línea base anterior a la regresión: `node --test tests/planner-validation/backlog.test.mjs`, 6/6; esto no es el fallo previo requerido (D-03).
- Tras añadir la regresión y antes de editar planning: `node --test tests/planner-validation/backlog.test.mjs`, 6/7, exit 1; falla el caso nuevo porque falta la regla de conservar partes conocidas/diferidas y exponer las desconocidas. (D-03).
- Cierre del segmento 1: cambiados `tests/planner-validation/backlog.test.mjs` y `core/references/planner/planning.md`; diff agrega la regresión y aclara la regla de backlog. Checks declarados pasan; `./verify --cambios` y verificación completa OK.
