# Avance — registro-de-bloqueos

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 3 — el hook deja constancia de cada deny y ask · en curso

- [x] 1.1 Escribe `tests/kit/registro-eventos.test.mjs` (A1, A2, rotación) con carpetas temporales · A1, A2 · declarado 11:53
- [x] 1.2 Crea `tools/registro/eventos.mjs` con `registrar(raiz, evt)` que nunca lanza · A1, A2 · declarado 11:53
- [x] 1.3 En `guardrails/permissions-hook.mjs` llama `registrar` en deny y ask, dentro de try-catch · A1, A2 · declarado 11:53

## Tramo 2 de 3 — los comandos que fallan quedan registrados · en curso

- [x] 2.1 Escribe `tests/kit/registro-fallo.test.mjs` y `tests/kit/registro-instalacion.test.mjs` (HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales) · declarado 11:57
- [x] 2.2 Crea `adapters/claude-code/fallo-hook.mjs` con stdin acotado y `registrar` · A3 · declarado 12:00
- [x] 2.3 Crea `adapters/claude-code/install-fallo-hook.sh` (instalar, quitar, comprobar) y enlázalo en `install.sh` tras el de progreso · A4 · declarado 12:00
- [x] 2.4 Añade en `tools/uninstall/project.sh` el caso `hook-fallos)` como `hook-progreso)`, con `install-fallo-hook.sh quitar` · A4 · declarado 12:08

## Tramo 3 de 3 — `kit registro resumen` muestra qué se repite · en curso

- [x] 3.1 Escribe `tests/kit/registro-resumen.test.mjs` con un `eventos.jsonl` de ejemplo · declarado 12:10
- [x] 3.2 Crea `tools/registro/resumen.mjs` y `runtime/kit-registro.mjs` · A5, A6 · declarado 12:25
- [x] 3.3 Añade `registro` a `DESTINOS` y `USO` de `scripts/kit.mjs` · declarado 12:11
- [x] 3.4 Documenta en `docs/como-funciona.md` archivo, formato y límites · declarado 12:11

