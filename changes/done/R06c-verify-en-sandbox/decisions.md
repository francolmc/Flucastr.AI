# Decisions — R06c-verify-en-sandbox

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Alcance: A2 y A3 mínimo; A1 como constatación. | `./verify` ya pasa en Claude Code; la persona eligió esta opción. | 2026-12-02 | active |
| D-02 | No se crea comando autorizado nuevo ni exclusión genérica. | Ningún paso de `./verify` lo exige hoy. | 2026-12-02 | active |
| D-03 | La persona corre `./verify` en Codex con un comando fijo y el planner lee el log. | El sandbox de Codex no se puede anidar desde Claude. | 2026-12-02 | active |
| D-04 | `causaSandbox` es una función aparte de `clasificar`; `clase` y `senal` no cambian (EACCES de verify sigue como `tarea`). `kit run` corta el relanzamiento cuando hay causa. | Las pruebas existentes de `tests/escalera/` fijan `clasificar` con EPERM y no pueden cambiar; el plan pide no tocar clase ni senal. | 2026-12-02 | active |
| D-05 | Las pruebas se corren con `tests/<dir>/*.test.mjs` en vez de `tests/<dir>/`. | Node v24.22.1 no resuelve un directorio como argumento de `node --test`; `./verify` ya usa el glob. | 2026-12-02 | active |
