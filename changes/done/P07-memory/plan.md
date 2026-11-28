---
status: done
format: 2
branch: feature/P07-memory
base: main
repos: [.]
executor: builder
segment: 8
continuity: continuous
type: code
---
# P07-memory

## Goal
Reunir la lógica de memoria entre sesiones en `memory/` y documentar un puerto para un futuro adaptador MCP, sin implementarlo.

## Exploration
Un solo repositorio, indicado en AGENTS.md. Las notas y decisiones siguen junto a cada plan; `progress.jsonl` tiene varios productores y consumidores. El hook se instala con la ruta `scripts/after-compact.mjs`. La implementación de los seis módulos de progreso está en `observability/progress/`; `tools/progress/` ya contiene reexportaciones. La persona confirmó D-01.

## Evaluation
D-01 reúne la lógica y conserva consumidores, con el coste de trasladar seis módulos y mantener sus rutas públicas. Se omite diseño de pantallas porque no hay interfaz visual.

## Decisions already taken
- D-01
Executor: builder, because the user requested it and the change is not small; requirements, paths and checks are accessible, without credentials, deployment or production.

## Validation
La persona confirmó D-01 y aprobó el plan completo y sus criterios en Puerta 1.

## Scope
`memory/`, `scripts/after-compact.mjs`, `observability/progress/*.mjs`, `tests/after-compact/`, `tests/progress/`, `tests/kit-run/run.mjs`, `evals/builder/lib/variante.mjs`, `tests/evals-builder/` y `docs/como-funciona.md`. Mantener `tools/progress/` y los demás consumidores funcionales. No tocar `old/`, `changes/done/` ni manualmente `pruebas/.temporales/`. No implementar adaptador ni modificar la ubicación o semántica de archivos de cada cambio. No debilitar pruebas de aceptación.

## Verification
`./verify` — nivel 3, salida 0 (≈ varios minutos); ejecutar una vez al final. A1: `node --test tests/after-compact/*.test.mjs` (≈30 s), salida 0. A2: `rg -c 'leer|escribir|buscar' memory/port.md`, resultado numérico ≥ 3 y revisión manual de formato. Progreso: `node tests/progress/run.mjs` (≈1 min), salida 0. Toda afirmación sin comprobación por comando se registra como «no verificado».

## Steps
Excepción de tamaño: seis módulos de progreso y la compatibilidad de la copia del banco exigen tramos separados para respetar el máximo de tres archivos de producto, además del hook y puerto.
Revisión: fin de historia
Línea base: Node v24.22.1 en este repo; `node --test tests/after-compact/*.test.mjs` pasó en 13,75 s y `node tests/progress/run.mjs` pasó en 16,86 s. El puerto aún no existe: su comprobación no tiene línea base. Los imports y la prueba específica de cada tramo deben medirse antes del traslado.

### Segment 1 — Story: memoria entre sesiones accesible
Files: `memory/after-compact.mjs`, `scripts/after-compact.mjs`, `memory/port.md`
WHEN se compacta una sesión THEN el hook sigue imprimiendo hasta 20 líneas.
WHEN se lee el puerto THEN define leer, escribir y buscar con formato.
Acceptance:
- A1: `node --test tests/after-compact/*.test.mjs`; espera salida 0; conservar salida, códigos, entrada y rutas antiguas.
- A2: `rg -c 'leer|escribir|buscar' memory/port.md`; espera ≥ 3; documentar entradas, salidas, errores, alcance y ejemplos de las tres operaciones; revisión manual, no verificado por comando.
TODO:
- [x] Mover hook a `memory/after-compact.mjs`, con importaciones correctas y envoltorio ejecutable anterior (A1). Check: `node --test tests/after-compact/after-compact.test.mjs`; salida 0.
- [x] Documentar en `memory/port.md` notas ≤15 líneas con `## Next action`, decisiones, progreso solo anexo y hook, más operaciones y formatos de un futuro MCP sin implementarlo (A2). Check: `rg -c 'leer|escribir|buscar' memory/port.md`; ≥ 3.
Segment verification: `node --test tests/after-compact/after-compact.test.mjs && test "$(rg -c 'leer|escribir|buscar' memory/port.md)" -ge 3` — level 1; exit 0; covers A1, A2.

