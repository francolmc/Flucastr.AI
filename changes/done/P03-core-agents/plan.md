---
status: done
format: 2
branch: feature/P03-core-agents
base: main
repos: [.]
executor: builder
segment: 2
type: code
---
# P03 — Rol del planner y Puerta 0

## Goal
Alinear la clasificación del planner con la Puerta 0 y el alcance entre repositorios, conservando sus seis condiciones y el reparto de roles.

## Exploration
- El usuario identifica este proyecto como un solo repositorio, pide ruta completa, dos tramos y builder. `planner.md` mide 8184 bytes; su límite es 8192.
- Las comprobaciones de contratos buscan frases literales en `planner.md`; se conservarán en su ubicación, salvo que se actualice su comprobación sin debilitarla.
- La ruta corta en un repo hijo exige también las seis condiciones existentes; estar entendido no basta por sí solo. La ruta completa abarca cualquier cambio de más de un repo.

## Evaluation
Se recomienda mover detalle operativo del lanzamiento Claude/Pi a `planning.md`, conservando una instrucción de lectura en el punto de uso, y después agregar la clasificación. Coste bajo; riesgo: perder instrucciones de lanzamiento o contradecir los límites existentes. Se omite una validación separada de alternativas porque el alcance y la solución están definidos por el usuario; la aprobación del plan es la Puerta 1.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque se solicitó y el cambio no es pequeño; requisitos, archivos y verificaciones están accesibles, sin credenciales ni despliegue.

## Scope
Producto: `core/agents/planner.md` y `core/references/planner/planning.md`. No modificar `builder.md`, las seis condiciones del planner, `old/`, `changes/done/` ni `pruebas/.temporales/` manualmente. Las pruebas de aceptación existentes no se alteran. `./verify` puede escribir sus resultados habituales.

## Verification
`./verify` — verificación completa final; salida 0. Ejecutar también `node --test tests/acceptance/*.test.mjs` para A3 (duración no verificada).

## Steps
### Segment 1 — Story: conservar el protocolo y liberar espacio
Files: `core/agents/planner.md`, `core/references/planner/planning.md`
WHEN se consulta el lanzamiento Claude/Pi THEN el detalle sigue accesible desde el punto de uso y el planner queda bajo su límite (A2).
Acceptance:
- A2: `planner.md` ocupa como máximo 8192 bytes; comprobar `node --test tests/context-size/sizes.test.mjs`; espera salida 0.
TODO:
- [x] Medir `core/agents/planner.md` antes de editar. Check: `wc -c core/agents/planner.md`; registrar bytes.
- [x] Trasladar el detalle del lanzamiento Claude/Pi a `planning.md`, conservando todas sus instrucciones y una referencia explícita en el punto de uso de `planner.md`; conservar las frases exigidas por pruebas en sus ubicaciones. Check: `git diff -- core/agents/planner.md core/references/planner/planning.md`; revisar correspondencia completa.
- [x] Comprobar el límite de `planner.md`. Check: `node --test tests/context-size/sizes.test.mjs`; salida 0.
Segment verification: `node --test tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A2.

El tramo siguiente está en [tramo-2.md](tramo-2.md).

## Evidence

$ ./verify
verify: 37 pasos; VERIFY OK; Fingerprint: 5a638729d44b
exit 0

$ node --test tests/context-size/sizes.test.mjs
✔ tests/context-size/sizes.test.mjs (52.823491ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
ℹ duration_ms 60.755133
exit 0

$ wc -c core/agents/planner.md
8184 core/agents/planner.md (medición previa a editar, registrada antes del traslado)
exit 0

$ git diff -- core/agents/planner.md core/references/planner/planning.md
Detalle de lanzamiento Claude/Pi trasladado a planning.md; planner.md referencia esa sección en el punto de uso. Diff revisado: se conservan marcador, espera, observer, retorno e interrupción; Codex conserva kit run como predeterminado.
exit 0

$ wc -c core/agents/planner.md
7731 core/agents/planner.md (≤8192 bytes)
exit 0

$ node --test tests/context-size/sizes.test.mjs
✔ tests/context-size/sizes.test.mjs
ℹ tests 1
ℹ pass 1
ℹ fail 0
ℹ duration_ms 60.920635
A2: planner.md ocupa como máximo 8192 bytes.
Segment verification (A2): pasa.
exit 0

$ node scripts/kit-check.mjs changes/P03-core-agents/plan.md --segment 1 --revisado A2
A2 | no-automatizable (revisado) | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=0 revisado=1
exit 0

$ wc -c core/agents/planner.md
7731 core/agents/planner.md (medición previa al tramo 2)
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 7fdcb35127f0
VERIFY OK
exit 0

## Notes
- Revisión final: APPROVED. A1 cumple: reglas multirrepo y repo hijo revisadas (D-01, D-02). A2 cumple: criterios de Puerta 0, seis condiciones intactas y 8013 bytes (D-02). A3 cumple: aceptación 3/3; `./verify` 37 pasos, Fingerprint: 7fdcb35127f0. Cambios dentro de Scope; pruebas de aceptación sin modificar.
- Revisión tramo 1: APPROVED. A2 cumple con 7731 bytes y prueba de tamaño aprobada (D-01, D-02); traslado del protocolo fiel y dentro de Scope. `./verify` pasó, Fingerprint: 5a638729d44b. Continúa tramo 2.
- Se repitió la verificación del segmento con salida 0 y se corrigió el estado a `done`; quedan 0 casillas pendientes en este plan. El comando no emite Fingerprint.
- Checkpoint segmento 1: cambiados `core/agents/planner.md` y `core/references/planner/planning.md`; se trasladó el procedimiento de lanzamiento y espera y quedó la referencia en el punto de uso. Diff revisado; `planner.md` mide 7731 bytes; Segment verification aprobada para A2. `kit-check` registra A2 como revisado manualmente. Conteo canónico de casillas pendientes en este plan: 0; no se marcaron tareas del tramo 2.
- La pausa anterior se resolvió al conservar evidencia en bloques con salida y `exit 0`; plan reanudado con aprobación vigente. Siguiente acción: planner revisa el segmento 1 en contexto nuevo.
- kit run: PAUSED (verify): escalera agotada: la puerta mecánica no pasó tras 3 corridas del builder: status: status: in progress; el builder devolvió DONE (se espera done). Para otro relanzamiento la persona aprueba --paso 3; revisor=gpt-6.1-terra:low.
- Reconstrucción: `git status --short` muestra modificados `core/agents/planner.md` y `core/references/planner/planning.md` y el plan sin seguimiento; `git diff --stat`: 5 inserciones y 1 eliminación. La puerta reconoció las tres evidencias; falta el estado `done` al devolver DONE.
- kit run: revisión APPROVED tras 4 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.
- Checkpoint segmento 2: `core/agents/planner.md` clasifica comprensión, riesgo y capacidad de retomar; define ruta completa multirepo en la raíz y ruta corta en repo hijo condicionada a las seis reglas. Tamaño final 8013 bytes; aceptación 3/3 y verificación completa pasan (Fingerprint: 7fdcb35127f0). Segment verification aprobada.
- kit run: revisión APPROVED tras 2 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.
