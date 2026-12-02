---
status: done
format: 2
branch: feature/R06b-lanzador
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# R06b — Lanzador único: `kit run` para claude, pi y codex

## Goal
`kit run --herramienta claude|pi|codex` lanza al builder como proceso hijo sin interacción. Su fin es la salida del proceso (exit + línea de retorno), nunca un modelo ni un hook. El harness corta por tiempo o inactividad, deja bitácora por intento y registra herramienta y comando sin secretos. Parte 1 de 2; R06c (`--detach`, `kit await` por pid, `planner.md`) sigue después (D-01).

Excepción de tamaño: Evidence y Notes del builder crecen con tres tramos.

## Exploration
Superficie: Cambia: `tools/run/commands.mjs` (solo codex; claude/pi lanzan «aún sin mapear»), `tools/run/profiles.mjs` (`resolverAgente` fija `codex`), `tools/run/process.mjs` (tope 45 min; sin inactividad), `tools/run/clasificar.mjs`, `runtime/kit-run.mjs` (guard «aún sin mapear»; argumento `--tool`; registro de intentos). Puede cambiar: `tests/kit-run/`, `docs/kit-run.md`. No tocar: reglas deny, `denyRead` y sandbox de P16, `guardrails/`, `adapters/`, `runtime/kit-await.mjs`, `planner.md`.
Verificado: `kit run` nunca escribe INTERRUMPIDO (solo `kit-termino-codex` y Pi); un tope se clasifica `infra`. El prompt ya entra por archivo (EOF tras el prompt), pero un permiso interactivo sigue colgando. `claude -p` en texto imprime solo al final (D-04). Flags con `--help`: claude 2.1.334 `-p --permission-mode --permission-prompts none --no-session-persistence --model --effort --tools --agent`; pi 1.7.0 `-p --no-session --model --thinking --tools` (su `--help` falla con EROFS en el sandbox; confirmar fuera); codex 0.172 igual que hoy. Modelo y esfuerzo: `scripts/resolver.mjs modelo-esfuerzo builder <claude-code|pi|codex>`.

## Scope
`tools/run/commands.mjs`, `tools/run/profiles.mjs`, `tools/run/process.mjs`, `tools/run/clasificar.mjs`, `runtime/kit-run.mjs`, `tests/kit-run/lanzador.test.mjs`, `docs/kit-run.md`.
Scope ampliable para pruebas: `tests/kit-run/run.mjs`
Scope ampliable para registros del cambio: `changes/R06b-lanzador/decisions.md`, `changes/R06b-lanzador/notes.md`, `changes/R06b-lanzador/progress.jsonl`, `changes/R06b-lanzador/progress-resumen.md`, `changes/R06b-lanzador/runs.jsonl`

## Verification
`./verify` — pasa completo; en el sandbox de Claude Code puede caer en el paso 5 (EACCES): correrlo fuera.

## Steps
### Segment 1 — Story: un comando por herramienta, sin secretos
Dependencies: Not applicable.
Contracts to keep: `KIT_RUN_BUILDER`/`KIT_RUN_REVIEWER` siguen reemplazando el ejecutable; codex no cambia sus flags; `--tool` sigue válido (D-11).
Files: `tools/run/commands.mjs`, `tools/run/profiles.mjs`, `runtime/kit-run.mjs`
WHEN se lanza con claude, pi o codex THEN el registro de intentos trae `herramienta` y `comando` sin secretos (A1)
Acceptance:
- A1: cada herramienta arma su comando (D-03, D-10); el prompt no va en `comando`; los secretos salen como `***`; check `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0 (casos `comando`).
TODO:
- [x] Mapear builder y revisor de claude (`-p`, `acceptEdits`, `--permission-prompts none`, `--model`/`--effort` de `modelo-esfuerzo`) y de pi (`-p --no-session --model --thinking`) en `tools/run/commands.mjs`; revisor solo lectura (D-02) (A1). Check: `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [x] Hacer que `resolverAgente` en `tools/run/profiles.mjs` reciba la herramienta (hoy fija `codex`) (A1). Check: mismo comando; expect exit 0.
- [x] En `runtime/kit-run.mjs`, quitar el guard «aún sin mapear», aceptar `--herramienta` (alias `--tool`) y registrar `comando` redactado (D-10, D-11) (A1). Check: mismo comando; expect exit 0.
- [x] Anotar en `docs/kit-run.md` los flags exactos de cada herramienta y que Pi quedó sin probar en real (A1). Check: `grep -c "permission-prompts" docs/kit-run.md`; expect ≥ 1.
Segment verification: `node --test tests/kit-run/lanzador.test.mjs && node tests/kit-run/run.mjs` — level 1; exit 0; covers A1.
Handoff: ejemplo esperado, con `claude` falso en el PATH que anota sus argumentos: `comando` = `claude -p --permission-mode acceptEdits --permission-prompts none --model …`, sin el prompt. El falso se pone en el PATH como hace `run.mjs` con `codex`. Sin claude/pi reales en las pruebas. No hay `--dangerously-skip-permissions` ni `--bypass` en ningún comando.