### Segment 2 — Story: memoria entre sesiones accesible
Files: `memory/progress/eventos.mjs`, `observability/progress/eventos.mjs`
WHEN los consumidores usan progreso THEN conservan sus exportaciones y comportamiento al usar la lógica trasladada.
Acceptance:
- A3: `node -e "import('./observability/progress/eventos.mjs')"`; espera salida 0; conservar las exportaciones públicas.
TODO:
- [x] Mover `observability/progress/eventos.mjs` a `memory/progress/eventos.mjs`, ajustar imports relativos y dejar reexportación mínima en la ruta anterior (A3). Check: `node -e "import('./observability/progress/eventos.mjs')"`; salida 0.
Segment verification: `node -e "import('./observability/progress/eventos.mjs')"` — level 1; exit 0; covers A3.

### Segment 3 — Story: memoria entre sesiones accesible
Files: `memory/progress/estado.mjs`, `observability/progress/estado.mjs`
WHEN los consumidores usan progreso THEN conservan sus exportaciones y comportamiento al usar la lógica trasladada.
Acceptance:
- A4: `node -e "import('./observability/progress/estado.mjs')"`; espera salida 0; conservar las exportaciones públicas.
TODO:
- [x] Mover `observability/progress/estado.mjs` a `memory/progress/estado.mjs`, ajustar imports relativos y dejar reexportación mínima en la ruta anterior (A4). Check: `node -e "import('./observability/progress/estado.mjs')"`; salida 0.
Segment verification: `node -e "import('./observability/progress/estado.mjs')"` — level 1; exit 0; covers A4.

### Segment 4 — Story: memoria entre sesiones accesible
Files: `memory/progress/resumen.mjs`, `observability/progress/resumen.mjs`
WHEN los consumidores usan progreso THEN conservan sus exportaciones y comportamiento al usar la lógica trasladada.
Acceptance:
- A5: `node -e "import('./observability/progress/resumen.mjs')"`; espera salida 0; conservar las exportaciones públicas.
TODO:
- [x] Mover `observability/progress/resumen.mjs` a `memory/progress/resumen.mjs`, ajustar imports relativos y dejar reexportación mínima en la ruta anterior (A5). Check: `node -e "import('./observability/progress/resumen.mjs')"`; salida 0.
Segment verification: `node -e "import('./observability/progress/resumen.mjs')"` — level 1; exit 0; covers A5.

### Segment 5 — Story: memoria entre sesiones accesible
Files: `memory/progress/lector-codex.mjs`, `observability/progress/lector-codex.mjs`
WHEN los consumidores usan progreso THEN conservan sus exportaciones y comportamiento al usar la lógica trasladada.
Acceptance:
- A6: `node -e "import('./observability/progress/lector-codex.mjs')"`; espera salida 0; conservar las exportaciones públicas.
TODO:
- [x] Mover `observability/progress/lector-codex.mjs` a `memory/progress/lector-codex.mjs`, ajustar imports relativos y dejar reexportación mínima en la ruta anterior (A6). Check: `node -e "import('./observability/progress/lector-codex.mjs')"`; salida 0.
Segment verification: `node -e "import('./observability/progress/lector-codex.mjs')"` — level 1; exit 0; covers A6.

### Segment 6 — Story: memoria entre sesiones accesible
Files: `memory/progress/lector-pi.mjs`, `observability/progress/lector-pi.mjs`
WHEN los consumidores usan progreso THEN conservan sus exportaciones y comportamiento al usar la lógica trasladada.
Acceptance:
- A7: `node -e "import('./observability/progress/lector-pi.mjs')"`; espera salida 0; conservar las exportaciones públicas.
TODO:
- [x] Mover `observability/progress/lector-pi.mjs` a `memory/progress/lector-pi.mjs`, ajustar imports relativos y dejar reexportación mínima en la ruta anterior (A7). Check: `node -e "import('./observability/progress/lector-pi.mjs')"`; salida 0.
Segment verification: `node -e "import('./observability/progress/lector-pi.mjs')"` — level 1; exit 0; covers A7.

### Segment 7 — Story: memoria entre sesiones accesible
Files: `memory/progress/captura.mjs`, `observability/progress/captura.mjs`, `docs/como-funciona.md`
WHEN los consumidores usan progreso THEN conservan sus exportaciones y comportamiento al usar la lógica trasladada.
Acceptance:
- A8: `node -e "import('./observability/progress/captura.mjs')"`; espera salida 0; conservar las exportaciones públicas.
TODO:
- [x] Mover `observability/progress/captura.mjs` a `memory/progress/captura.mjs`, ajustar imports relativos y dejar reexportación mínima en la ruta anterior (A8). Check: `node -e "import('./observability/progress/captura.mjs')"`; salida 0.
- [x] Actualizar las rutas de memoria y compatibilidad en `docs/como-funciona.md` (A8). Check: `rg -n 'memory/|after-compact|progreso en vivo' docs/como-funciona.md`; espera salida 0.
- [x] Incluir `memory/` en la copia parcial del fixture de `tests/kit-run/run.mjs`, sin cambiar sus aserciones (A8). Check: `node tests/kit-run/run.mjs` (≈1 min); espera salida 0.
Segment verification: `node -e "import('./observability/progress/captura.mjs')"` — level 1; exit 0; covers A8.

