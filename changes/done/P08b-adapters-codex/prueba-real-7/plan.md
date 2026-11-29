---
status: partial
format: 2
branch: feature/P08b-adapters-codex
base: main
repos: [.]
executor: builder
segment: 1
type: docs
---
# Prueba real 7

## Goal
Comprobar un builder subagente con un cambio mínimo aislado.

## Scope
Solo `changes/P08b-adapters-codex/prueba-real-7/resultado.md` y este plan; se reconocen como cambios preexistentes autorizados del trabajo principal `tools/verify/codex-launcher.sh`, `core/references/planner/codex-waits.md`, `scripts/kit-termino-codex.mjs`, `tests/kit-await/codex.test.mjs` y `changes/P08b-adapters-codex/`. No alterarlos.

## Verification
`test "$(cat changes/P08b-adapters-codex/prueba-real-7/resultado.md)" = "Corrida 7 completada"` — salida 0.

## Steps
### Segment 1 — Story: Registrar una corrida
Files: `changes/P08b-adapters-codex/prueba-real-7/resultado.md`
WHEN el builder termina THEN queda el texto de la corrida (A1).
Acceptance:
- A1: existe el texto exacto; check `test "$(cat changes/P08b-adapters-codex/prueba-real-7/resultado.md)" = "Corrida 7 completada"`; exit 0.
TODO:
- [x] Escribir `Corrida 7 completada` en `changes/P08b-adapters-codex/prueba-real-7/resultado.md` (A1). Check: `test "$(cat changes/P08b-adapters-codex/prueba-real-7/resultado.md)" = "Corrida 7 completada"`; exit 0.
Segment verification: `test "$(cat changes/P08b-adapters-codex/prueba-real-7/resultado.md)" = "Corrida 7 completada"` — level 1; exit 0; covers A1.

## Evidence

- `$ test "$(cat changes/P08b-adapters-codex/prueba-real-7/resultado.md)" = "Corrida 7 completada"` — exit 0.
- `$ git diff --name-only main` — `core/references/planner/codex-waits.md`; `tools/verify/codex-launcher.sh`; exit 0. El resultado incluye código fuera de `*.md` o `docs/`.

## Notes

- Segmento 1: creado `resultado.md` con el texto requerido; diff resumido: un archivo nuevo con una línea; verificación del segmento pasó. Pausado porque el control de `type: docs` contra `main` detecta cambios preexistentes fuera del alcance documental. Retomar cuando el diff contra `main` cumpla el límite documental.
