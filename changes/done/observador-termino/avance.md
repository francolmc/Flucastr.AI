# Avance — observador-termino

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 3 — cada lanzamiento deja su término correcto · en curso

- [x] 1.1 Escribe las pruebas de A1 y A2 en `tests/kit-await/identidad.test.mjs` y `tests/pi-termination/termination.test.mjs` (base: la reproducción de Codex y Pi); pega el fallo en Notes · A1, A2 · declarado 12:38
- [x] 1.2 En `tools/run/termination.mjs`, exporta una regla única de identidad (retorno, raíz, plan, tramo) · A1 · declarado 12:39
- [x] 1.3 Úsala en `adapters/pi/termination.mjs` (registro y corrección, con `ctx?.cwd`) y `scripts/kit-termino-codex.mjs` · A1 · declarado 12:39
- [x] 1.4 En el manejador `agent_settled` de `adapters/pi/termination.mjs`, registra una vez por plan y `desde` · A2 · declarado 12:41

## Tramo 2 de 3 — cada lanzamiento deja su término correcto · en curso

- [x] 2.1 Escribe las pruebas de A3–A5 en `tests/subagent-stop/observador.test.mjs` (base: la reproducción de Claude) y pega el fallo en Notes · A3, A5 · declarado 12:44
- [x] 2.2 En `subagent-transcript.mjs`, lee primera marca (D-04), último handback y tareas pendientes · declarado 12:44
- [x] 2.3 Reescribe la decisión de `adapters/claude-code/subagent-stop-hook.mjs` según *Edge cases* (A3–A5) · A3, A5 · declarado 12:46
- [x] 2.4 Añade la transcripción con marca a los 4 casos A3 de `tests/subagent-stop/subagent-stop.test.mjs` · A3 · declarado 12:46

## Tramo 3 de 3 — cada lanzamiento deja su término correcto · en curso

- [x] 3.1 Actualiza `docs/kit-run.md` y `docs/como-funciona.md` · A6 · declarado 12:48
- [x] 3.2 Corre *Verification*, que incluye `tests/subagent-stop/observador.test.mjs` (≈8 min) · declarado 12:53

