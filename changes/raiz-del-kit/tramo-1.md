### Segment 1 — Story: desde tu proyecto, los comandos del kit funcionan

Context: `scripts/kit-verificado.mjs:166` compara con `new URL(...).pathname` (codifica espacios); `scripts/kit-termino-codex.mjs:100` y `runtime/kit-doctor.mjs:691` comparan sin resolver enlaces; el patrón bueno está en `runtime/kit-await.mjs:143`. `runtime/kit-doctor.mjs:110` corta las rutas de los hooks en cada espacio.
Edge cases: importar los módulos no ejecuta `main` ni lanza, aunque `argv[1]` no sea un archivo; comandos de hook con comillas simples, dobles, `$(cat …)` o sin comillas; script ausente sigue siendo ROTO.
Contracts to keep: salidas y códigos actuales; `kit doctor` sin `--fix` no escribe.
Concrete example of the expected result: `node "/x/mi kit/scripts/kit-verificado.mjs" estado --nivel rapida` → `verificar: motivo=sin_resultado`, exit 1 (hoy: nada, exit 0).
Do not touch: `core/**`, `guardrails/**`, `install.sh`.
Open questions:
Files: `scripts/kit-verificado.mjs`, `scripts/kit-termino-codex.mjs`, `runtime/kit-doctor.mjs`
WHEN el kit está en una ruta con espacios o tras un enlace THEN cada comando responde (A1) y `doctor` no inventa roturas (A2).
Acceptance:
- A1: desde un proyecto externo, con la copia directa y por enlace, responden con salida y código propios `kit-verificado` (estado y orden inválida), `kit-termino-codex`, `kit-doctor`, `kit-nota`, `kit-status`, `kit-await`, `kit-preflight`, `kit-escalera`, `kit-run`, `review-plan` y el lanzador kit; check with `node --test tests/kit/fuera-del-kit.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit/fuera-del-kit.test.mjs`; esperado exit distinto de 0
- A2: instalación desde la copia con espacios: `doctor` exit 0 sin ROTO; al borrar un script de hook, ROTO nombra su ruta completa; check with `node --test tests/doctor/espacios.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/espacios.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 1.1 Escribe `tests/kit/fuera-del-kit.test.mjs` (A1). Check: córrela antes de editar; falla; salida en Notes.
- [ ] 1.2 Corrige la guarda en `scripts/kit-verificado.mjs`, `scripts/kit-termino-codex.mjs` y `runtime/kit-doctor.mjs` (A1). Check: `node --test tests/kit/fuera-del-kit.test.mjs`; exit 0.
- [ ] 1.3 Escribe `tests/doctor/espacios.test.mjs` (A2). Check: falla antes de editar; salida en Notes.
- [ ] 1.4 En `runtime/kit-doctor.mjs`, lee enteras las rutas entre comillas (A2). Check: `node --test tests/doctor/*.test.mjs`; exit 0.
Segment verification: `node --test tests/kit/fuera-del-kit.test.mjs tests/doctor/*.test.mjs tests/ya-verificado/*.test.mjs tests/kit-await/*.test.mjs` — level 1; exit 0; covers A1, A2.

## Evidence

- A1: `node --test tests/kit/fuera-del-kit.test.mjs` exit 0, 3/3 pruebas (copia directa y por enlace, con espacios).
- A2: `node --test tests/doctor/espacios.test.mjs` exit 0, 2/2; `node --test tests/doctor/*.test.mjs` exit 0, 41/41.
