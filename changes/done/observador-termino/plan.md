---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/observador-termino
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
memoria: 1
approved_hash: 52ccd213845f5508
---
# El observador de término registra bien los retornos

Excepción de tamaño: tres herramientas, siete decisiones y casos límite que el builder no puede deducir.

## Goal
Un retorno correcto queda `DONE` o `PAUSED` en el `runs.jsonl` del plan lanzado, con su tramo, en Claude Code, Pi y Codex. Uno que incumple sigue `INVALIDO`, y nadie escribe en el plan de otro.

## Request
1. Aceptar la ruta absoluta del plan en `ticket`.
2. Registrar con su tramo un plan con `segment:`.
3. Que un subagente no lanzado no escriba en el registro de otro plan.
4. Resolver el `exit 3` de `kit-await` con el builder ya terminado.
5. No registrar esperas en segundo plano ni dos términos por lanzamiento.
6. Que funcione en los tres agentes sin romper Pi.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A3 | done | segments 1–2 |
| 2 | A1, A3 | done | segments 1–2 |
| 3 | A4 | done | segment 2 |
| 4 | A3, A7 | done | segment 2 |
| 5 | A2, A5 | done | segments 1–2 |
| 6 | A1, A2, A6 | done | segments 1–3 |

## Exploration
Causas y evidencia: `changes/observador-termino/exploracion.md`. Reproducciones: `changes/observador-termino/repro/`.
Superficie:
- Cambia: los archivos de *Scope*.
- Puede cambiar: `tests/pi-termination/termination.test.mjs` (solo casos nuevos).
- No tocar: `runtime/`, `core/agents/`, `core/contracts/`, el instalador del hook, `changes/kit-run/`.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07
- Executor: builder, because no es un cambio pequeño; contexto y comprobaciones accesibles, sin credenciales ni despliegue.

## Scope
- Producto: `tools/run/termination.mjs`, `adapters/pi/termination.mjs`, `scripts/kit-termino-codex.mjs`, `adapters/claude-code/subagent-stop-hook.mjs`, `adapters/claude-code/subagent-transcript.mjs` (nuevo).
- Pruebas: `tests/kit-await/identidad.test.mjs` y `tests/subagent-stop/observador.test.mjs` (nuevas); `tests/subagent-stop/subagent-stop.test.mjs` (solo añadir a los 4 casos A3 del hook una transcripción con marca; sus aserciones no cambian); `tests/pi-termination/termination.test.mjs` (solo añadir).
- Documentos: `docs/kit-run.md`, `docs/como-funciona.md`.

## Verification
`node --test --test-skip-pattern="actual Pi subagent" tests/subagent-stop/*.test.mjs tests/kit-await/*.test.mjs tests/pi-termination/termination.test.mjs tests/kit-run/retorno-json.test.mjs tests/compaction/claude-termination-hook.test.mjs && ./verify` — sale 0 (≈8 min). La prueba omitida falla en el sandbox (`EROFS` en `/tmp`) ya antes de este cambio.

## Steps
### Segment 1 — Story: cada lanzamiento deja su término correcto
Context: `tools/run/termination.mjs:19-38`; `adapters/pi/termination.mjs:35-71` y `:114`; `scripts/kit-termino-codex.mjs:55-66`. Hoy comparan la ruta como texto; Codex exige además el tramo en el retorno.
Edge cases: ruta absoluta fuera del proyecto, otro plan u otro tramo explícito → siguen rechazados. Retorno sin tramo → vale el tramo lanzado (Codex: el `segment:` del plan).
Contracts to keep: `validarRetorno` y `aLineaClasica` dan lo mismo que hoy; `registrarCierre` sigue escribiendo en cada llamada (D-05); Codex sigue lanzando «identidad incorrecta».
Concrete example of the expected result: `ticket` = `<raíz>/changes/demo/plan.md`, plan con `segment: 2` → `DONE`, `tramo: 2`.
Do not touch: `adapters/claude-code/`, `runtime/`.
Files: `tools/run/termination.mjs`, `adapters/pi/termination.mjs`, `scripts/kit-termino-codex.mjs`
WHEN Pi o Codex reciben un retorno correcto THEN queda registrado con su tramo (A1, A2).
Acceptance:
- A1: ruta absoluta y JSON sin tramo se registran en Codex y Pi; otro plan, otro tramo o fuera del proyecto, no; check with `node --test tests/kit-await/identidad.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-await/identidad.test.mjs`; esperado exit distinto de 0
- A2: dos `agent_settled` del mismo lanzamiento en Pi dejan un término; check with `node --test tests/pi-termination/termination.test.mjs --test-skip-pattern="actual Pi subagent"`; expect exit 0. Falla antes: `node --test tests/pi-termination/termination.test.mjs --test-skip-pattern="actual Pi subagent"`; esperado exit distinto de 0
TODO:
- [ ] 1.1 Escribe las pruebas de A1 y A2 en `tests/kit-await/identidad.test.mjs` y `tests/pi-termination/termination.test.mjs` (base: la reproducción de Codex y Pi); pega el fallo en Notes. Check: comandos de A1 y A2; expect exit distinto de 0.
- [ ] 1.2 En `tools/run/termination.mjs`, exporta una regla única de identidad (retorno, raíz, plan, tramo) (A1). Check: `node --test tests/kit-run/retorno-json.test.mjs`; expect exit 0.
- [ ] 1.3 Úsala en `adapters/pi/termination.mjs` (registro y corrección, con `ctx?.cwd`) y `scripts/kit-termino-codex.mjs` (A1). Check: comando de A1; expect exit 0.
- [ ] 1.4 En el manejador `agent_settled` de `adapters/pi/termination.mjs`, registra una vez por plan y `desde` (A2). Check: comando de A2; expect exit 0.
Segment verification: `node --test --test-skip-pattern="actual Pi subagent" tests/kit-await/*.test.mjs tests/pi-termination/termination.test.mjs` — level 1; exit 0; covers A1, A2.

