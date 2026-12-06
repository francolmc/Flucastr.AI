---
status: partial
format: 2
cobertura: 1
branch: fix/limpieza-kit
base: main
repos: [.]
executor: builder
segment: 4
type: code
approved_hash: b1c481f27769f354
---
# Auditoría y limpieza del kit

## Goal
Restablecer una línea base verificable y corregir contradicciones operativas comprobadas. Conciliar el historial con decisiones explícitas y revisar la compatibilidad antes de retirar componentes.

## Request
1. Auditar el kit y generar un plan de limpieza.
2. Recuperar verify y corregir las contradicciones operativas comprobadas.
3. Conciliar planes y documentación históricos con evidencia, antes de decidir su destino.
4. Examinar duplicaciones y compatibilidad antes de retirar componentes.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | — auditoría preliminar y plan | done | exploración y plan |
| 2 | A1: esfuerzo y prueba | done | segment 1 |
| 2 | A2: guía y funcionamiento | done | segment 2 |
| 2 | A3, A4: documentación y tamaño de AGENTS.md | done | segment 3 |
| 3 | A5: referencia a dos planes archivados por el planner | done | segment 4 |
| 3 | — demás inventario histórico y decisión por elemento | pending | por definir después de segment 4 |
| 4 | — consumidores, duplicación y compatibilidad | pending | por definir tras el inventario |

## Exploration
Un repositorio, base `main`; la persona confirmó la auditoría integral, `./verify`, el esfuerzo `high` y el orden de limpieza. `./verify` falló en paso 22: el lanzador sale `--effort high`, como `models.json`, pero `tests/compaction/agents.test.mjs:114` espera `medium`; los pasos posteriores no se comprobaron. `docs/como-funciona.md` contradice el contrato sobre marcar pasos y el límite de 5120 B de `tests/context-size/sizes.test.mjs`; `docs/guide.md`, `docs/implementacion.md` y `tests/README.md` contienen valores obsoletos. Los documentos históricos de `docs/investigaciones/` son evidencia de su fecha, no instrucciones actuales.

Superficie: Cambia: `tests/compaction/agents.test.mjs` (aserción del lanzador), `docs/guide.md`, `docs/como-funciona.md`, `docs/implementacion.md`, `tests/README.md` (guías vigentes). Puede cambiar: ninguno adicional sin autorización. No tocar: `models.json` (fuente vigente), `install.sh` y `tools/install/` (generación), `core/agents/builder.md` y `core/skills/execute-plan/` (contrato), `tests/context-size/sizes.test.mjs` (límite), `verify` (paso 22), pruebas de aceptación existentes, `old/`, otros planes y temporales. D-04 autoriza dos archivos históricos concretos ya trasladados por el planner; no mover otras rutas ni retirar envoltorios.

## Evaluation
Corregir la expectativa manteniendo su aserción conserva la detección de un esfuerzo incorrecto; cambiar la configuración revertiría el valor confirmado. Aplazar eliminación y archivo evita romper consumidores o alterar historia sin inventario.

## Decisions already taken
- D-01, D-02, D-03, D-04.
- Executor: builder, porque no es pequeño y tiene varios tramos; requisitos y archivos accesibles, comprobaciones explícitas, sin credenciales ni producción.

## Scope
Solo `tests/compaction/agents.test.mjs`, `docs/guide.md`, `docs/como-funciona.md`, `docs/implementacion.md`, `tests/README.md` y `AGENTS.md` para reducir su tamaño sin quitar reglas; además evidencia y notas de este cambio. No debilitar ni alterar pruebas de aceptación. Los dos traslados históricos ya efectuados por el planner constan en D-04; el builder no mueve ni borra archivos. Hallazgos adicionales fuera de alcance: detenerse y comunicarlos juntos.

## Verification
`./verify --sin-cache` — aceptación completa, salida 0 (≈10 min; duración por confirmar). Tras un fallo nuevo, no repetir sin corregir su causa; si está fuera de Scope, detenerse. El primer fallo en paso 22 ya se observó antes de editar.

## Steps
Excepción de tamaño: cuarto tramo para actualizar una referencia tras los archivos históricos autorizados sin crear un segundo plan para esta solicitud.

