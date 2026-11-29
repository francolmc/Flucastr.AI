# Tramo 2 — Espera alternativa y prueba real

## Steps
### Segment 2 — Story: Espera alternativa y prueba real
Dependencies: Segment 1 — instalación comprobada para lanzar el builder real.
Scope: `scripts/kit-termino-codex.mjs`, `core/references/planner/codex-waits.md`, `tests/kit-await/codex.test.mjs` y evidencia del cambio.
Files: `scripts/kit-termino-codex.mjs`, `core/references/planner/codex-waits.md`
WHEN el planner recibe el retorno del subagente Codex y termina su revisión THEN registra el resultado y `kit-await` entrega el veredicto correspondiente al contrato de `kit run` (A2); check `node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs`, salida 0.
WHEN se ejecutan cinco corridas reales con el builder como subagente THEN cada resultado y su evidencia quedan registrados (A3).
Acceptance:
- A2: DONE solo tras revisión aprobada; PAUSED, INVALIDO e interrupción observada conservan sus resultados, identidad de plan/tramo y fechas; errores de escritura no dan éxito; timeout no es interrupción. Check: `node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs` — exit 0.
- A3: procedimiento reproducible y cinco corridas reales independientes con versión, fecha, plan mínimo, rol builder efectivamente seleccionado, retorno, revisión, salida `kit-await` y referencia verificable por corrida; check: revisión manual de `changes/P08b-adapters-codex/evidencia-real.md`.
- [x] Implementar `scripts/kit-termino-codex.mjs` usando `tools/run/termination.mjs`, validando retorno, plan y tramo y registrando solo un resultado terminal observado tras revisión (A2). Check: `node --test tests/kit-await/*.test.mjs`; salida 0.
- [x] Añadir pruebas de integración en `tests/kit-await/codex.test.mjs` para cada resultado, retorno inválido, identidad incorrecta, escritura fallida y revisión no aprobada; comparar con contrato de `kit run` (A2). Check: `node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs`; salida 0.
- [x] Documentar en `core/references/planner/codex-waits.md` comandos concretos, captura de fecha, registro y revisión; mantener `kit run` por defecto (A2). Check: `rg 'kit run|kit-await|kit-termino-codex' core/references/planner/codex-waits.md`; tres presentes.
- [x] Documentar en `changes/P08b-adapters-codex/evidencia-real.md` el procedimiento con plan mínimo aislado y realizar cinco corridas reales (A3). Check: `node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-11/plan.md --desde 1795951076649 --tramo 1 --hasta 1`; revisar manualmente las cinco referencias y sus registros.
Segment verification: `node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs` — level 1; exit 0; covers A2; A3 es manual.


## Evidence

### A2