### Segment 2 — Story: cada lanzamiento deja su término correcto
Context: `adapters/claude-code/subagent-stop-hook.mjs:71-125`; el informe viaja en `SubagentHandback` y el hook solo lee `last_assistant_message`. Formas reales en `changes/observador-termino/transcripcion.md`. Este hook está activo en este repo: observa tu propia ejecución.
Edge cases: sin marca, sin `agent_transcript_path` o transcripción ilegible → no escribe ni bloquea, avisa por stderr (D-01). Texto vacío sin handback → nada (D-06). Handback inválido → `INVALIDO` sin pedir corrección. Texto inválido: con tareas propias pendientes, nada (D-07); si no, exit 2 y a la segunda `INVALIDO`.
Contracts to keep: otros `agent_type` se ignoran; `terminacion` mantiene su forma; mensaje `builder-return-invalid:`; `kit-await` no cambia.
Concrete example of the expected result: marca `segment=2` y handback JSON `done` → una línea `DONE`, `tramo: 2`, `lanzamiento: <desde>`; una segunda parada no escribe.
Do not touch: `subagent-stop-install.mjs`, `runtime/`, `changes/kit-run/`.
Files: `adapters/claude-code/subagent-stop-hook.mjs`, `adapters/claude-code/subagent-transcript.mjs`
WHEN termina un builder lanzado THEN su plan recibe un solo término; cualquier otro subagente no escribe (A3, A4, A5).
Acceptance:
- A3: handback o texto, ruta absoluta o relativa, queda `DONE`/`PAUSED` con el tramo de la marca aunque haya otro plan activo; `kit-await` sale 0 con `DONE`; check with `node --test tests/subagent-stop/observador.test.mjs`; expect exit 0. Falla antes: `node --test tests/subagent-stop/observador.test.mjs`; esperado exit distinto de 0
- A4: sin marca no se escribe en ningún plan; se elimina la búsqueda del «único plan activo»; check with `node --test tests/subagent-stop/observador.test.mjs`; expect exit 0. Falla antes: `node --test tests/subagent-stop/observador.test.mjs`; esperado exit distinto de 0
- A5: una espera no registra; dos paradas dejan un término; retorno inválido, de otro plan o tramo → `INVALIDO`; check with `node --test tests/subagent-stop/*.test.mjs`; expect exit 0. Falla antes: `node --test tests/subagent-stop/*.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 2.1 Escribe las pruebas de A3–A5 en `tests/subagent-stop/observador.test.mjs` (base: la reproducción de Claude) y pega el fallo en Notes. Check: comando de A3; expect exit distinto de 0.
- [ ] 2.2 En `subagent-transcript.mjs`, lee primera marca (D-04), último handback y tareas pendientes. Check: `node --check adapters/claude-code/subagent-transcript.mjs`; expect exit 0.
- [ ] 2.3 Reescribe la decisión de `adapters/claude-code/subagent-stop-hook.mjs` según *Edge cases* (A3–A5). Check: comando de A3; expect exit 0.
- [ ] 2.4 Añade la transcripción con marca a los 4 casos A3 de `tests/subagent-stop/subagent-stop.test.mjs`. Check: comando de A5; expect exit 0.
Segment verification: `node --test tests/subagent-stop/*.test.mjs tests/compaction/claude-termination-hook.test.mjs` — level 1; exit 0; covers A3, A4, A5.

### Segment 3 — Story: cada lanzamiento deja su término correcto
Context: `docs/kit-run.md:202-233`; `docs/como-funciona.md:6`.
Edge cases: no afirmar verificación real en Pi ni en Codex.
Contracts to keep: tabla de códigos de `kit-await`.
Concrete example of the expected result: `docs/kit-run.md` dice que sin `FLUCASTR-LAUNCH` el hook no registra.
Do not touch: `core/`, `AGENTS.md`.
Files: `docs/kit-run.md`, `docs/como-funciona.md`
Acceptance:
- A6: los documentos describen marca obligatoria, handback, un término por lanzamiento y campo `lanzamiento`; check with `grep -q SubagentHandback docs/kit-run.md`; expect exit 0.
- A7: en el lanzamiento real de este plan, el registro de corridas del cambio recibe un `DONE` con `tramo: 1`; revisión manual (planner, tras el retorno).
TODO:
- [ ] 3.1 Actualiza `docs/kit-run.md` y `docs/como-funciona.md` (A6). Check: comando de A6; expect exit 0.
- [ ] 3.2 Corre *Verification*, que incluye `tests/subagent-stop/observador.test.mjs` (≈8 min). Check: expect exit 0.
Segment verification: `grep -q SubagentHandback docs/kit-run.md` — level 1; exit 0; covers A6, A7.

## Evidence
- 1.1: `node --test tests/kit-await/identidad.test.mjs` sale 1 antes del cambio (3 de 5 fallan: Codex por «identidad incorrecta»; Pi con INVALIDO en vez de DONE); `node --test --test-skip-pattern="actual Pi subagent" tests/pi-termination/termination.test.mjs` sale 1 (A2: 3 registros en vez de 2).
- 1.2: `node --test tests/kit-run/retorno-json.test.mjs` sale 0 (11 pasan) tras exportar `coincideIdentidad` y `rutaEnRaiz` en `tools/run/termination.mjs`.
- 1.3: `node --test tests/kit-await/identidad.test.mjs` sale 0 (5 pasan) con Pi y Codex usando la regla única.
- 1.4: `node --test --test-skip-pattern="actual Pi subagent" tests/pi-termination/termination.test.mjs` sale 0 (7 pasan) con el término único por `plan` y `desde`.
- Segment verification: `node --test --test-skip-pattern="actual Pi subagent" tests/kit-await/*.test.mjs tests/pi-termination/termination.test.mjs` sale 0 (27 pasan; cubre A1 y A2).
- `./verify --cambios` sale 0 (VERIFY OK; Fingerprint 9b0641ad7db9; no es la verificación final).
- 2.1: `node --test tests/subagent-stop/observador.test.mjs` sale 1 antes del cambio (13 fallan, 3 pasan).
- 2.2: `node --check adapters/claude-code/subagent-transcript.mjs` sale 0.
- 2.3: `node --test tests/subagent-stop/observador.test.mjs` sale 0 (16 pasan) tras reescribir `adapters/claude-code/subagent-stop-hook.mjs`.
- 2.4: `node --test tests/subagent-stop/*.test.mjs` sale 0 (21 pasan) con la marca en los 4 casos A3 de `subagent-stop.test.mjs`.
- Segment verification (segmento 2): `node --test tests/subagent-stop/*.test.mjs tests/compaction/claude-termination-hook.test.mjs` sale 0 (30 pasan; cubre A3, A4, A5).
- `./verify --cambios` sale 0 (VERIFY OK; Fingerprint 47e2df448792; no es la verificación final).
- 3.1 (A6): `grep -q SubagentHandback docs/kit-run.md` sale 0; `docs/kit-run.md` y `docs/como-funciona.md` describen marca, handback, un término y `lanzamiento`.
- 3.2 (Verification final): `node --test --test-skip-pattern="actual Pi subagent" tests/subagent-stop/*.test.mjs tests/kit-await/*.test.mjs tests/pi-termination/termination.test.mjs tests/kit-run/retorno-json.test.mjs tests/compaction/claude-termination-hook.test.mjs && ./verify` sale 0 (68 pruebas pasan; VERIFY OK; 251 s; Fingerprint 16e77bed3b37).
- A7: cumplido con una diferencia. El lanzamiento real de los tramos 2 y 3 dejó una sola línea en runs.jsonl: `DONE`, `tramo: 2`, `lanzamiento: 1796744535723`; `kit-await` salió 0. El plan decía `tramo: 1`, pero la corrida del tramo 1 fue anterior al hook nuevo y no se registró.
## Notes
- Segmento 1 iniciado. Falla antes de A1 y A2 (antes de tocar código): ambos salen 1; salida completa en `$TMPDIR/falla-a1.txt` y `$TMPDIR/falla-a2.txt`.
- Pruebas nuevas: `tests/kit-await/identidad.test.mjs` (A1); añadido `A2 Pi` al final de `tests/pi-termination/termination.test.mjs`.
- Checkpoint segmento 1: cambian `tools/run/termination.mjs` (`rutaEnRaiz`, `coincideIdentidad`), `adapters/pi/termination.mjs` (identidad en registro y corrección con `ctx?.cwd`; término único por `plan`+`desde` en `agent_settled`), `scripts/kit-termino-codex.mjs` (identidad con la regla única), `tests/kit-await/identidad.test.mjs` (nuevo), `tests/pi-termination/termination.test.mjs` (solo añadido). Ningún otro archivo cambia.
- Resultado: segment verification sale 0; `./verify --cambios` sale 0. Decisión menor: D-08 en `decisions.md`.
- Incidencia: `kit-nota done 1.4` se registró dos veces en `progress.jsonl` (repetición accidental; no afecta el resultado).
- Siguiente: segmento 2 (`adapters/claude-code/`); queda para la revisión del planner. `segment:` sigue en 1 porque el lanzamiento fue solo del segmento 1; `status` queda en `in progress` (continuidad continua).
- No intentado: segmento 2 y 3, `./verify` completo (solo corresponde al último tramo).
- Segmento 2 iniciado (continuidad continua). Falla antes de A3–A5 (antes de tocar código): `node --test tests/subagent-stop/observador.test.mjs` sale 1 (13 fallan, 3 pasan; salida completa en `$TMPDIR/falla-a3.txt`). Los pasos 2.1 comprueban este fallo, no un fallo de sintaxis.
- Prueba de control: en A3 el "handback inválido" se comprueba con una sola parada (sin correction loop) para no pasar por el segundo intento.
- Checkpoint segmento 2: cambian `adapters/claude-code/subagent-stop-hook.mjs` (reescrito: marca de la transcripción, handback, un término por `desde`), `adapters/claude-code/subagent-transcript.mjs` (nuevo: marca, último handback, tareas pendientes), `tests/subagent-stop/observador.test.mjs` (nuevo), `tests/subagent-stop/subagent-stop.test.mjs` (solo `conMarca` en los 4 casos A3). Diff: el hook pasa de «único plan activo» a la marca; `runs.jsonl` gana `lanzamiento`.
- Decisiones menores: D-09 (`lanzamiento` y dedupe por plan+desde) y D-10 (texto válido con tareas pendientes se registra).
- Segmento 2 completo; continuidad continua: avanza a `segment: 3`.
- Segmento 3: `docs/kit-run.md` (párrafo del hook) y `docs/como-funciona.md` (línea de término) actualizados. Verification final sale 0 (Fingerprint 16e77bed3b37). Revisión final pendiente del planner; A7 sin ejecutar.
- Resumen para el planner: segmentos 1–3 hechos; la verificación final pasa; `status: done` lo pone el builder al cerrar la ejecución, el cierre sigue siendo del planner.
- Revisión final del planner (2026-12-08): APPROVED. A1–A7 cumplidos (A7 con la diferencia anotada en Evidence). Verificación citada: `Fingerprint: 16e77bed3b37` (`kit-verificado estado --nivel aceptacion`, exit 0). Diff dentro de *Scope*; en las 4 pruebas existentes solo se añadió la marca.
- Reproducciones: 12 de 13 pasan; «pi S6» sigue fallando por diseño (D-05: llama a `registrarCierre`, no al manejador).
- Menor, sin corregir: `docs/como-funciona.md` dice «sin lanzamientos reales verificados» y ya hubo uno; en `docs/kit-run.md` la frase «Una espera de `kit-await` no registra nada» confunde.
- Menor, sin corregir: la expresión de la marca está repetida en Pi y en `subagent-transcript.mjs`.
- Sin comprobar: Pi y Codex con lanzamiento real; integración real de Pi (`EROFS` en el sandbox).
- Cierre (2026-12-08): la persona aprobó la evidencia. `AGENTS.md` sin cambios (a 1 byte de su tope; el detalle está en `docs/`). Cambio pequeño del planner: ruta del comentario de `subagent-transcript.mjs`. Las reproducciones de `repro/` quedan como registro; desde `changes/done/` sus rutas ya no resuelven.