### Segment 1 — Story: prueba del lanzador coherente con el esfuerzo confirmado
Files: `tests/compaction/agents.test.mjs`
WHEN se instala el lanzador del planner THEN la prueba exige `--effort high` y conserva las demás aserciones (A1).
Acceptance:
- A1: `node --test tests/compaction/agents.test.mjs` (≈1 min); esperado exit 0; antes falla por la expectativa medium, como en el paso 22 registrado.
TODO:
- [ ] Cambiar solo la expectativa del esfuerzo del planner a `high`, sin eliminar aserciones (A1). Check: `node --test tests/compaction/agents.test.mjs`; exit 0.
Segment verification: `node --test tests/compaction/agents.test.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: guía y operación reflejan el contrato vigente
Files: `docs/guide.md`, `docs/como-funciona.md`
WHEN se consulta la guía THEN esfuerzo, avance y límite coinciden con las fuentes actuales (A2).
Acceptance:
- A2: revisión manual: guide y como-funciona indican esfuerzo high; funcionamiento describe que el builder no marca casillas y el límite conjunto de 5120 bytes; no altera la explicación del cierre mecánico.
TODO:
- [ ] Actualizar esfuerzo en `docs/guide.md` (A2). Check: `rg -n 'planner.*esfuerzo `high`' docs/guide.md`; exit 0.
- [ ] Actualizar esfuerzo, límite y avance en `docs/como-funciona.md` contrastando el contrato del builder y la prueba de tamaños citados en Exploration (A2). Check: `rg -n '5120|builder ya no marca|esfuerzo `high`' docs/como-funciona.md`; exit 0 y revisión manual de las tres afirmaciones.
Segment verification: `git diff --check` — level 1; exit 0; covers A2, junto con revisión manual de Acceptance.

### Segment 3 — Story: referencias de implementación y pruebas coherentes
Files: `docs/implementacion.md`, `tests/README.md`, `AGENTS.md`
WHEN se consultan implementación y pruebas THEN describen los valores efectivos y el límite vigente (A3).
Acceptance:
- A3: revisión manual: referencias actuales al planner en implementación reflejan la configuración, sin afirmar compactación de 60000; el README de pruebas declara límite 5120 y prueba negativa 5121.
- A4: `node --test tests/context-size/sizes.test.mjs`; esperado exit 0; revisión manual: AGENTS.md conserva sus reglas, prohibiciones y comandos.
TODO:
- [ ] Actualizar valores actuales del planner en `docs/implementacion.md`, contrastando la configuración y el README de la raíz (A3). Check: `rg -n 'planner.*(high|267000|300000)' docs/implementacion.md`; exit 0 y revisión manual de ambas referencias.
- [ ] Corregir límite y caso negativo en `tests/README.md` (A3). Check: `rg -n '5120.*5121' tests/README.md`; exit 0.
- [ ] Acortar `AGENTS.md` sin eliminar ni debilitar reglas, prohibiciones o comandos (A4). Check: `node --test tests/context-size/sizes.test.mjs`; exit 0; revisión manual del diff.
Segment verification: `node --test tests/context-size/sizes.test.mjs && git diff --check` — level 1; exit 0; covers A3, A4, junto con revisión manual de Acceptance.

### Segment 4 — Story: documentación coherente con archivos históricos
Files: `docs/implementacion.md`
WHEN se consulta el estado de los planes THEN no se presenta prueba-informe como abierto y se identifica su ubicación archivada (A5).
Acceptance:
- A5: revisión manual: la lista de cambios abiertos ya no incluye prueba-informe; una referencia identifica ambos planes archivados sin afirmar que otros borradores estén activos o cerrados.
TODO:
- [ ] Actualizar la referencia en `docs/implementacion.md` sin alterar historia (A5). Check: `rg -n 'changes/done/(prueba-informe|h01a-registrar-corridas)' docs/implementacion.md`; exit 0 y revisión manual de ambos destinos.
Segment verification: `git diff --check` — level 1; exit 0; covers A5 junto con revisión manual de Acceptance.

## Evidence

- D-04: movidos los dos planes y su registro; SHA-256 antes y después iguales para los tres archivos: 804f4f15eed4905debf4cd32b543a067ef0d30074bc15de2a1ca8177d615557b, efc0ac5621108a71505c842c30f4834943c9d5214ae030af4712dfe773854486 y f16de05165eff6dfab0d6effc4dad261e685b48be4a8d68bceea255ba482f390.
- Segment 3 / A3 step 1: `rg -n 'planner.*(high|267000|300000)' docs/implementacion.md` — exit 0; ambas referencias actuales describen esfuerzo high y valores de compactación coherentes con `models.json` y la tabla de ventanas de `README.md` (sin afirmar compactación a 60000).
- Segment 3 / A3 step 2: `rg -n '5120.*5121' tests/README.md` — exit 0; índice declara límite 5120 bytes y caso negativo 5121.
- Segment 2 / A2 step 1: `rg -n 'planner.*esfuerzo `high`' docs/guide.md` — exit 0; la guía muestra esfuerzo `high` para planner.
- Segment 2 / A2 step 2: `rg -n '5120|builder ya no marca|esfuerzo `high`' docs/como-funciona.md` — exit 0; revisión manual confirma ambos agentes con esfuerzo `high`, límite de 5120 bytes con caso negativo 5121 y que el harness registra pasos sin marcar casillas, mientras el builder actualiza *Evidence* según sus contratos; no se alteró la explicación del cierre mecánico.
- Segment 2 verification: `git diff --check` — exit 0. `./verify --cambios` — VERIFY OK (40 pasos; 3 s; Fingerprint: da776a2f4ea7). Revisión manual confirma que ambos enunciados sobre *Evidence* indican que el builder sí la actualiza.
- Segment 1 / A1: `node --test tests/compaction/agents.test.mjs` — exit 0, 7 tests passed; assertion keeps checks for autocompact, builder and agent files while requiring planner `--effort high`.
- `./verify --cambios` — VERIFY OK (40 pasos, 3 s; Fingerprint: 40288840a6e5).
- Revisión tramo 1: A1 aprobado (D-01), prueba de segmento repetida: 7/7 pasan; `git diff --check` exit 0. `kit-verificado.mjs estado --nivel rapida`: exit 0, Fingerprint: d2d497a5c638.
- Segment 3 / A4: `node --test tests/context-size/sizes.test.mjs` — exit 0, 9/9; AGENTS.md mide 6095 bytes (máximo 6144). Revisión manual del diff: se condensó prosa, manteniendo reglas, prohibiciones y comandos.
- Segment 3 verification: `node --test tests/context-size/sizes.test.mjs && git diff --check` — exit 0; cubre A3 y A4 con la evidencia y revisión manual anteriores.
- Verification: `./verify --sin-cache` — VERIFY OK; 40 pasos ejecutados, 0 reutilizados, Fingerprint: 325373da261c.
- Segment 4 / A5: `rg -n 'changes/done/(prueba-informe|h01a-registrar-corridas)' docs/implementacion.md` — exit 0; ambas rutas archivadas aparecen. Revisión manual: la sección ya no presenta estados de borradores ni menciona como abierto `proceso-rapido` o `una-espera-write-stdin`; ambos destinos contienen sus planes (`test -f`); no se movieron archivos.
- Segment 4 verification: `git diff --check` — exit 0; `test -f changes/done/prueba-informe/plan.md && test -f changes/done/h01a-registrar-corridas/plan.md` — exit 0.
- Verification tramo 4: `./verify --sin-cache` — VERIFY OK; 40 pasos ejecutados, 0 reutilizados, Fingerprint: b0140b7ffc7a.

## Notes
Revisión tramo 4: A5 aprobado (D-04), rutas existentes y sin estados no comprobados; `git diff --check` exit 0; verify completo fingerprint b0140b7ffc7a.
Devuelto: defecto — tramo 4 — docs/implementacion.md:301, A5: conserva como abiertos cambios/proceso-rapido y una-espera-write-stdin, cuyas carpetas no existen; A5 prohíbe afirmar estados de otros borradores. Clase tarea.
Revisión tramo 3: A3 y A4 aprobados (D-03); diff dentro de Scope, reglas conservadas y verify completo sin caché: Fingerprint: 325373da261c. Plan partial por coberturas 3 y 4 pendientes de exploración.
Punto de control tramo 4: solo actualizado `docs/implementacion.md`; A5 y `git diff --check` pasan, las dos rutas archivadas existen. `./verify --cambios` pasa (40 pasos; 2 ejecutados, 6 reutilizados; Fingerprint: 02f68e0e6703). `./verify --sin-cache` pasa (40/40; Fingerprint: ea824cf33666). No se movieron ni borraron archivos históricos. La exploración posterior de las coberturas restantes queda para el planner.
Bloqueo ampliado con autorización: AGENTS.md mide 6225 bytes en HEAD; el límite probado es 6144. A4 debe corregirlo antes de repetir verify sin caché.
Revisión A5: se retiraron las afirmaciones de estado de borradores desconocidos y la referencia a `changes/proceso-rapido`; se conservan las ubicaciones explícitas de los dos planes archivados. Checks del tramo y `./verify --sin-cache` pasan (40/40; Fingerprint: b0140b7ffc7a). Las coberturas restantes quedan para exploración posterior del planner.
Punto de control tramo 3: A3 quedó implementado. Tras autorización explícita D-03, AGENTS.md se condensó sin quitar reglas, prohibiciones ni comandos; queda en 6095 bytes. El test de tamaños pasa (9/9), `git diff --check` pasa y `./verify --sin-cache` pasa (40/40; Fingerprint: 325373da261c). Las filas pendientes 3 y 4 exigen nueva exploración, evaluación y aprobación antes de añadir pasos.
Revisión tramo 2: A2 aprobado (D-01); devolución corregida, fingerprint da776a2f4ea7, `git diff --check` exit 0.
Devuelto: defecto — tramo 2 — docs/como-funciona.md:18, A2: afirma que el builder no edita Evidence, pero `core/agents/builder.md` regla 5 y `core/skills/execute-plan/SKILL.md` exigen registrar evidencia; clase tarea.
Fuera de los dos archivos autorizados por D-04, las filas pendientes 3 y 4 exigen nueva exploración, evaluación y aprobación antes de añadir pasos.

Punto de control tramo 2: modificados `docs/guide.md` y `docs/como-funciona.md`; esfuerzo, límite y avance reconciliados con las fuentes vigentes. Checks A2 repetidos y `git diff --check` pasan; `./verify --cambios` pasa (40 pasos, 3 s; Fingerprint: da776a2f4ea7). Devolución revisión corregida en ambos enunciados: el harness registra pasos pero el builder sí actualiza *Evidence* según regla 5 y execute-plan. Siguiente: tramo 3, valores de implementación y README de pruebas. La aceptación final requiere verify completo; las filas pendientes impiden cerrar el plan.
