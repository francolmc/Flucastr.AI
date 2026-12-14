---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/acordar-comprobacion
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: a3b5e76042062efd
memoria: 1
---
# Acordar comprobación y evidencia de cierre

## Goal
B02.3 — Al acordar la tarea elegida, precisar qué se comprobará y qué resultado demostrará su cierre, conservando las garantías de verificación existentes.

## Request
1. Acordar cómo comprobar la tarea elegida y qué evidencia muestra que está terminada, conforme a D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: acuerdo de comprobación y evidencia de cierre | done | segment 1 |

## Exploration
La persona eligió este repositorio, aprobó D-01 y D-02 y dejó Don Financio para después. `core/references/planner/planning.md:9` acuerda resultado, límites y prioridad; `:12` elige pruebas reales, registra resultados y no confunde focalizadas con aceptación. `core/contracts/verification.md:5` define capacidades y huellas; `core/skills/plan-change/references/verification.md:3` fija niveles. Falta explicitar el acuerdo con la persona sobre qué comprobar y qué resultado constituye evidencia de cierre al elegir tarea. `tests/planner-validation/verification-selection.test.mjs` y `elegir-trabajo-backlog.test.mjs` cubren reglas vecinas: línea base 7/7; `./verify` no corrió en exploración. No se acreditó sesión real.
Superficie: Cambia `core/references/planner/planning.md` y prueba nueva. Puede cambiar la conversación para elegir tareas, no los contratos de pruebas o puertas. No tocar `core/agents/planner.md`, skills, contratos, runtime, pruebas existentes, backlog, otros proyectos ni `verify`.

## Evaluation
Complementar el acuerdo ya existente evita introducir una ceremonia o modificar mecanismos de verificación. Reutilizar información clara y plantear lo desconocido sin duplicar preguntas; una comprobación inexistente o no disponible nunca acredita cierre. Riesgo alto por instrucciones operativas; prueba textual no demuestra aplicación en sesión real. UI y Don Financio no aplican.

## Decisions already taken
- D-01, D-02
- Executor: builder; requiere verificación y revisión de instrucciones operativas. Dependencias locales, sin credenciales ni producción.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/acordar-comprobacion.test.mjs`, `changes/acordar-comprobacion/`. No tocar `TODO.md`, `core/agents/planner.md`, skills, contratos, runtime, pruebas existentes, otros proyectos ni `verify`. No crear formatos o documentos obligatorios, cambiar niveles ni implementar B02.4.

## Verification
`node --test tests/planner-validation/acordar-comprobacion.test.mjs tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs && ./verify` — regresión focalizada y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: acordar cómo demostrar el cierre
Context: `core/references/planner/planning.md:9` acuerda tarea y `:12` selecciona pruebas según riesgo. `core/contracts/verification.md:5` preserva niveles y huella; la prueba nueva es separada de las existentes.
Edge cases: persona ya acordó comprobación y resultado; falta uno de ellos; comando inexistente o no disponible; prueba focalizada verde sin aceptación completa; evidencia previa con huella caducada; tarea manual con evidencia observable y controles requeridos. No inventar resultados ni hacer preguntas redundantes.
Contracts to keep: usar comandos existentes cuando corresponda, distinguir no disponible de aprobado, conservar niveles, huellas y verificación final; no exigir nuevo formato ni sustituir verificación automatizada obligatoria por evidencia manual.
Concrete example of the expected result: al elegir una tarea, acordar test existente y resultado esperado; si la persona ya acordó ambos, reutilizarlos. Si el comando no está disponible, indicarlo pendiente y no declarar el cierre.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/acordar-comprobacion.test.mjs`.
WHEN se acuerda una tarea THEN el planner acuerda qué comprobar y qué evidencia demostrará su cierre, sin debilitar verificación ni repetir acuerdos (A1).
Acceptance:
- A1: la guía indica acordar con la persona qué comprobar y qué resultado es evidencia de cierre, reutilizar acuerdos y comandos existentes cuando correspondan y aclarar lo que falte; señalar comprobaciones no disponibles como pendientes, no acreditarlas como aprobadas, y conservar verificación final y niveles. Check with `node --test tests/planner-validation/acordar-comprobacion.test.mjs tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/acordar-comprobacion.test.mjs`; esperado exit distinto de 0 tras crear prueba en inglés y antes de editar guía, con aserción de regla ausente (no por archivo inexistente o idioma).
TODO:
- [x] 1.1 Crear prueba en inglés `tests/planner-validation/acordar-comprobacion.test.mjs`; Check: `node --test tests/planner-validation/acordar-comprobacion.test.mjs`; expect exit distinto de 0 por aserción de regla ausente.
- [x] 1.2 Incorporar acuerdo de comprobación en `core/references/planner/planning.md`; Check: `node --test tests/planner-validation/acordar-comprobacion.test.mjs`; expect exit 0.
- [x] 1.3 Verificar reglas vecinas sin editar pruebas existentes; Check: `node --test tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/acordar-comprobacion.test.mjs tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs` — level 1; exit 0; covers A1.

## Evidence

$ node --test tests/planner-validation/acordar-comprobacion.test.mjs
exit 1 (antes del cambio, aserciones en inglés sobre reglas ausentes)

$ node --test tests/planner-validation/acordar-comprobacion.test.mjs
exit 0

$ node --test tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs
exit 0

$ node --test tests/planner-validation/acordar-comprobacion.test.mjs tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs
exit 0
A1: 11/11; D-01, D-02.

- Step 1.1 — Baseline test created in English against the English planner guide. `node --test tests/planner-validation/acordar-comprobacion.test.mjs` before guide change: exit 1; failures were assertions for the absent agreement/unavailable-check/levels rules (not missing file or language). This is the required red-first evidence.
- Step 1.2 — `node --test tests/planner-validation/acordar-comprobacion.test.mjs`: exit 0 (4 tests passed).
- Step 1.3 — `node --test tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs`: exit 0 (7 tests passed).
- A1 / segment verification — `node --test tests/planner-validation/acordar-comprobacion.test.mjs tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs`: exit 0 (11 tests passed).
- Change check — `./verify --cambios`: exit 0 (`VERIFY OK`, fingerprint `45d5352c3208`).
- Final Verification exactly as declared — `node --test tests/planner-validation/acordar-comprobacion.test.mjs tests/planner-validation/verification-selection.test.mjs tests/planner-validation/elegir-trabajo-backlog.test.mjs && ./verify`: exit 0; tests 11/11 pass and `VERIFY OK` (fingerprint `45d5352c3208`).

## Notes
- Revisión APPROVED: A1 y alcance comprobados; `kit-verificado` confirma aceptación 45d5352c3208. La prueba textual no acredita aplicación en sesión real.