### Segment 2 — Story: el builder que se cuelga se corta y se registra
Dependencies: Segment 1 — `comando` y herramienta ya registrados.
Contracts to keep: pegado (`KIT_RUN_PEGADO`) y escalera no cambian; la puerta y el revisor corren solo tras un DONE válido.
Files: `tools/run/process.mjs`, `tools/run/clasificar.mjs`, `runtime/kit-run.mjs`
WHEN un builder falso pide entrada o no da señales THEN `kit run` lo corta dentro del tope con INTERRUMPIDO y su causa, sin procesos huérfanos (A2)
Acceptance:
- A2: tope por intento 25 min (`KIT_RUN_TOPE_MS` lo cambia) e inactividad 15 min (`KIT_RUN_INACTIVIDAD_MS`) (D-04, D-08); la causa sale `tope`, `inactividad` o `esperando_entrada` (D-05, D-06); el grupo de procesos muere; check `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0 (casos `interrumpido`).
TODO:
- [ ] En `tools/run/process.mjs`, medir actividad (bytes de salida, el archivo de progreso del cambio, huella del árbol) y matar el grupo al vencer inactividad, devolviendo la causa (D-04, D-05) (A2). Check: `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [ ] Bajar el tope del builder a 25 min en `tools/run/process.mjs` (D-08) (A2). Check: mismo comando; expect exit 0.
- [ ] En `tools/run/clasificar.mjs`, `esperando_entrada` es `entorno` y `tope`/`inactividad` son `infra` (D-06) (A2). Check: mismo comando; expect exit 0.
- [ ] En `runtime/kit-run.mjs`, registrar el resultado INTERRUMPIDO con `detalle: causa=…` y pasar a la escalera existente (D-06) (A2). Check: mismo comando; expect exit 0.
Segment verification: `node --test tests/kit-run/lanzador.test.mjs && node tests/kit-run/run.mjs` — level 1; exit 0; covers A2.
Handoff: ejemplo: el falso imprime `¿Continuar? [y/N]` y duerme; con `KIT_RUN_INACTIVIDAD_MS=1500` `kit run` termina con `causa=esperando_entrada`, y `pgrep` del falso no encuentra nada. Prueba de sensibilidad: un falso que sí escribe archivos cada segundo NO se corta. Los casos de `run.mjs` con `KIT_RUN_TOPE_MS` siguen igual.