$ node --test tests/kit-await/*.test.mjs
✔ tests/kit-await/await.test.mjs (77.821638ms)
✔ tests/kit-await/codex.test.mjs (51.898303ms)
✔ tests/kit-await/contract.test.mjs (52.85194ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 85.347188
exit 0

$ node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 1148.59438
exit 0

$ node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 1112.533968
exit 0

$ node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs
✔ tests/kit-await/await.test.mjs (86.003098ms)
✔ tests/kit-await/codex.test.mjs (57.837542ms)
✔ tests/kit-await/contract.test.mjs (58.114086ms)
✔ tests/kit-run/pegado.test.mjs (1060.915244ms)
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 1130.767927
exit 0

### A3

Revisión manual de `changes/P08b-adapters-codex/evidencia-real.md`: contiene cinco sesiones independientes fechadas, cinco planes mínimos y sus `runs.jsonl`, eventos `spawn_agent` con `agent_type=builder` y referencias de sesión, retornos DONE, revisiones APPROVED y resultados `kit-await` con salida 0. No contiene credenciales. La carga desde una ruta TOML específica sigue declarada como no verificada.

A3 — consulta de los cinco registros reales ya existentes:

$ node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-11/plan.md --desde 1795951076649 --tramo 1 --hasta 1 && node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-12/plan.md --desde 1795951158990 --tramo 1 --hasta 1 && node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-13/plan.md --desde 1795951241502 --tramo 1 --hasta 1 && node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-14/plan.md --desde 1795951305404 --tramo 1 --hasta 1 && node scripts/kit-await.mjs changes/P08b-adapters-codex/prueba-real-15/plan.md --desde 1795951382691 --tramo 1 --hasta 1
DONE: plan=changes/P08b-adapters-codex/prueba-real-11/plan.md; segment=1; verify=pasa
DONE: plan=changes/P08b-adapters-codex/prueba-real-12/plan.md; segment=1; verify=pasa
DONE: plan=changes/P08b-adapters-codex/prueba-real-13/plan.md; segment=1; verify=pasa
DONE: plan=changes/P08b-adapters-codex/prueba-real-14/plan.md; segment=1; verify=pasa
DONE: plan=changes/P08b-adapters-codex/prueba-real-15/plan.md; segment=1; verify=pasa
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: f909ed596f1e
VERIFY OK
exit 0

$ node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs
✔ tests/kit-await/await.test.mjs (83.168571ms)
✔ tests/kit-await/codex.test.mjs (50.321194ms)
✔ tests/kit-await/contract.test.mjs (55.706476ms)
✔ tests/kit-run/pegado.test.mjs (1050.360572ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1112.074811
exit 0

$ ./verify
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: f909ed596f1e
VERIFY OK
exit 0

$ rg 'kit run|kit-await|kit-termino-codex' core/references/planner/codex-waits.md
node scripts/kit-termino-codex.mjs <plan.md> --retorno 'DONE: plan=<relative plan>; segment=<n>; verify=pasa' --revision APPROVED
node scripts/kit-await.mjs <plan.md> --desde <desde> --tramo <n>
Pass the builder's exact first line to `--retorno`; use `--revision PAUSED` when the final review does not approve a `DONE` return. A valid `PAUSED` return keeps its reason and progress fields. Invalid returns are recorded as `INVALIDO`; mismatched plan or segment identities are rejected without writing. Use `--interrupcion-observada` only when the launcher actually observed an interruption. A timeout is not an interruption; leave the run unregistered and report `EN_CURSO` from `kit-await`. The command appends a final attempt to the plan's `runs.jsonl`, with the observed outcome and UTC write date. Repeat the procedure with a fresh timestamp for each independent run.
   - While plan checkboxes or `git status` change, the builder is progressing; interrupt only after its declared deadline, and read the end of its session before relaunching to learn why it stopped. Wait once for a long interval; do not query status with `send_message`, since each call rereads context. In Codex, use `wait_agent` with `timeout_ms: 3600000`. Never loop with `sleep`, `tail`, or status polling. If the user writes while the builder is active, answer in one line and resume waiting in the same turn; do not end the turn while its return is pending.
     - In Codex, run *Verification* directly with `exec_command` (no `bash -lc` and no `> log`). If it returns “Script running with cell ID N”, call `wait` once with that `cell_id` and `yield_time_ms: 300000`; repeat only while it still says “Script running”. These waits do not count toward the call budget. If `exec_command` returns a `session_id`, make one `write_stdin` call with empty `chars` and `yield_time_ms: 1800000`; repeat only while the command still runs, never every few seconds. Do not poll with `tail` or repeated short `write_stdin` calls. Do not return `PAUSED` while `verify` is still running; use it only if verification fails or 30 minutes total have elapsed.
Add `FLUCASTR-LAUNCH: plan=<relative plan>; segment=<n>; desde=<epoch-ms>` as its own line in the builder task, using one `Date.now()` value. Then run `node scripts/kit-await.mjs <plan> --desde <same value> --tramo <n>`. Repeat that wait only after `EN_CURSO`; the builder extension records `DONE`, `PAUSED`, `INVALIDO`, or an interruption Pi actually observed. A timeout alone is not an interruption.
Install/check Claude's `SubagentStop` hook before launching a Claude builder. Capture one `Date.now()` value before launch and include `FLUCASTR-LAUNCH: plan=<relative plan>; segment=<n>; desde=<epoch-ms>` as its own task line. Run `node scripts/kit-await.mjs <plan> --desde <same value> --tramo <n>` after launch; repeat only after `EN_CURSO`. The hook records the builder's validated return.
exit 0

## Notes

- Checkpoint segmento 2: A2 y A3 revisados y completos; evidencia-real.md referencia los cinco planes, registros `runs.jsonl`, sesiones y eventos de selección efectiva de `builder`; limita la afirmación sobre la carga del TOML porque no se observó su ruta. Diff: evidencia del cambio y esta casilla. Suite del segmento pasó (exit 0).

- Checkpoint segmento 2: A2 implementado y comprobado; `kit-termino-codex` valida retorno e identidad y usa el contrato compartido de `runs.jsonl`. Pruebas kit-await y kit-run y `./verify` pasaron (Fingerprint: f909ed596f1e). `pendientes-plan` sobre `plan.md`: 0; el TODO de A3 vive en este archivo y sigue sin marcarse. Documentación de registro explícito quedó en la referencia del planner y en evidencia-real. A3 está pendiente: cinco corridas reales con rol builder subagente, imposible iniciarlas bajo el límite del builder de no llamar a otros agentes. Retomar en el TODO de A3 cuando esas corridas puedan ejecutarse.
- Checkpoint segmento 2: `scripts/kit-termino-codex.mjs`, `core/references/planner/codex-waits.md`, pruebas y evidencia revisados; diff resumen: registro manual tras revisión, prueba integrada y procedimiento documentado. La suite del tramo pasó (`node --test tests/kit-await/*.test.mjs tests/kit-run/*.test.mjs`, exit 0); `./verify` pasó con Fingerprint `f909ed596f1e`. `pendientes-plan` sobre `tramo-2.md`: 1. A3 tiene cinco corridas con resultado DONE, pero tres no verifican por separado que se seleccionara efectivamente el rol builder; queda pendiente verificar ese dato y la referencia por corrida. No puedo lanzar otros agentes bajo el contrato del builder.
- Reanudación: continuar el TODO A3 de `tramo-2.md`; completar evidencia verificable de la selección efectiva del rol builder y referencia para las cinco corridas, sin inferirla de la instrucción del prompt. A2 permanece comprobado.
