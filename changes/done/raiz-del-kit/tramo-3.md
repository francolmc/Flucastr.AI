### Segment 3 — Story: los comandos que el kit imprime funcionan al pegarlos

Context: `tools/run/preflight.mjs:253` y `:255`, y `runtime/kit-run.mjs:283`, imprimen `node scripts/kit-preflight.mjs`; `kit-run.mjs:457` guarda `scripts/kit run`; `tools/run/prompts.mjs:28` da la ruta sin comillas; `tests/kit-run/ticket.test.mjs:30` fija esa línea.
Edge cases: ruta del kit y del proyecto con espacios; `comando_pendiente` lleva siempre `--root "<proyecto>"`; para provocarlo, un `codex` falso que escriba `EPERM` y salga 1.
Contracts to keep: la línea sigue empezando por `Kit root: <ruta>.`; la aserción de `ticket.test.mjs` sigue siendo la línea literal completa; las instrucciones aún dicen `node scripts/<x>`.
Concrete example of the expected result: `Siguiente: … node "/x/mi kit/scripts/kit-preflight.mjs" sellar <plan>`.
Do not touch: `core/**`, `docs/preflight.md`.
Open questions:
Files: `tools/run/preflight.mjs`, `runtime/kit-run.mjs`, `tools/run/prompts.mjs`
WHEN el kit imprime un comando propio THEN lleva su ruta completa entre comillas (A4).
Acceptance:
- A4: el `Siguiente:` de preflight, el error de sello de kit run, `comando_pendiente` y la línea `Kit root:` llevan la ruta entre comillas, y el comando de preflight, ejecutado desde el proyecto con el plan en su lugar, sella; check with `node --test tests/kit/comandos-impresos.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit/comandos-impresos.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 3.1 Escribe `tests/kit/comandos-impresos.test.mjs` (A4). Check: falla antes de editar; salida en Notes.
- [ ] 3.2 Imprime la ruta completa en `tools/run/preflight.mjs`, `runtime/kit-run.mjs` y `tools/run/prompts.mjs`; actualiza `tests/kit-run/ticket.test.mjs` (A4). Check: `node --test tests/kit/comandos-impresos.test.mjs`; exit 0.
- [ ] 3.3 Corre `./verify` y el resto de *Verification* (≈2 min) (A4). Check: exit 0.
Segment verification: `node --test tests/kit/comandos-impresos.test.mjs tests/kit-run/*.test.mjs` — level 1; exit 0; covers A4.

## Evidence

- A4: `node --test tests/kit/comandos-impresos.test.mjs` exit 0, 3/3.
