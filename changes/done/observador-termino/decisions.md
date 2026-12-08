# Decisions — observador-termino

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Sin línea FLUCASTR-LAUNCH, el hook de Claude Code no escribe ni bloquea. | Aprobado por la persona; Pi ya funciona así. | 2026-12-08 | active |
| D-02 | Entran en el cambio las esperas en segundo plano y los términos repetidos. | Aprobado por la persona; atribuir bien el plan los dejaría a la vista. | 2026-12-08 | active |
| D-03 | Claude Code, Pi y Codex con subagente usan una sola regla de identidad en tools/run/termination.mjs. | Aprobado por la persona; Codex falla igual. | 2026-12-08 | active |
| D-04 | Vale la primera marca de la transcripción. | Igual que Pi; un resumen de compactación puede citar marcas de pruebas. | 2026-12-08 | active |
| D-05 | En Pi el término único se aplica en el manejador agent_settled, no en registrarCierre. | Dos pruebas existentes exigen un registro por llamada. | 2026-12-08 | active |
| D-06 | Sin handback y con texto vacío no se registra nada. | Un texto vacío no demuestra un incumplimiento. | 2026-12-08 | active |
| D-07 | Con tareas propias en segundo plano pendientes, un texto inválido no se bloquea ni se registra. | El builder está esperando, no entregando. | 2026-12-08 | active |
| D-09 | El registro de Claude Code lleva `lanzamiento: <desde>` y el hook descarta un segundo término del mismo plan y `desde` leyendo `runs.jsonl`. | Cada parada del hook es un proceso nuevo; la memoria de Pi no sirve aquí. | 2026-12-08 | active |
| D-10 | Un texto válido con tareas en segundo plano pendientes se registra; D-07 solo frena el texto inválido. | El plan fija D-07 para textos inválidos; un retorno válido ya es una entrega. | 2026-12-08 | active |
| D-08 | `coincideIdentidad` y `rutaEnRaiz` toman la raíz de `cwd` y, si falta, de `process.cwd()`; la corrección de Pi usa la misma regla. | La corrección (`agent_before_settle`) debe aceptar la ruta absoluta igual que el registro; sin `cwd` el comportamiento de las pruebas existentes no cambia. | 2026-12-08 | active |
