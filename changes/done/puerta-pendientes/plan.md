---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 7d21f08caa4b35e5
memoria: 1
---
# Puerta para pendientes aún no asignados

## Goal
Revisar un tramo sin ocultar pendientes futuros ni inventar números de tramo, conservando controles de cobertura y evidencia.

## Request
1. Tratar de forma explícita y segura pendientes posteriores todavía sin número en el modo puerta de tramo.
2. Permitir que el marcador de casillas de `kit-close` procese texto explicativo dentro de `TODO:` sin marcar casillas de otras secciones.
3. Probar el flujo aislado representativo de A5, sin aprobarlo, escribir su plan real, reiniciar sus intentos ni fingir corridas.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: diferimiento explícito sin número ficticio | done | segment 1 |
| 2 | A2: marcado acotado de casillas tras texto | done | segment 1 |
| 3 | A3: reproducción integrada sin tocar el plan real | done | segment 1 |

## Exploration
- Un repositorio. `changes/proceso-vivo/recuperacion-puerta.md` contiene diagnóstico y límites; `changes/proceso-vivo/plan.md` está partial en segmento 5. A5 conserva dos corridas y un rescate consumidos. Los cierres de tramos 1 y 2 se reconciliaron tras contrastar evidencia; no revertirlos.
- La copia temporal del plan real en modo puerta de tramo señala Coverage 1 y 2, tres casillas, A5 sin corrida parseable y status partial; no tramos históricos. `tools/check/cierre.mjs:142` exige tramos futuros numerados; `runtime/kit-close.mjs:92` deja `TODO:` ante texto no indentado.
- La cadena A5 con `&&` no es automatizable por `kit-check`; ejecutada independientemente pasa 26/26 pruebas y 46 casos, exit 0. La puerta exige `$ comando` y `exit N`; no cambiarlo. `partial` es estado actual, no prueba del status anterior.
- Superficie: cambia `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tests/kit-close/run.mjs` y referencia de Coverage del planner. Consumidores: `scripts/kit-close.mjs`, `tools/run/puerta.mjs` y `tests/kit-run/run.mjs`. Comprobar modo normal, ticket y tramo, cobertura activa y ambigua. No editar `changes/proceso-vivo/` real.
- Línea base: `node --test tests/kit-close/run.mjs` 100/100; aceptación anterior d9b361069373 no demuestra este cambio. Hay producto y registros sin commit: preservar y pedir base limpia antes del builder.

## Evaluation
Marcador exacto `future-unassigned` en `where`: la puerta de tramo aparta provisionalmente un pending posterior no asignado si no referencia criterio activo; cierre final y ticket lo siguen exigiendo. Evita numeración ficticia y falla cerrado con texto ambiguo. Las casillas se limitan al bloque TODO y segmento.

## Decisions already taken
- Resuelto: la persona aprobó preparar una corrección acotada de puerta, sin fingir tramos o corridas; este borrador requiere aprobación propia.
- Resuelto: la ejecución y revisión de A5 son posteriores; la prueba integrada usa solo copias sintéticas. No declarar `done` el plan B15 ni cambiar backlog.
- Executor: builder por cambio de contrato de puerta y necesidad de pruebas integradas. Sin nuevos servicios ni dependencias.

## Scope
Implementación: `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tests/kit-close/run.mjs`, `core/references/planner/cobertura.md`, `changes/puerta-pendientes/`.
Scope acumulado anterior, para comparación contra `main` y **sin autorización de modificación**: `changes/proceso-vivo/`, `changes/reconciliar-revisiones/`, `core/references/planner/planning.md`, `core/references/planner/workflow-detail.md`, `core/skills/plan-change/references/rules.md`, `docs/como-funciona.md`, `observability/progress/avance.mjs`, `observability/progress/linea.mjs`, `runtime/kit-escalera.mjs`, `scripts/kit-status.mjs`, `tests/escalera/cli.test.mjs`, `tests/kit-run/estado.test.mjs`, `tests/planner-validation/requisitos-vigentes.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/linea.test.mjs`, `tests/progress/run.mjs`, `tools/run/estado.mjs`. No tocar builder, eventos, verify ni planes o registros reales previos; no debilitar pruebas existentes.

