# Decisions — R02-evidencia-del-harness

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Un solo tramo con `Excepción de tamaño` (7 archivos de producto) | La persona lo pidió así | 2026-12-01 | active |
| D-02 | `kit-escalera --salida` acepta DONE y corre la puerta; es la entrada del flujo por subagente | Un solo punto de entrada; la persona lo eligió | 2026-12-01 | active |
| D-03 | La evidencia va en el registro del intento como `puerta_a` (A#, comando, cola ≤40 líneas, exit, huella) | Reutiliza `runs.jsonl` sin archivo nuevo | 2026-12-01 | active |
| D-04 | `kit-check --json` expone exit y cola; la tabla actual no cambia | Compatibilidad con quien lee la tabla | 2026-12-01 | active |
| D-05 | `return.md` se queda como contrato del harness; el builder deja de citarlo | Pedido en el cambio | 2026-12-01 | active |