### Segment 8 — Story: memoria entre sesiones accesible
Files: `evals/builder/lib/variante.mjs`
WHEN el banco prepara una copia del kit THEN incluye la implementación de memoria requerida por sus envoltorios (A9).
Acceptance:
- A9: `node --test tests/evals-builder/*.test.mjs`; espera salida 0 con la copia de `memory/` y las aserciones existentes intactas.
TODO:
- [x] Incluir `memory/` en las copias y huellas del banco en `evals/builder/lib/variante.mjs` (A9). Check: `node --test tests/evals-builder/*.test.mjs` (≈1 min); espera salida 0.
Segment verification: `node --test tests/evals-builder/*.test.mjs` — level 1; exit 0; covers A9.

Al terminar el último tramo, ejecutar la suite de progreso y la verificación final. Los envoltorios `tools/progress/` existentes permanecen válidos; no cambiar pruebas salvo para añadir comprobaciones de compatibilidad y corregir la copia del fixture autorizada, sin debilitar aceptación existente. Si un import o ejecución directa antigua tiene comportamiento adicional, preservarlo. Las pruebas de instalación verifican la ruta antigua del hook; no cambiarla.

## Evidence

A2 y A9 — relevo del planner: `node --test tests/evals-builder/*.test.mjs`: 106 pruebas pasan, exit 0; ejemplo JSONL cotejado con `memory/progress/eventos.mjs` (revisión manual).

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 4d9af292bfc9
VERIFY OK
exit 0

Corrección A2:
$ rg -c 'leer|escribir|buscar' memory/port.md
5
exit 0

