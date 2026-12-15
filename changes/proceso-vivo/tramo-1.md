# Segment 1 — Estado registrado sin falsa aceptación

A1: `state.json` con tramo `hecho` produce «hecho (registrado)» en `avance.md`, no «verificado»; un paso `[x]` sigue siendo declarado por el builder. Alcance: `observability/progress/avance.mjs`, `tests/progress/avance.test.mjs` y `docs/como-funciona.md`.

## Exploration
Superficie: Cambia `observability/progress/avance.mjs`, `tests/progress/avance.test.mjs` y `docs/como-funciona.md`; no se modificaron esquemas ni otros archivos de producto.

## Evidence
- La aserción modificada falló antes del cambio por la etiqueta anterior; después, `node --test tests/progress/avance.test.mjs` pasó 10/10.
- `TMPDIR=/tmp ./verify` pasó, fingerprint `43d2cb4b589c`; `kit-verificado` confirmó nivel aceptación para la misma huella.
- Revisión APPROVED: A1 cumple; diff en alcance. Comprobación independiente del tramo: 10/10.
