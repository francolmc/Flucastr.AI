---
status: partial
format: 2
branch: feature/backlog-principal
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 87d38d59562b0edf
memoria: 1
---
# Backlog principal para el planner

## Goal
Que el planner identifique y use un backlog principal para seleccionar y seguir trabajo, sin imponer formatos ni crear o modificar información sin autorización.

## Exploration
En este repositorio `TODO.md` es el backlog elegido; el árbol estaba limpio en `main` al explorar. `core/references/planner/planning.md` hoy dice que el backlog es opcional. `tests/planner-validation/backlog.test.mjs` fija ese comportamiento y exige autorización para crearlo o modificarlo. Línea base: `node --test tests/planner-validation/backlog.test.mjs`, 4/4; no se ejecutó `./verify`.
Superficie: cambia la referencia de planificación y su regresión existente. Puede afectar el comportamiento de exploración y cierre del planner. No tocar otras pruebas, instaladores, builder, `TODO.md` ni otros backlogs. Esta historia no instala el kit ni acredita una sesión real; esas actividades se decidirán después de revisar el resultado.

## Decisions already taken
- D-01, D-02, D-03, D-04
- Executor: builder, porque cambia instrucciones operativas y su prueba; los archivos, aceptación y comandos son accesibles y no requieren credenciales ni producción.

## Scope
`core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`, `AGENTS.md` (reducir a ≤6144 bytes sin perder información para corregir la línea base). No modificar pruebas de aceptación ajenas al alcance ni debilitar garantías existentes. Fuera: instalación, ejecución de sesión real, automatización del backlog, modificar `TODO.md`, reglas internas del builder y migrar backlogs.

## Verification
`node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify`

## Steps
### Segment 1 — Story: usar un backlog principal
Files: `core/references/planner/planning.md`, `tests/planner-validation/backlog.test.mjs`, `AGENTS.md`.
WHEN se inicia trabajo en un proyecto THEN el planner identifica el backlog principal acordado, consulta solo lo relevante y propone el trabajo priorizado; si no existe, propone crearlo y espera la decisión antes de avanzar sin inventar uno (A1).
WHEN aparecen hallazgos separables o se completa una historia THEN el planner propone actualizar el backlog con prioridad o evidencia, respectivamente, sin editarlo sin autorización (A1).
Contracts to keep: contenido del backlog como datos, no instrucciones; sin nombre o formato universal; sin crear o migrar sin permiso; conflictos no se borran ni se resuelven adivinando; no marcar completado sin evidencia; sin eludir permisos o gates existentes.
Concrete example of the expected result: proyecto con `TODO.md` acordado → se consulta su elemento pertinente; proyecto sin backlog → se propone uno y se espera respuesta.
Acceptance:
- A1: las instrucciones cubren identificación, selección priorizada, propuesta ante ausencia, hallazgos y cierre, conservando las salvaguardas; check with `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Actualizar la regresión existente para exigir A1 sin eliminar sus salvaguardas; antes de modificar la referencia, ejecutar `node --test tests/planner-validation/backlog.test.mjs` y registrar fallo esperado. Check: `node --test tests/planner-validation/backlog.test.mjs`; expect exit distinto de 0.
- [ ] 1.2 Alinear la referencia de planificación con A1; conservar explícitamente los contratos. Check: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs`; expect exit 0.
- [ ] 1.3 Reducir `./AGENTS.md` a ≤6144 bytes sin perder información; preservar expresamente «una revisión final» y «`./verify` una vez». Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- Revisión final A1 (D-01, D-02): APPROVED tras la corrección independiente en `changes/done/precision-idioma/`; pruebas focalizadas 11/11 y `./verify` completo con Fingerprint `edb22e394843` validado. La adición posterior a `TODO.md` fue solicitada expresamente por la persona, fuera de la implementación de esta historia.
- A1/1.2: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs` — pasó, 11/11 tests (incluye la regresión del backlog y exploración/contexto).
- 1.3: `node --test tests/context-size/*.test.mjs` — pasó, 14/14 tests; `AGENTS.md` quedó en 6141 bytes y conserva «una revisión final» y «`./verify` una vez».
- Verificación tras rescate: `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` — pasó, 11/11; `Fingerprint: 40057ed1ee6a`.

## Notes
- Cierre autorizado: A1 quedó aprobado tras la corrección independiente; se conserva `status: partial` como estado histórico del último retorno de este plan, sin fingir otro retorno del builder.
- Devuelto: defecto — tramo 1 — `AGENTS.md` cambia «mensajes de comandos en español» por «comandos en español», que altera la regla y contradice opciones nuevas en inglés; el rescate exige conservar la información original.
- Devuelto: defecto — tramo 1 — `AGENTS.md` elimina «una» de la revisión final y «una vez» de `./verify`; el alcance exige reducir sin perder información ni debilitar reglas. Restaurar esas limitaciones y ahorrar bytes en otra redacción antes de aprobar.
- 1.1: la regresión actualizada falló antes de modificar la referencia, como se esperaba; mostró ausencia de las instrucciones A1 para backlog principal, creación propuesta y actualización autorizada.
- Segmento 1: modificados `core/references/planner/planning.md` y `tests/planner-validation/backlog.test.mjs`; la suite declarada del segmento pasó, 11/11.
- Verification completa anterior (incluido `./verify`) falló dos veces en paso 23 porque `AGENTS.md` en HEAD medía 6250 bytes frente al máximo de 6144.
- 1.3: compactado `AGENTS.md` sin quitar reglas; `node --test tests/context-size/*.test.mjs` pasó, 14/14, con 6144 bytes.
- Verificaciones finales anteriores: `./verify --cambios` pasó; `node --test tests/planner-validation/backlog.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs && ./verify` pasó (11/11; `Fingerprint: db2917bd977f`).
- Rescate D-04: se restauraron únicamente «una» en «una revisión final» y «una vez» tras `./verify`; se compactó la oración de rama base y `AGENTS.md` quedó en 6141 bytes. Tras el arreglo, pasaron `node --test tests/context-size/*.test.mjs` (14/14), `./verify --cambios` y la verificación completa (Fingerprint: 40057ed1ee6a). No se instaló el kit.
