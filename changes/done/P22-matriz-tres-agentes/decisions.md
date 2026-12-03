# Decisions — P22-matriz-tres-agentes

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Seguir con lo implementado (P16, P19, P21, R08); lo atribuible a P18/P20 se marca `no verificado: no implementado`. | Respuesta de la persona; P17 lo absorbió R08 y P18/P20 no existen. | 2026-12-02 | active |
| D-02 | Permisos, preguntas y resultado se anotan a mano en `corridas.jsonl`; intentos y minutos se leen de `runs.jsonl` cuando hay; lo que falte es `no verificado`. | Respuesta de la persona; `runs.jsonl` no guarda permisos ni preguntas. | 2026-12-02 | active |
| D-03 | Paso nuevo 30 en `./verify` para `tests/evals-lanzamiento`, con `areas.json` y `lista.test.mjs` ajustados. | Respuesta de la persona; así A4 cubre A1. | 2026-12-02 | active |
| D-04 | El cierre se llama `scripts/kit close`; `kit cerrar` no existe y no se crea alias. | Verificado en `scripts/kit.mjs`. | 2026-12-02 | active |
| D-05 | `tests/verify-niveles/clon.mjs` no copia dispositivos, FIFO ni sockets (p. ej. los que el sandbox deja en `.claude/`). | `cpSync` fallaba con EACCES en `.claude/loop.md` y rompía 8 pruebas antes de tocar nada; el archivo está en el alcance ampliable `tests/verify-niveles/**`. | 2026-12-02 | active |
| D-06 | `tests/verify-niveles/lista.test.mjs` lee la línea base de P19 desde `changes/done/P19-verify-por-niveles/pasos-antes.txt` y espera 39 + `30`. | La línea base se movió a `changes/done/` al cerrar P19; la ruta vieja no existe. | 2026-12-02 | active |
| D-07 | La verificación de segmento escrita como `node --test tests/kit tests/verify-niveles` no corre en Node 24 (no admite directorios); se usan los globs `tests/kit/*.test.mjs tests/verify-niveles/*.test.mjs`, que son los mismos archivos. | Verificado: el comando literal falla con `Cannot find module` sobre el directorio, también antes de este cambio. El planner debe corregir el texto del plan. | 2026-12-02 | active |
| D-08 | `preparar.mjs` pone el plan en el commit base de cada repo semilla. | `kit-scope` necesita una versión previa del plan para contrastar; sin ella sale 3 (no verificable). | 2026-12-02 | active |