## Verification
`TMPDIR=/tmp ./verify` — aceptación completa; indicar huella y pasos reutilizados. No constituye evaluación real B15.6.

## Steps
### Segment 1 — Story: pendientes explícitos y casillas acotadas
Context: `tools/check/cierre.mjs:142` clasifica filas pending; `runtime/kit-close.mjs:92` marca TODO. `tests/kit-close/run.mjs:1077` prueba el modo tramo.
Dependencies: Node y Git locales; pruebas en directorios temporales que se limpian. La conciliación real y A5 no se modifican.
Edge cases: marker mal escrito o con texto adicional; fila pending sin marker; marker con A# activo; ítem con varias filas, una activa; listas de tramos numerados; modo final o ticket; texto entre TODO y casillas; otros encabezados y otros segmentos; casilla fuera de TODO; fallo de comando y evidencia ausente. Falla cerrado ante incertidumbre.
Contracts to keep: pending sigue pending; no alterar scopes, aceptación ni pruebas de planes reales; cierre final mantiene todos los pending; fallo o evidencia ausente nunca dan DONE; sin marker comportamiento actual.
Do not touch: `changes/proceso-vivo/`, `changes/reconciliar-revisiones/`, builder, verify y captura.
Concrete example of the expected result: segmento 5 y una fila pending `where: future-unassigned` sin A5 se excluye solo en puerta de tramo, no en cierre final; una fila pending que mencione A5 sigue bloqueando. Un texto explicativo después de TODO no impide marcar sus casillas, ni permite marcar las de otra sección.
Files: `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tests/kit-close/run.mjs`, `core/references/planner/cobertura.md`.
WHEN pending posterior se declara explícitamente sin asignación THEN solo la puerta del tramo lo aparta, preservando el cierre final; WHEN TODO tiene explicación THEN solo se marcan sus propias casillas (A1, A2, A3).
Acceptance:
- A1: en modo puerta de tramo, `where` exactamente `future-unassigned` aparta una fila pending solo si no menciona A# activo; un ítem se aparta solo si todas sus filas pending son futuras; otros modos y texto ambiguo conservan bloqueo; check with `node --test tests/kit-close/run.mjs`; expect exit 0.
- A2: al cerrar con DONE, texto explicativo dentro de TODO no impide marcar sus casillas; nunca marcar casillas fuera de TODO, de otro segmento ni con PAUSED; check with `node --test tests/kit-close/run.mjs`; expect exit 0.
- A3: fixture temporal reproduce segmentos previos cerrados, pendientes diferidos, explicación y casillas de tramo 5, A5 con evidencia real de comando y exit 0; puerta de tramo pasa y cierre final bloquea pendientes. Si falla el comando o falta evidencia, puerta falla; check with `node --test tests/kit-close/run.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Añadir regresiones A1–A3 en `tests/kit-close/run.mjs`; Check: `node --check tests/kit-close/run.mjs`; expect exit 0.
Tras 1.1, antes de producto, ejecutar `node --test tests/kit-close/run.mjs`; deben fallar las regresiones nuevas de A1 y A2; registrar fallo localizado en Notes.
- [ ] 1.2 Implementar A1–A3 en `tools/check/cierre.mjs`, `runtime/kit-close.mjs` y `tests/kit-close/run.mjs`; Check: `node --test tests/kit-close/run.mjs`; expect exit 0.
- [ ] 1.3 Documentar marker en `core/references/planner/cobertura.md`; Check: `node --test tests/kit-close/run.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-close/run.mjs` — level 1; exit 0; covers A1, A2, A3.

## Evidence
- Revisión independiente APPROVED: `kit-check` A1–A3 pasa y suite 105/105; `kit-verificado` confirma aceptación huella 2d6f35d4b9d7 (18 pasos ejecutados, 22 reutilizados). `kit-scope` contra main: 47 rutas en alcance, cero errores y plan nuevo no verificable frente a base. Reproducción adicional en copia temporal del plan real con status DONE simulado, pendientes marcados como futuros y bloques de evidencia: puerta de tramo 5 pasa y marca las tres casillas. La copia se eliminó; no es aprobación ni cierre de A5 y no modifica el plan real.
- 1.1: `node --check tests/kit-close/run.mjs` — exit 0.
- 1.2: `node --test tests/kit-close/run.mjs` — exit 0 (104/104; A1–A3 integration, existing checks retained).
- 1.3: `node --test tests/kit-close/run.mjs` — exit 0 (104/104).
- Segment verification: `node --test tests/kit-close/run.mjs` — exit 0 (104/104).
- Verification: `TMPDIR=/tmp ./verify` — VERIFY OK; Fingerprint: c6ce2e5952d8 (8 corrieron, 32 reutilizados, 0 no afectados).
- Relanzamiento A2: regresión previa a producto en `node --test tests/kit-close/run.mjs` — exit 1 esperado, 104 pass / 1 fail, prueba Acceptance con contenido repro hecha.
- Relanzamiento A2: `node --check tests/kit-close/run.mjs` — exit 0; tras la corrección, `node --test tests/kit-close/run.mjs` — exit 0 (105/105).
- Relanzamiento final: `TMPDIR=/tmp ./verify` — VERIFY OK; Fingerprint: 2d6f35d4b9d7 (18 corrieron, 22 reutilizados, 0 no afectados).

## Notes
No cierra A5 ni B15. Antes de lanzar, la persona conserva la base en commit. Tras revisión se decidirá cómo registrar evidencia y diferimientos reales sin borrar historia ni debilitar la puerta.
- 1.1: la regresión previa al producto falló como se esperaba: A1 `future-unassigned` no se aparta (código 1 vs 0); A2 la explicación tras `TODO:` impide marcar `paso uno` (101 pass, 2 fail, 103 total). El caso de active A# / ambiguous ya bloqueaba.
- 1.2: implementar A3 reveló que exit no-cero era solo aviso en puerta de tramo; se hizo error ahí, sin cambiar el cierre general. La suite pasó 104/104. No se tocaron `changes/proceso-vivo/` ni `changes/reconciliar-revisiones/`; A5 solo fue fixture temporal.
- 1.3 checkpoint/final: cambios en `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tests/kit-close/run.mjs`, `core/references/planner/cobertura.md`; A1 aparta solo marker exacto en puerta intermedia, A2 limita marcado a TODO y A3 usa copia sintética. Test 104/104; `TMPDIR=/tmp ./verify --cambios` y `TMPDIR=/tmp ./verify` OK, Fingerprint `c6ce2e5952d8`. `changes/proceso-vivo/` y `changes/reconciliar-revisiones/` preservados; A5 e intentos reales sin tocar.
- Devuelto: defecto — tramo 1 — `runtime/kit-close.mjs:117`, A2: con `Acceptance: criterios adicionales` tras TODO, `kit-close --resultado DONE --segment 1` marca también la casilla de Acceptance. Reproducido en plan temporal: `- [ ] criterio que no es tarea` quedó `[x]`. Debe reconocer encabezados con contenido y no marcar fuera de TODO; preservar texto explicativo, pruebas y todos los límites. `git diff --check` también señaló línea vacía al final de este plan. La persona confirmó el checkpoint cd6bb26; árbol limpio antes de reanudar.
- Relanzamiento: añadida regresión A2 en `tests/kit-close/run.mjs` para `Acceptance: criterios adicionales`, con tarea TODO marcada y casilla Acceptance sin marcar. `node --check tests/kit-close/run.mjs` pasó; la corrida previa a producto de `node --test tests/kit-close/run.mjs` falló solo en esa regresión (104 pass, 1 fail), al encontrar marcada la casilla de Acceptance.
- A2 corregido en `runtime/kit-close.mjs`: los encabezados reconocidos con texto tras dos puntos finalizan el bloque TODO; el texto explicativo simple dentro de TODO se conserva. El primer ajuste regex no contempló el salto de línea final; corregido antes de la corrida satisfactoria. `node --test tests/kit-close/run.mjs` pasó 105/105 y `TMPDIR=/tmp ./verify` pasó con Fingerprint `2d6f35d4b9d7`. Checkpoint cd6bb26 sin alterar; no se modificaron planes/revisiones ajenos ni corridas reales.

