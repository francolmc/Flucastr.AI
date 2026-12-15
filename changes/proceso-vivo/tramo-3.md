# Segment 3 — Progreso declarado sin inferencias falsas

A3: `kit estado` muestra paso y A# únicamente con evento explícito válido del builder, o sin dato; no deduce pasos de comandos. Admite pasos de `tramo-N.md`. Alcance: `observability/progress/linea.mjs`, `tests/progress/linea.test.mjs`, `docs/como-funciona.md`.

## Exploration
Superficie: Cambia los tres archivos indicados; no modifica capturas ni esquema de eventos. El contador puede mostrar «tramo 3 de 1» cuando faltan secciones; no acredita aceptación y queda pendiente de B15.4.

## Evidence
- El primer intento pasó verificaciones pero se devolvió: con pasos en `tramo-3.md`, el evento válido mostraba «paso sin dato». Intento y punto de control conservados en `runs.jsonl`.
- La regresión integrada `kit-nota` → `kit estado` falló antes de la corrección y pasó después; revisión independiente 27/27.
- `TMPDIR=/tmp ./verify` pasó con huella `9ec7a3358d10`, confirmada en nivel aceptación; `node tests/progress/run.mjs` pasó 45 casos.
- Revisión APPROVED del tramo; no demuestra uso en sesión real. B15.6 sigue pendiente.
