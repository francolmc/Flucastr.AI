---
status: done
format: 2
branch: feature/R03-estado-en-json
repos: [.]
executor: builder
segment: 1
type: code
---
# R03 — Estado en JSON

## Goal
El builder deja de editar el plan: el estado vive en `changes/<n>/state.json`, escrito solo por el harness desde `runs.jsonl`. `handoff.md` (≤15 líneas) se genera de `state.json` y reemplaza a `notes.md`.
Excepción de tamaño: un solo tramo con más de 3 archivos de producto, pedido por la persona (D-01).

## Exploration
Hallazgo: las casillas `- [x]` las marca el builder (`execute-plan` l.41) y las leen `progreso()` (`tools/run/plan.mjs`), `kit-status.mjs`, `kit-run.mjs` (campo `hecho`) y `progress-report.md`. `notes.md` lo reescribe el builder (`builder.md` l.19, `execute-plan` l.45). `runs.jsonl` ya trae por intento: `tramo`, `resultado`, `puerta_a` (A# con estado), `terminacion.{motivo,siguiente}`; lo escriben `kit-run` y `kit-escalera`.
Superficie:
- Cambia: `tools/run/estado.mjs` (nuevo), `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `scripts/kit-status.mjs`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `tools/check/cierre.mjs`, `core/references/planner/progress-report.md`, `core/skills/plan-change/references/records.md`, `core/contracts/scope.md`.
- Puede cambiar: `tests/kit-run/*`, `tests/progress/run.mjs`, `tests/contracts/coherence.test.mjs`, `tests/kit-scope/run.mjs`, `tests/after-compact/*`, `docs/kit-run.md`, `docs/como-funciona.md`.
- No tocar: `core/agents/planner.md` (tope 8192 B), `tools/run/handoff.mjs` (otro handoff), formato de `runs.jsonl`.
- Tope: builder.md + execute-plan ≤ 13500 B (hoy 11868).

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-08

## Scope
Archivos de «Cambia»; test nuevo `tests/kit-run/estado.test.mjs`.
Scope ampliable para inventarios: `tools/check/cierre.mjs`, `runtime/kit-close.mjs`.
Scope ampliable para registros del cambio: `changes/R03-estado-en-json/*`, `state.json`, `handoff.md`, `runs.jsonl`, `plan.md`, `notes.md`.
Scope ampliable para pruebas: `tests/builder-contract.mjs`, `tests/kit-close/*`, `tests/acceptance/kit-run.test.mjs`, `tests/kit-run/*`, `tests/progress/*`, `tests/contracts/*`, `tests/kit-scope/*`, `tests/after-compact/*`.
Scope ampliable para documentación: `docs/kit-run.md`, `docs/como-funciona.md`.

## Verification
`./verify` — pasa de principio a fin (en el sandbox de Claude puede caer en el paso 5: correr fuera).

## Steps
### Segment 1 — Story: el harness escribe el estado y el builder no toca el plan
Files: `tools/run/estado.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `scripts/kit-status.mjs`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/references/planner/progress-report.md`, `core/skills/plan-change/references/records.md`, `tests/kit-run/estado.test.mjs` (excepción D-01)
WHEN corre un builder de prueba THEN `git diff` de plan.md entre antes y después del builder está vacío y `state.json` refleja el resultado (A1)
WHEN se borra `state.json` THEN el harness lo reconstruye desde `runs.jsonl` con el mismo contenido (A2)
Acceptance:
- A1: check `node --test tests/kit-run/ tests/progress/ tests/acceptance/kit-run.test.mjs`; expect exit 0; incluye que `core/agents/builder.md` y `core/skills/execute-plan/SKILL.md` no piden marcar casillas ni reescribir `notes.md`.
- A2: check `node --test tests/kit-run/estado.test.mjs`; expect exit 0.
- A3: check `./verify`; expect exit 0.
TODO:
- [x] Crear `tools/run/estado.mjs` con `reconstruir(runs)`, `escribirEstado(plan)` y `handoffTexto(estado)` (≤15 líneas) con el esquema de D-02 (A1, A2). Check: `node --test tests/kit-run/estado.test.mjs`; expect exit 0.
- [x] `runtime/kit-run.mjs` y `runtime/kit-escalera.mjs`: tras cada `registrar`, llamar `escribirEstado` (escribe `state.json` y `handoff.md`); el campo `hecho` sale de `state.json` (A1). Check: `node --test tests/kit-run/ tests/escalera/`; expect exit 0.
- [x] `scripts/kit-status.mjs`: leer `state.json` (si falta, `escribirEstado` lo reconstruye) en lugar de contar casillas; sin runs, avisa «sin estado» (A1, A2). Check: `node --test tests/progress/`; expect exit 0.
- [x] `tests/kit-run/estado.test.mjs`: builder de prueba que no edita el plan → diff vacío y `state.json` correcto; borrar `state.json` → idéntico al reconstruir (A1, A2). Check: `node --test tests/kit-run/estado.test.mjs`; expect exit 0.
- [x] `core/agents/builder.md` y `core/skills/execute-plan/SKILL.md`: quitar «marcar `- [x]`» y «reescribir `notes.md`»; el builder solo cambia código en *Scope*. Actualizar `core/references/planner/progress-report.md` y `core/skills/plan-change/references/records.md` (`handoff.md` generado) y las pruebas que citan esas frases (A1). Check: `node --test tests/contracts/ tests/context-size/ tests/kit-scope/ tests/after-compact/` y `node tests/builder-contract.mjs` (sus aserciones de casillas y notas pasan a `state.json`/`handoff.md`, D-04); expect exit 0.
- [ ] `tools/check/cierre.mjs`: contar tramos pendientes desde `state.json` (si falta, reconstruir) en vez de casillas; planes sin runs conservan el conteo viejo (D-05). Check: `node --test tests/kit-close/ tests/kit-check/`; expect exit 0.
Segment verification: `node --test tests/kit-run/ tests/progress/ tests/escalera/ tests/contracts/ tests/context-size/` — level 1; exit 0; covers A1, A2; A3 lo cubre la Verification.
Handoff: no borrar el parseo de casillas (`progreso` sigue para planes viejos). Ejemplo: tras un DONE, `state.json` = `{"version":1,"tramos":{"1":{"estado":"hecho","intentos":1,"chequeos":{"A1":"pasa"},"ultimo_motivo":null}},"next":null}`.

## Evidence
- Paso 1 (`tools/run/estado.mjs`): `node --test tests/kit-run/estado.test.mjs` → 7/7 pasan al momento del paso.
- Paso 2 (`kit-run`, `kit-escalera`): `node tests/kit-run/run.mjs` → 61/61; `node --test tests/kit-run/*.test.mjs tests/escalera/*.test.mjs` → 121/121. Caso D2 actualizado a `hecho=0/1` y `state.json` tramo 1 `pausado`.
- Paso 3 (`kit-status`): `node tests/progress/run.mjs` → 45/45 (`tramos: 1/2`; caso «sin estado» sin runs.jsonl).
- Paso 4 (builder de prueba): `node --test tests/kit-run/estado.test.mjs` → 8/8 (incluye diff del plan vacío y `state.json` correcto; reconstrucción idéntica).
- Paso 5 (`builder.md`, `execute-plan/SKILL.md`, `progress-report.md`, `records.md`, `contracts/scope.md`, `tests/contracts/coherence.test.mjs`, `tests/builder-contract.mjs` por D-04): `node tests/builder-contract.mjs` → exit 0; `node --test tests/contracts/*.test.mjs tests/context-size/*.test.mjs tests/after-compact/*.test.mjs` → 56/56; `node tests/kit-scope/run.mjs` y `node --test tests/kit-scope/alcance.test.mjs` → 50/50; `node tests/progress/run.mjs` → exit 0. builder.md + SKILL = 11868 → ≤ 13500 B (tests de tamaño pasan).
- Paso 6 (`tools/check/cierre.mjs` y cableado en `runtime/kit-close.mjs`, D-07; D-08 aplicado en `tramosPendientes`, prueba D-05 ajustada): `node --test tests/kit-close/*.mjs tests/kit-check/*.test.mjs` → 54/54, exit 0 (forma con globs; la de directorios no corre en Node 24).
- Segment verification (`node --test tests/kit-run/*.mjs tests/progress/run.mjs tests/escalera/*.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs`) → 137/137, exit 0.
- A1 (`node --test tests/kit-run/*.mjs tests/progress/*.mjs tests/acceptance/kit-run.test.mjs`) → 24/24, exit 0. A2 (`node --test tests/kit-run/estado.test.mjs`) → 8/8, exit 0.
- Verification (`./verify`) → VERIFY OK, exit 0, 38 pasos; `Fingerprint: 2dc8346eec73`.

## Notes
- Scope: el paso 5 exige editar `tests/builder-contract.mjs` (aserta las frases de `builder.md` l.19 y `execute-plan` l.41/45, paso 8j de `./verify` vía `tools/verify/codex-negative.sh`). Ese archivo no está en Scope → PAUSED motivo=scope.
- Conflicto de diseño (aviso, no bloquea el paso 4): `kit-close`/puerta exige casillas `[x]` para DONE (`tools/check/cierre.mjs`, «N casillas pendientes»). Con D-03 el builder ya no marca casillas, así que un DONE real quedaría bloqueado. Hace falta decidir antes de cerrar el segmento.
- Check del plan defectuoso en Node v24.22.1: `node --test <directorio>` falla («Cannot find module»); usar globs como `tests/kit-run/*.test.mjs`.
- `siguiente` de `terminacion` y «Pendiente» de `handoff.md` aún leen las casillas del plan; reportar en revisar.
- Checkpoint paso 5 (contrato anterior, vigente en esta sesión): casilla marcada tras comprobar; archivos en `git status`: builder.md, SKILL, progress-report.md, records.md, scope.md, coherence.test.mjs, builder-contract.mjs. Diff: aserciones de casillas y `notes.md` → evidencia, `state.json`, `handoff.md` (D-04); nueva línea 19 de builder.md citada igual en scope.md y coherence. Check: ver Evidence.
- Checkpoint paso 6 (parcial): `tools/check/cierre.mjs` acepta `estado` (`state.json` o el reconstruido de `runs.jsonl`); con él cuenta tramos del alcance no `hecho` (D-05, fila D-06 en `decisions.md`); sin él, cuenta casillas como antes. Tests nuevos en `tests/kit-close/run.mjs`.
- Scope, paso 6: falta `runtime/kit-close.mjs` (función `analizar`: leer `state.json`, o reconstruirlo con `leerRuns` y `reconstruir` de `tools/run/estado.mjs`, y pasarlo a `revisarCierre`). No está en *Scope* ni en Scope ampliable → PAUSED `motivo=scope`. Sin ese cableado el cierre sigue contando casillas en la CLI.
- Checkpoint paso 6 (pausa, motivo=design): el cableado de `runtime/kit-close.mjs` está hecho (D-07; el aviso de scope de abajo queda resuelto). Archivos tocados en esta corrida: `runtime/kit-close.mjs`, `plan.md` (status). Check del paso 6: 54/54 exit 0.
- Segment verification (forma con globs, la del directorio no corre en Node 24): `node --test tests/kit-run/*.mjs tests/progress/run.mjs tests/escalera/*.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs` → exit 1, 127/137; fallan 8 casos de `tests/kit-run/run.mjs` (en el paso 2 daba 61/61). Causa: `tools/run/puerta.mjs` corre `kit-close --resultado DONE` antes de registrar el intento, así que el tramo que se cierra no está en `state.json` y el cierre da «N tramos pendientes» (4 de los 8 lo muestran). Con D-03 las casillas tampoco se marcan, así que el DONE real quedaría bloqueado con el conteo anterior. No es un fallo de código: el diseño DONE/puerta no cierra con D-03 y D-05.
- Resuelto (D-08, este run): el fallo de `kit run` (8 casos en `tests/kit-run/run.mjs`) venía de contar el tramo que el DONE cierra; `tramosPendientes` lo excluye con DONE. Segment verification pasa 137/137.
- Paso 6 no se marca con `[x]`: el harness registra el progreso en `state.json`.
- Revisar (fuera de Cambia, no tocados): `core/skills/plan-change/SKILL.md` l.71 y `core/references/planner/planning.md` l.20 siguen diciendo `notes.md`; `execute-plan` l.23-27 y `builder.md` siguen pidiendo a la persona `status:` y checkpoints en *Notes* (los exigen `tests/builder-contract.mjs` y `tests/contracts/states.md`), mientras D-03 dice que los escribe el harness.
