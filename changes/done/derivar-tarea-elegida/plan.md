---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/derivar-tarea-elegida
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: d9ef1b9b665e3381
memoria: 1
---
# Derivar solo el trabajo elegido

## Goal
B02.4 — Llevar a planificación el trabajo elegido conservando códigos y alcance, sin crear automáticamente planes de otras partes ni impedir agrupar las elegidas.

## Request
1. Derivar la tarea elegida a planificación conservando su código y alcance, sin generar planes para las demás; preparación del plan corresponde a B05, conforme D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: derivación del trabajo elegido, trazabilidad y partes no elegidas | done | segment 1 |

## Exploration
La persona eligió este repositorio y aprobó D-01 y D-02; Don Financio permanece diferido. `core/references/planner/planning.md:9` conserva códigos, nombres y alcance y no exige plan separado para cada subelemento; aún no explicita planificar solo trabajo elegido sin crear automáticamente planes de los demás. `changes/done/descomposicion-backlog/plan.md` conserva partes sin imponer planes anticipados. Pruebas vecinas `tests/planner-validation/backlog.test.mjs` y `reglas-subelementos.test.mjs`: línea base 15/15. `./verify` no corrió al explorar; sesión real no comprobada.
Superficie: Cambia `core/references/planner/planning.md` y prueba nueva. Puede afectar selección y descomposición del planner. No tocar `core/agents/planner.md`, skills, runtime, pruebas existentes, backlog, otros proyectos ni `verify`.

## Evaluation
Una precisión en la referencia actual evita planes anticipados sin imponer documentos o fragmentar artificialmente. Varios elementos pueden elegirse juntos si son parte del mismo trabajo acordado. Riesgo alto por instrucciones operativas; prueba textual no acredita sesión real. Sin UI ni acceso a Don Financio.

## Decisions already taken
- D-01, D-02
- Executor: builder; instrucciones operativas y regresión necesitan plan y revisión. Dependencias locales; no requiere credenciales ni producción.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/derivar-tarea-elegida.test.mjs`, `changes/derivar-tarea-elegida/`. No tocar `TODO.md`, `core/agents/planner.md`, skills, runtime, pruebas existentes, otros proyectos ni `verify`. No redefinir el procedimiento de B05 ni el formato del backlog.

## Verification
`node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs && ./verify` — regresión focalizada y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: llevar a planificación el trabajo elegido
Context: `core/references/planner/planning.md:9` identifica códigos y alcance, y conserva partes diferidas; B05 prepara el plan. Crear prueba nueva separada de pruebas existentes.
Edge cases: elegir una tarea o varias partes relacionadas; partes diferidas; tareas no elegidas sin plan; alcance incierto; backlog sin autorización para editar; cambio de resultado que necesita nuevo acuerdo. No inventar aceptación ni excluir partes del trabajo que la persona eligió.
Contracts to keep: no generar planes automáticamente para trabajo no elegido, no imponer plan por cada parte ni prohibir agrupar partes elegidas; conservar códigos y alcance acordados, requisitos de aprobación, permisos y estados; preparación detallada sigue en B05.
Concrete example of the expected result: elegir A y B relacionadas de un tema con C pendiente: llevar A y B a un plan con sus códigos y alcance, sin crear plan de C ni quitarlo del backlog.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/derivar-tarea-elegida.test.mjs`.
WHEN se acuerda trabajo de backlog THEN el planner deriva a planificación lo elegido con códigos y alcance sin generar planes para lo restante (A1).
Acceptance:
- A1: la guía indica llevar a planificación el trabajo elegido conservando sus códigos y alcance, sin generar automáticamente planes para lo no elegido; permite agrupar partes elegidas y mantiene visibles las demás; no cambia permisos de backlog ni preparación del plan. Check with `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs`; esperado exit distinto de 0 tras crear prueba en inglés y antes de editar guía, por aserción de regla ausente (no archivo inexistente o idioma).
TODO:
- [x] 1.1 Crear prueba en inglés `tests/planner-validation/derivar-tarea-elegida.test.mjs`; Check: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs`; expect exit distinto de 0 por aserción de regla ausente.
- [x] 1.2 Incorporar derivación en `core/references/planner/planning.md`; Check: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs`; expect exit 0.
- [x] 1.3 Comprobar reglas de backlog y subelementos sin editarlas; Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs` — level 1; exit 0; covers A1.

## Evidence

$ node --test tests/planner-validation/derivar-tarea-elegida.test.mjs
exit 1 (antes del cambio, aserciones en inglés sobre reglas ausentes)

$ node --test tests/planner-validation/derivar-tarea-elegida.test.mjs
exit 0

$ node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs
exit 0

$ node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs
exit 0
A1: 18/18; D-01, D-02.

- 1.1 (English-first regression): `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs` before editing the guide — exit 1; failed by assertions because selected-work derivation rules were absent in the existing English guide (not due to missing file or language). This confirms the expected pre-change failure.
- 1.2: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs` — exit 0; 3/3 tests passed against the English guide.
- 1.3: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs` — exit 0; 15/15 tests passed.
- Segment 1 / A1: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs` — exit 0; 18/18 tests passed.
- In-progress change verification: `./verify --cambios` — exit 0 (`VERIFY OK`).
- Declared final Verification (before review correction): `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs && ./verify` — exit 0; 18/18 tests passed and `VERIFY OK` (40-step verification).
- Review correction: replaced project-specific `B05` wording with the generic existing plan-preparation procedure in the guide and updated the new regression to assert that generic rule; A1 and existing tests were preserved.
- Review-corrected segment check: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs` — exit 0; 18/18 tests passed.
- Review-corrected in-progress verification: `./verify --cambios` — exit 0 (`VERIFY OK`, fingerprint `5eb64b63c248`).
- Review-corrected declared final Verification: `node --test tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/backlog.test.mjs tests/planner-validation/reglas-subelementos.test.mjs && ./verify` — exit 0; 18/18 tests passed and `VERIFY OK` (40-step verification, fingerprint `5eb64b63c248`).

## Notes
- Revisión APPROVED tras devolución: A1 y alcance comprobados; `kit-verificado` confirma aceptación 5eb64b63c248. La prueba textual no acredita aplicación en sesión real.
- Devuelto: defecto — tramo 1 — corregido: la guía general remite ahora al procedimiento existente de preparación del plan sin mencionar el código local; la prueba nueva comprueba la regla genérica. A1 y pruebas existentes se preservaron. No se accedió a Don Financio.
