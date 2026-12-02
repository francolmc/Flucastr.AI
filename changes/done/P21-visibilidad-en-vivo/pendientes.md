# Pendientes fuera de Scope — P21-visibilidad-en-vivo

- Los lectores de Codex y Pi (`memory/progress/lector-codex.mjs`, `lector-pi.mjs`) llaman a `evento()`, que sella con la hora de captura. El «hace N s» de `kit estado` para esas herramientas es la hora de captura, no la de la última actividad de la sesión (D-08). Arreglo: pasar la marca de tiempo de la sesión a cada evento (fuera de Scope de P21).
- `node --test <directorio>/` no funciona en Node 24: los planes deben usar globs `tests/<dir>/*.test.mjs` (D-09).
- `tests/verify-niveles/`: A2 y A7 fallan por EACCES al copiar `.claude/loop.md` en el sandbox; A4 y A5 leen `changes/P19-verify-por-niveles/pasos-antes.txt`, que no existe. Ninguno viene de P21.
