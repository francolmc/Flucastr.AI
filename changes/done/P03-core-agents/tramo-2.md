# P03 — Tramo 2

## Steps
### Segment 2 — Story: aplicar Puerta 0 y reglas entre repositorios
Scope: `core/agents/planner.md`
Files: `core/agents/planner.md`
WHEN se clasifica un cambio THEN se consideran comprensión, riesgo y capacidad de retomar, y se aplican las reglas de repositorios sin modificar las seis condiciones (A1, A2).
Acceptance:
- A1: `planner.md` establece que más de un repositorio exige ruta completa con un solo plan en la raíz y que un cambio entendido en un único repo hijo sigue ruta corta allí solo si cumple las seis condiciones. Check: `rg -n 'more than one repo|varios repos' core/agents/planner.md`; espera salida 0 y revisión del texto.
- A2: `planner.md` contiene los tres criterios de Puerta 0, mantiene intactas las seis condiciones y mide como máximo 8192 bytes. Check: `wc -c core/agents/planner.md`; espera máximo 8192, y `git diff -- core/agents/planner.md`; revisión del texto.
- A3: la aceptación existente pasa. Check: `node --test tests/acceptance/*.test.mjs`; espera salida 0.
TODO:
- [x] Medir `core/agents/planner.md` antes de editar. Check: `wc -c core/agents/planner.md`; registrar bytes.
- [x] Añadir la regla de repositorios y Puerta 0 sin sustituir las seis condiciones. Check: `rg -n 'more than one repo|varios repos' core/agents/planner.md`; salida 0; revisar semántica y diff.
- [x] Verificar el tamaño. Check: `node --test tests/context-size/sizes.test.mjs`; salida 0.
- [x] Ejecutar aceptación, incluido `tests/acceptance/usage.test.mjs` (duración no verificada). Check: `node --test tests/acceptance/*.test.mjs`; salida 0.
Segment verification: `node --test tests/context-size/sizes.test.mjs tests/acceptance/*.test.mjs` — level 1; exit 0; covers A1, A2, A3 junto con la revisión de texto de A1 y A2.


## Evidence

$ wc -c core/agents/planner.md
7731 core/agents/planner.md (medición previa al cambio)
exit 0

$ rg -n 'more than one repo|varios repos' core/agents/planner.md
20:- Gate 0: assess understanding, risk, and whether work can be resumed safely. Changes involving more than one repo require the full path with one plan at the workspace root. In one child repo, use the short path only when the change is understood and all six conditions below hold.
exit 0

$ git diff -- core/agents/planner.md
@@ -17,6 +17,7 @@
 - Never decide “single repository or multi-repository workspace” yourself: ask during Exploration with closed options.
+- Gate 0: assess understanding, risk, and whether work can be resumed safely. Changes involving more than one repo require the full path with one plan at the workspace root. In one child repo, use the short path only when the change is understood and all six conditions below hold.
Las seis condiciones y sus umbrales permanecen intactos en el diff revisado.
exit 0

$ node --test tests/context-size/sizes.test.mjs
✔ tests/context-size/sizes.test.mjs
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ duration_ms 56.317822
exit 0

$ node --test tests/acceptance/*.test.mjs
✔ tests/acceptance/builder-contract.test.mjs (350.670873ms)
✔ tests/acceptance/kit-run.test.mjs (82544.41158ms)
✔ tests/acceptance/usage.test.mjs (4123.063708ms)
ℹ tests 3
ℹ pass 3
ℹ fail 0
ℹ duration_ms 82556.087741
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 7fdcb35127f0
VERIFY OK
exit 0

$ node --test tests/context-size/sizes.test.mjs tests/acceptance/*.test.mjs
✔ tests/acceptance/builder-contract.test.mjs (359.173419ms)
✔ tests/acceptance/kit-run.test.mjs (81841.08075ms)
✔ tests/acceptance/usage.test.mjs (4084.337023ms)
✔ tests/context-size/sizes.test.mjs (51.337412ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 81852.214904
exit 0

A1: corrida y revisión semántica
A1 corrida: $ rg -n 'more than one repo|varios repos' core/agents/planner.md
20:- Gate 0: assess understanding, risk, and whether work can be resumed safely. Changes involving more than one repo require the full path with one plan at the workspace root. In one child repo, use the short path only when the change is understood and all six conditions below hold.
exit 0

A1 revisión: $ git diff -- core/agents/planner.md
Diff revisado: la regla de más de un repo exige ruta completa y un plan en la raíz; un repo hijo conserva ruta corta solo si se entienden los cambios y se cumplen las seis condiciones. Las seis condiciones permanecen intactas.
exit 0

A3 corrida: $ node --test tests/acceptance/*.test.mjs
✔ tests/acceptance/builder-contract.test.mjs (333.165897ms)
✔ tests/acceptance/kit-run.test.mjs (82164.994705ms)
✔ tests/acceptance/usage.test.mjs (4092.048978ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 82176.053848
exit 0

## Notes
- Checkpoint segmento 2: `core/agents/planner.md` actualizado con Gate 0 y reglas de repositorios. Diff conserva intactas las seis condiciones; tamaño final 8013 bytes. A1, A2 y A3 revisados. `./verify` pasó (Fingerprint: 7fdcb35127f0); verificación del segmento pasó.