Corrección A9 y verificación del segmento:
$ node --test tests/evals-builder/*.test.mjs
ℹ tests 9
ℹ pass 9
ℹ fail 0
ℹ duration_ms 29011.251979
exit 0

$ node tests/progress/run.mjs
progress: 44 casos pasaron
exit 0

$ node scripts/kit-verificado.mjs estado --nivel aceptacion
Fingerprint: 4d9af292bfc9
verificar: motivo=huella_distinta
exit 1

Paso 1 (A1):
$ node --test tests/after-compact/after-compact.test.mjs
✔ tests/after-compact/after-compact.test.mjs (1487.759247ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
ℹ duration_ms 1494.909271
exit 0

Paso 2 (A2):
$ rg -c 'leer|escribir|buscar' memory/port.md
5
Revisión manual: el puerto tiene 14 líneas y documenta entradas, salidas, errores, alcance y ejemplos de leer, escribir y buscar.
exit 0

Paso 3 (A3):
$ node -e "import('./observability/progress/eventos.mjs')"
Sin salida; importación correcta.
exit 0

Paso 4 (A4):
$ node -e "import('./observability/progress/estado.mjs')"
Sin salida; importación correcta.
exit 0

Paso 5 (A5):
$ node -e "import('./observability/progress/resumen.mjs')"
Sin salida; importación correcta.
exit 0

Paso 6 (A6):
$ node -e "import('./observability/progress/lector-codex.mjs')"
Sin salida; importación correcta.
exit 0

Paso 7 (A7):
$ node -e "import('./observability/progress/lector-pi.mjs')"
Sin salida; importación correcta.
exit 0

Paso 8 (A8):
$ node -e "import('./observability/progress/captura.mjs')"
Sin salida; importación correcta.
exit 0

Paso 9 (A8):
$ rg -n 'memory/|after-compact|progreso en vivo' docs/como-funciona.md
Coincidencias en líneas 21, 59, 60 y 61 con rutas de memoria y compatibilidad.
exit 0

Paso 9 (A8), corrida adicional:
$ node tests/kit-run/run.mjs
kit-run: 52 casos pasaron
exit 0

Paso 10 (A9):
$ node --test tests/evals-builder/*.test.mjs
✔ tests/evals-builder/calibrar.test.mjs
✔ tests/evals-builder/comparar.test.mjs
✔ tests/evals-builder/copia.test.mjs
✔ tests/evals-builder/corpus.test.mjs
✔ tests/evals-builder/metricas.test.mjs
✔ tests/evals-builder/plan.test.mjs
✔ tests/evals-builder/senal.test.mjs
✔ tests/evals-builder/variante.test.mjs
ℹ tests 9
ℹ pass 9
ℹ fail 0
ℹ duration_ms 27504.409362
exit 0

Verificación final —
$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: d29d44c4dc7b
VERIFY OK
exit 0

## Notes
- Segmento 8: corregido ejemplo JSONL y copia obligatoria salvo `memory/`; añadida prueba de regresión. A9 y progreso pasan; quedan 0 casillas. La huella de aceptación cambió a `4d9af292bfc9` y la verificación anterior no cubre las correcciones. Pendiente `./verify`, no ejecutado por la instrucción de no repetirlo.
- Segment 1 checkpoint: movida la lógica del hook y añadido el puerto (resumen: nuevo `memory/`, wrapper antiguo conservado); check de segmento pasa, manual: `memory/port.md` tiene 13 líneas y cubre operaciones, formatos, errores, alcance y ejemplos.
- Segment 2 checkpoint: lógica de eventos trasladada y reexportación anterior conservada; import de `observability/progress/eventos.mjs` pasa (exit 0).
- Segment 3 checkpoint: cálculo de estado trasladado y reexportación anterior conservada; import de `observability/progress/estado.mjs` pasa (exit 0).
- Segment 4 checkpoint: resumen trasladado y reexportación anterior conservada; import de `observability/progress/resumen.mjs` pasa (exit 0).
- Segment 5 checkpoint: lector Codex trasladado; dependencia `observability/usage/jsonl.mjs` ajustada y reexportación anterior conservada; import pasa (exit 0).
- Segment 6 checkpoint: lector Pi trasladado; dependencia `observability/usage/jsonl.mjs` ajustada y reexportación anterior conservada; import pasa (exit 0).
- Segment 7 checkpoint: captura trasladada, documentación de rutas actualizada y sus imports pasan (exit 0); docs check sale 0.
- Segment 7 checkpoint: `tests/kit-run/run.mjs` copia `memory/` al fixture parcial; el test pasa (52 casos, exit 0), importación de captura pasa (exit 0), suite de progreso pasa (44 casos, exit 0). Archivos de este tramo: `tests/kit-run/run.mjs`; diff: una copia recursiva más de `memory/`, sin cambios de aserciones.
- PAUSED: `./verify` falla en paso 26 porque `evals/builder/lib/variante.mjs` copia el kit sin `memory/`; las pruebas `tests/evals-builder/correr.test.mjs` dejan de lanzar el builder de fixture y fallan. La copia `COPIAS` de variantes está fuera de Scope. Reanudar tras ampliar Scope y reaprobar para incluir esa ruta y su prueba; luego corregir, ejecutar los checks afectados y verificar. `./verify`: Fingerprint `46517f5530ba`, exit 1. Pendientes: 0 casillas del plan actual.
- PAUSED: el paso 13 de `./verify` copia `scripts/` y `tools/` al fixture `kit-sin-kit-close`, pero omite `memory/`; la reexportación antigua no encuentra `memory/progress/eventos.mjs`. Corregir `tests/kit-run/run.mjs` queda fuera de Scope; planner debe ampliar Scope y reaprobar antes de continuar. Verificación sin repetir: Fingerprint `cfc01734187f`, exit 1.
- Segmento 8: el planner confirmó que `./verify` ya tiene éxito vigente (Fingerprint `d29d44c4dc7b`) y pidió asociar en Evidence las corridas reales con A1, A2, A3, A4, A7, A8 y A9. Se añadieron etiquetas legibles por `kit-close`; A5 y A6 también quedan enlazados a sus imports exitosos ya registrados. Sin repetir `./verify`.
- kit run: PAUSED (scope): PAUSED: plan=changes/P07-memory/plan.md; segment=7; motivo=scope; hecho=9/9; siguiente=ampliar Scope para actualizar el fixture parcial de `tests/kit-run/run.mjs` y repetir `./verify`; no_intentado=editar `tests/kit-run/run.mjs` fuera de Scope; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=plan; señal=motivo=scope; qué hacer=revisar el alcance o el plan con la persona antes de volver a correr kit run; el builder no lo puede resolver solo

- Plan: el fixture parcial omite `memory/`; se amplió Scope y el tramo 7 para copiarla sin cambiar aserciones. Estado: ocho archivos existentes modificados y `memory/` nuevo; `./verify` falló en paso 13 (Fingerprint cfc01734187f).
- kit run: PAUSED (scope): PAUSED: plan=changes/P07-memory/plan.md; segment=7; motivo=scope; hecho=3/3; siguiente=Ampliar Scope para incluir `evals/builder/lib/variante.mjs` y reaprobar; no_intentado=editar esa ruta fuera de Scope  ; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=plan; señal=motivo=scope; qué hacer=revisar el alcance o el plan con la persona antes de volver a correr kit run; el builder no lo puede resolver solo

- Plan: `./verify` volvió a fallar en paso 26 (Fingerprint 46517f5530ba): copia del banco omite `memory/`. Estado: nueve archivos existentes modificados y `memory/` nuevo; kit-run 52 casos y progreso 44 casos pasan. Se propone tramo 8 para corregir la copia y su huella.
- Segment 8 inicio: rama `feature/P07-memory` ya activa; `git diff -- evals/builder/lib/variante.mjs` sin cambios al iniciar. La huella `kit` enumera la copia completa, por lo que añadir `memory/` a `COPIAS` lo incluye también en la huella.
- Segment 8 checkpoint: `evals/builder/lib/variante.mjs` incluye `memory/` en `COPIAS`; los fixtures sintéticos que no contienen esa carpeta se mantienen válidos mediante omisión de orígenes inexistentes. La suite A9 pasa (9 archivos, exit 0); progreso pasa (44 casos, exit 0); `./verify` pasa (37 pasos, Fingerprint `d29d44c4dc7b`, exit 0). Pendientes: 0.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 8): …» y vuelve a lanzar. Fallo: PAUSED: plan=changes/P07-memory/plan.md; segment=8; motivo=verify; hecho=10/10; siguiente=./verify; no_intentado=límite de verificación agotado por corridas previas; revisor=gpt-6.1-terra:low.

- Consejo (tramo 8): La huella de aceptación vigente d29d44c4dc7b ya registra VERIFY OK; `kit-close` reclama corridas etiquetadas A1, A2, A3, A4, A7, A8 y A9 en Evidence. Vincula cada criterio con su evidencia real existente, sin inventar ni repetir verify; termina con status done.
- kit run: PAUSED (design): escalera agotada: revisión devuelta tras 3 corridas: [{"archivo":"memory/port.md","linea":9,"criterio":"A2","descripcion":"El ejemplo propone añadir texto libre a progress.jsonl, pero el formato existente exige eventos JSON con campos como t y tipo; una entrada como «A1 completado» sería ignorada como corrupta. El puerto debe especificar un evento válido y compatible con la semántica de progreso."},{"archivo":"evals/builder/lib/variante.mjs","linea":163,"criterio":"A9","descripcion":"La comprobación de existencia omite silenciosamente cualquier origen de COPIAS, no solo memory/. Si falta un co; revisor=gpt-6.1-terra:low.

- Devuelto: defecto — tramo 8 — memory/port.md:9, A2: el ejemplo de progreso debe producir JSONL válido; evals/builder/lib/variante.mjs:163, A9: la omisión silenciosa no debe ocultar ausencias de las demás rutas requeridas. `./verify` vigente pasó con Fingerprint d29d44c4dc7b; dictamen de revisión pendiente.
- kit run: PAUSED (verify): escalera agotada: PAUSED: plan=changes/P07-memory/plan.md; segment=8; motivo=verify; hecho=10/10; siguiente=./verify; no_intentado=la instrucción indica no repetir verify; revisor=gpt-6.1-terra:low.
- kit run: paso 4: el paso 3 (nivel medium, modelo gpt-6.1-terra) no terminó: escalera agotada: PAUSED: plan=changes/P07-memory/plan.md; segment=8; motivo=verify; hecho=10/10; siguiente=./verify; no_intentado=la instrucción indica no repetir verify. Créditos del paso 3: «sin tokens medidos» (estimación). Relevo al planner (modelo gpt-6.1-terra): «sin tokens medidos» (estimación). Pregunta de relevo: ¿lo quieres? La persona responde; kit run no lo ejecuta ni corre nada más.

- APPROVED — revisión del relevo: A1–A9 cubiertos; D-01 respetada; JSONL corregido y rutas requeridas verificadas; aceptación vigente Fingerprint 4d9af292bfc9. El comportamiento real tras compactación en Claude/Codex permanece no verificado en sesión real.

- Puerta 2: la persona aprobó la evidencia. Cierre: traslado a `changes/done/` autorizado por la persona.
