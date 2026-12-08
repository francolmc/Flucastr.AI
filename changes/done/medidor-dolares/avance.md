# Avance — medidor-dolares

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 3 — precio en US$ de una petición · en curso

- [x] 1.1 Escribe `tests/usage/precios.test.mjs` · declarado 21:32
- [x] 1.2 Crea `scripts/precios.json` y `observability/usage/precios.mjs` · A1 · declarado 21:32
- [x] 1.3 Añade a `scripts/rates.json` `gpt-6.1-terra` (25 / 1.25 / 125) y a la expectativa A5c · declarado 21:32

## Tramo 2 de 3 — ver el gasto en US$ · pausado

- [x] 2.1 Escribe el fixture y `tests/usage/costo.test.mjs` · declarado 21:36
- [x] 2.2 Implementa opciones y cálculo en `observability/usage.mjs` y `observability/usage/claude.mjs` · A2 · declarado 21:36
- [>] 2.3 En `tools/verify/areas.json`, paso 12: añade `observability/usage.mjs`, `observability/usage/**`, `scripts/precios.json`, `scripts/rates.json`; en `tools/verify/usage-and-run.sh` corre `node --test tests/usage/*.test.mjs`; en `tools/verify/areas.json`, paso 13, añade `scripts/rates.json` · en curso 21:46
- [x] 2.4 En `tests/escalera/pasos34.test.mjs` cambia solo ese modelo de ejemplo (D-07) · declarado 21:44
- [x] 2.5 Añade a `tests/usage/costo.test.mjs` los casos de Codex y Pi; deben fallar primero (pega en Notes) y pasar tras cambiar `observability/usage.mjs` y su comentario de cabecera · declarado 21:45

## Tramo 3 de 3 — línea base de eficacia del builder · en curso

- [ ] 3.1 Escribe el fixture y `tests/usage/builder.test.mjs`
- [ ] 3.2 Crea `observability/usage/builder.mjs` y `--builder` en `observability/usage.mjs` · A3
- [x] 3.3 Actualiza la línea «Medidor de costos» de `docs/como-funciona.md` con `--cost`, `--builder`, `--until`, y di que el US$ de Codex es un mínimo (sin escrituras de caché ni tramo largo) · declarado 21:56