### Segment 3 — Story: el fin es la salida del proceso, con bitácora
Dependencies: Segment 2 — corte e INTERRUMPIDO.
Files: `runtime/kit-run.mjs`, `tools/run/process.mjs`
WHEN el builder sale con exit 0 sin línea de retorno THEN se registra INVALIDO, nunca done, y su salida queda en `changes/<n>/builder-<ticket>-<intento>.log` (A3)
Acceptance:
- A3: exit 0 sin línea válida da INVALIDO y exit 1 (D-07); el registro guarda solo la cola y la ruta del log (D-09); check `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0 (casos `invalido`, `bitacora`).
- A4: `./verify` pasa (incluye los topes de tamaño); check `./verify`; expect exit 0.
TODO:
- [ ] En `runtime/kit-run.mjs`, escribir la salida del builder a `changes/<n>/builder-<ticket>-<intento>.log` y guardar en el registro del intento solo la cola de 1500 caracteres y la ruta (D-09) (A3). Check: `node --test tests/kit-run/lanzador.test.mjs`; expect exit 0.
- [ ] En `runtime/kit-run.mjs`, un exit 0 sin línea de retorno válida registra `INVALIDO` y devuelve exit 1 (D-07) (A3). Check: mismo comando; expect exit 0.
- [ ] Mover a `docs/kit-run.md` la tabla de causas de INTERRUMPIDO y los tres topes (A3). Check: `grep -c "esperando_entrada" docs/kit-run.md`; expect ≥ 1.
Segment verification: `node --test tests/kit-run/lanzador.test.mjs && node tests/kit-run/run.mjs` — level 1; exit 0; covers A3, A4.
Handoff: ejemplo: un falso que imprime «hecho» y sale 0 → `INVALIDO: plan=…; detalle=…`, estado del plan `partial`, nunca `done`. A6 (manual, Orca): un ticket real con Claude Code y otro con Pi terminan solos; no es parte de la verificación del builder.

## Evidence
- TODO 1 (commands.mjs: claude y pi, revisor solo lectura): `node --test tests/kit-run/lanzador.test.mjs` exit 0, 12/12 pasan.
- TODO 2 (profiles.mjs: resolverAgente recibe la herramienta): mismo comando, exit 0.
- TODO 3 (runtime/kit-run.mjs: sin guard «aún sin mapear», `--herramienta` con alias `--tool`, `comando` en el registro): mismo comando, exit 0; casos `comando` de claude, pi y codex.
- TODO 4 (docs/kit-run.md: flags por herramienta, Pi sin probar): `grep -c "permission-prompts" docs/kit-run.md` → 2.
- Segment verification: `node --test tests/kit-run/lanzador.test.mjs && node tests/kit-run/run.mjs`: exit 0 (lanzador 12/12; run.mjs 61 casos ok, sin fallos; duración real de run.mjs ≈ 50 s). Mismo resultado para `tests/kit-run/*.test.mjs` y `tests/compaction/kit-run.test.mjs`.
- Final `./verify`: no se corre; el segmento 1 no es el último.
- Segmento 3 (A3, A4): `node --test tests/kit-run/lanzador.test.mjs`: exit 0, 18/18 pasan (16 de A1 y A2 más los casos `invalido` y `bitacora`). `node tests/kit-run/run.mjs`: exit 0, «kit-run: 61 casos pasaron», sin FALLO. Los demás `tests/kit-run/*.test.mjs`, `tests/compaction/kit-run.test.mjs`, `tests/escalera/paso0.test.mjs`, `tests/runs-report/run.mjs` y `tests/evals-builder/*.test.mjs` terminan con exit 0.
- A4 `./verify` (completo, último tramo): exit 0, «VERIFY OK», `Fingerprint: 44acd365895c`, 38 pasos. Detalle en `pruebas/.temporales/verify.log`.
- Tabla de causas de INTERRUMPIDO, los tres topes, la bitácora y el retorno INVALIDO documentados en `docs/kit-run.md` (secciones «Cortes y topes» y «Bitácora y retorno INVALIDO»; campos `herramienta`, `comando`, `builder_log`, `builder_cola` en «Registro de intentos»).
- Segmento 2 (A2): `node --test tests/kit-run/lanzador.test.mjs`: exit 0, 16/16 pasan (12 de A1 y 4 del bloque «kit run corta al builder que no avanza (A2)», casos `interrumpido`: silencio sin pregunta = inactividad y agota la escalera; tope de 25 min con `KIT_RUN_TOPE_MS` deja `causa=tope`; pregunta = esperando_entrada; el proceso del grupo muere, verificado con `vivo(pid)`; y la sensibilidad: un builder que escribe progreso no se corta).
- Segment verification (segmento 2): `node --test tests/kit-run/lanzador.test.mjs && node tests/kit-run/run.mjs`: exit 0; run.mjs termina con «kit-run: 61 casos pasaron», sin FALLO (D4 «comando declarado largo: ./verify en curso sin escribir no se corta» pasa). Duración ≈ 50 s.

## Notes
- Segmento 1 completo (story «un comando por herramienta, sin secretos»). Archivos cambiados: `tools/run/commands.mjs` (mapeo claude/pi/codex y `comandoRegistro`, con redacción de secretos), `tools/run/profiles.mjs` (`resolverAgente` y `resolverRevisorKit` reciben la herramienta), `runtime/kit-run.mjs` (guard fuera, `--herramienta`/`--tool`, `comando` en cada intento), `tests/kit-run/lanzador.test.mjs` (nuevo, A1), `tests/kit-run/run.mjs` (ampliable: `comando` en CAMPOS_REGISTRO y `--herramienta` ya no es opción rechazada), `docs/kit-run.md` (tabla de flags y Pi sin probar).
- Diff: 5 archivos del kit modificados + 1 prueba nueva; sin cambios en reglas deny, `guardrails/`, `adapters/`, `runtime/kit-await.mjs` ni `planner.md`.
- Decisiones menores en `decisions.md`: D-12 (mapeo de herramienta en resolutores), D-13 (flags del revisor; nombres de Pi sin confirmar), D-14 (KIT_RUN_* reemplazan solo el ejecutable), D-15 (expectativas del arnés cambiadas a propósito).
- Pendiente para el planner: `segment: 2` y reaprobar. El segmento 2 es otra historia (corte por inactividad, INTERRUMPIDO); no se continuó por la regla de historia. Segmento 3 después. Los TODO de tope de 25 min (D-08) y `docs/kit-run.md` (tabla de causas) siguen pendientes allí.
- No probado con claude ni pi reales (solo falsos en el PATH). A6 manual queda fuera del builder.
- Planner, tramo 1 revisado: A1 cumple (lanzador 12/12, run.mjs 61 casos, exit 0 repetido por el planner). `kit-verificado` dio huella_distinta; se reejecutó la verificación del tramo. `changes/kit-run/progress.jsonl` cambió por el hook de progreso, no por el builder. Pendiente real: confirmar flags de Pi y `--agent builder` en Orca (A6).
- Checkpoint segmento 2 (builder): corte por inactividad, tope y espera de entrada en `runtime/kit-run.mjs` (`vigilanteInactividad`, `vigilarBuilder`, `causaCorte`, registro `INTERRUMPIDO` con `detalle: causa=…` solo en el intento final), `tools/run/process.mjs` (tope 25 min, `INACTIVIDAD_MS` 15 min, `inactividadMs()`, bytes y cola al vigilante), `tools/run/clasificar.mjs` (`causaInterrupcion`, `esperaEntrada`; esperando_entrada es entorno, tope e inactividad son infra), `tests/kit-run/lanzador.test.mjs` (bloque A2, 4 casos). Se añadió un límite de 30 s a la huella del árbol (D-17) para que el sondeo de pegado de D4 no falle; el fallo venía de que cada sondeo de 200 ms ejecutaba git. Decisiones D-16 y D-17 en `decisions.md`.
- Segmento 3 pendiente (bitácora y tablas de `docs/kit-run.md`, causas `INVALIDO` e `INTERRUMPIDO`); no iniciado en este run.
- Checkpoint segmento 3 (builder, último tramo): bitácora `changes/<n>/builder-<ticket>-<intento>.log` con la salida completa; el registro guarda `builder_log` y `builder_cola` (1500 caracteres) en `runtime/kit-run.mjs` (`escribirBitacora`, `COLA_REGISTRO`); exit 0 sin retorno válido da `INVALIDO` (`intento.senal = retorno_invalido`, clase entorno, sin relanzar), con `terminacion.resultado: INVALIDO` y salida `INVALIDO: plan=…; detalle=retorno_invalido; log=…` con exit 1; cabecera y tope de 25 min del builder actualizados. Archivos: `runtime/kit-run.mjs`, `tests/kit-run/lanzador.test.mjs` (casos `invalido` y `bitacora`), `tests/kit-run/run.mjs` (ampliable: `CAMPOS_REGISTRO` con `builder_log` y `builder_cola`), `docs/kit-run.md`. `tools/run/process.mjs` no cambió: el tope de 25 min ya estaba y la bitácora no lo necesita. Decisiones D-18, D-19 y D-20 en `decisions.md`.
- Sin ejecutar con claude ni pi reales (solo falsos en el PATH); A6 manual (Orca) queda fuera del builder.
- Una herramienta de la fase de verificación (`kit-verificado estado`) se llamó con un nivel inválido antes de la verificación; no cambió nada y la verificación final se corrió una sola vez.
- Planner, tramo 2 revisado: A2 cumple (lanzador 16/16, run.mjs 61 casos, exit 0 repetido por el planner; incluye sensibilidad y sin huérfanos). D-16: INTERRUMPIDO solo en el intento final; los intermedios quedan `devuelto` con la causa en `senal` (aceptado).
