---
status: done
format: 2
branch: feature/R02-evidencia-del-harness
repos: [.]
executor: builder
segment: 1
type: code
---
# R02 — Evidencia del harness

## Goal
El harness (no el builder) corre los chequeos de cada A# y check/scope/close tras cada retorno, y deja en `runs.jsonl` A#, comando, cola (≤40 líneas), exit y huella. El builder pierde la sección A4 y la obligación de escribir *Evidence*.
Excepción de tamaño: un solo tramo con 7 archivos de producto, pedido por la persona (D-01).

## Exploration
Hallazgo: `kit run` ya corre `ejecutarPuerta` (tools/run/puerta.mjs: check, scope, close) tras `verify`; si bloquea, `fallaTarea` devuelve. Falta: guardar por A# comando, cola, exit y huella (hoy solo `puerta` y `puerta_ms`). `kit-escalera --salida` rechaza DONE y el flujo por subagente no corre la puerta. `kit-check` imprime solo la última línea de la cola y `ejecutarFila` guarda 20 líneas; no expone el exit.
Superficie:
- Cambia: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/contracts/return.md`, `tools/check/ejecutar.mjs`, `runtime/kit-check.mjs`, `tools/run/puerta.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`.
- Puede cambiar (pruebas y docs): `tests/contracts/antes-de-done.test.mjs`, `tests/builder-contract.mjs`, `tests/kit-run/run.mjs`, `tests/kit-check/ejecutar.test.mjs`, `tests/escalera/cli.test.mjs`, `docs/kit-run.md`, `docs/como-funciona.md`.
- No tocar: `tools/run/escalera.mjs` (salvo que `historial` cuente mal la línea `puerta`), `scripts/*` envoltorios, `core/agents/planner.md`.
- Tamaño medido: builder.md 2938 + execute-plan 10441 = 13379 B.
- Frases literales que deben sobrevivir: «kit-verificado.mjs estado» y «Fingerprint: <12 hex>» en execute-plan (verify 8u), `core/references/builder/esperas.md` (8p), las de idioma en builder.md (agent-contracts).

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05

## Scope
`core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/contracts/return.md`, `tools/check/ejecutar.mjs`, `runtime/kit-check.mjs`, `tools/run/puerta.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`; test nuevo `tests/kit-run/evidencia.test.mjs`.
Scope ampliable para pruebas: `tests/contracts/antes-de-done.test.mjs`, `tests/builder-contract.mjs`, `tests/acceptance/kit-run.test.mjs`, `tests/kit-run/*`, `tests/kit-check/*`, `tests/escalera/*`.
Scope ampliable para documentación: `docs/kit-run.md`, `docs/como-funciona.md`.

## Verification
`./verify` — pasa de principio a fin (en el sandbox de Claude puede caer en el paso 5: correr fuera).

## Steps
### Segment 1 — Story: el harness deja la evidencia de cada A#
Files: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/contracts/return.md`, `tools/check/ejecutar.mjs`, `runtime/kit-check.mjs`, `tools/run/puerta.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `tests/kit-run/evidencia.test.mjs` (excepción D-01)
WHEN el builder devuelve DONE y un A# falla THEN el resultado es `devuelto` y runs.jsonl trae su comando y exit (A1)
WHEN la puerta pasa THEN runs.jsonl trae por A#: id, comando, cola ≤40 líneas, exit y huella (A4)
WHEN termina THEN execute-plan no nombra kit.mjs close y builder + execute-plan bajan ≥1,5 KB (A2)
Acceptance:
- A1: DONE con un A# en rojo → devuelto con comando y exit en runs.jsonl, en kit run y en kit-escalera --salida; check `node --test tests/escalera/ tests/kit-run/`; expect exit 0.
- A2: check `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md` suma ≤ 11879 y `grep -c "kit.mjs close" core/skills/execute-plan/SKILL.md` da 0; expect ambos.
- A3: check `./verify`; expect exit 0 (es la *Verification*, nivel 3, al ser el único tramo).
- A4: la puerta verde registra la lista por A#; check `node --test tests/kit-run/evidencia.test.mjs`; expect exit 0.
TODO:
- [x] Medir `wc -c` de builder.md y execute-plan y anotar los bytes antes en *Notes*. Check: `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md`; expect total 13379.
- [x] `ejecutarFila`: devolver `codigo` y cola de 40 líneas. `runtime/kit-check.mjs`: opción `--json` con `{id, estado, comando, exit, cola}` por fila; la tabla no cambia (A1). Check: `node --test tests/kit-check/`; expect exit 0.
- [x] `ejecutarPuerta`: usar `--json`, añadir `huella` (`fingerprintTree`) y `filasA` = `[{id, estado, comando, exit, cola, huella}]` al resultado; `textoParaBuilder` incluye comando y exit del A# en rojo (A1, A4). Check: `node --test tests/kit-run/ tests/acceptance/kit-run.test.mjs`; expect exit 0.
- [x] `runtime/kit-run.mjs`: guardar `puerta_a` (de `filasA`) (verde o roja); actualizar `CAMPOS_REGISTRO` de la prueba (A1, A4). Check: `node --test tests/kit-run/evidencia.test.mjs`; expect exit 0.
- [x] `runtime/kit-escalera.mjs`: `--salida` con DONE corre `ejecutarPuerta`; roja → clase tarea, señal `puerta`, registra `devuelto` con `puerta_a` y sigue la escalera  como con PAUSED; verde → línea `resultado: "puerta"` con `puerta_a` (comprobar que `historial` la ignora), y `accion=puerta; estado=pasa`. Actualizar la prueba «DONE en la salida se rechaza» (A1, A4). Check: `node --test tests/escalera/`; expect exit 0.
- [x] Recortar builder.md y execute-plan: quitar la obligación de escribir *Evidence* (sección y menciones, también `evidencia:` en la línea DONE), el puntero a return.md y la nota de Fingerprint junto a cada comando; conservar las frases literales de Exploration (A2). Check: `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md`; expect total ≤ 11879.
- [x] `core/contracts/return.md`: reescribir «Before DONE (A4)» como contrato del harness (quién corre check/scope/close y qué escribe); conservar las frases que exige `tests/contracts/antes-de-done.test.mjs` y quitar de ese test la exigencia del puntero en execute-plan (A2). Check: `node --test tests/contracts/`; expect exit 0.
- [x] Actualizar `docs/kit-run.md` y `docs/como-funciona.md` con `puerta_a` y la entrada DONE de kit-escalera. Check: `grep -c puerta_a docs/kit-run.md`; expect ≥ 1.
Segment verification: `node --test tests/escalera/ tests/kit-run/ tests/contracts/ tests/kit-check/ tests/context-size/` — level 1; exit 0; covers A1, A2, A4; A3 lo cubre la Verification.
Handoff: el flujo por subagente usa `kit-escalera.mjs <plan> --salida <archivo>`; con DONE ahora corre la puerta (ver Exploration). Un A# en rojo da `devuelto`, `clase=tarea`, `senal=puerta`. La salida final del builder al terminar: 3 líneas con bytes antes (13379) y después, más resultado de `./verify`.

## Evidence
- `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md`: antes 13379 B; después 11868 B total (≤ 11879). exit 0.
- `grep -c "kit.mjs close" core/skills/execute-plan/SKILL.md`: 0. exit 1 (sin coincidencias).
- `node --test tests/kit-check/*.test.mjs`: exit 0.
- `node --test tests/kit-run/*.test.mjs tests/acceptance/kit-run.test.mjs`: exit 0.
- `node --test tests/kit-run/evidencia.test.mjs`: 3/3 pasan, exit 0.
- `node --test tests/escalera/*.test.mjs`: exit 0.
- `node --test tests/contracts/*.test.mjs`: exit 0.
- `grep -c puerta_a docs/kit-run.md`: ≥ 1, exit 0.
- Segmento (`node --test tests/escalera/*.test.mjs tests/kit-run/*.test.mjs tests/contracts/*.test.mjs tests/kit-check/*.test.mjs tests/context-size/*.test.mjs`): 146/146, exit 0.
- `./verify` (A3): la primera corrida terminó con exit 0. La segunda escribió `VERIFY OK` y `resultado registrado: Fingerprint: f27624af7388` en `$TMPDIR/verify-out.txt`; no llegó su marca `VERIFY_EXIT=`, y su log se cortó en el paso 5b.

## Notes
- Bytes: antes 13379 (builder.md 2938 + execute-plan 10441); después 11868.
- Desviación de forma: los checks literales con directorios (`node --test tests/kit-check/`, etc.) fallan con `Cannot find module` en Node 24.22.1. Usé la forma glob (`tests/kit-check/*.test.mjs`) y la misma exit. Los checks del plan quedan sin cambiar.
- Scope usado: archivos de Scope, más pruebas en `tests/contracts/antes-de-done.test.mjs`, `tests/builder-contract.mjs`, `tests/kit-run/run.mjs`, `tests/kit-check/ejecutar.test.mjs`, `tests/escalera/cli.test.mjs`, y docs `docs/kit-run.md`, `docs/como-funciona.md`. Todos dentro de «Scope ampliable».
- `status: done` aparece en el archivo, pero no lo puse yo: apareció en disco después de mi lectura. No cerré nada ni moví el plan.
- Riesgos para revisar: `informe.mjs` excluye el resultado `puerta`; `tools/run/escalera.mjs` no se tocó (la línea verde usa `paso` nulo, que `historial` ignora); `kit-check --json` añade `motivo` y `cola`, más allá de la especificación; se quitaron el bullet de docker/navegador y el de pruebas históricas o ajenas de execute-plan.
