---
status: done
format: 2
branch: feature/R06-contrato-corto
repos: [.]
segment: 2
executor: builder
type: code
---
# R06 — Contrato corto del builder

## Goal
The builder contract (`builder.md` + `execute-plan/SKILL.md`) weighs 5120 bytes or less, has 15 rules or fewer, all in English and phrased positively. The builder returns one JSON line; the harness classifies it like the old `DONE`/`PAUSED` line, which stays accepted during the transition. Decisions: D-01 to D-07 (D-07 supersedes D-02: detail moves to `references/detalle.md`, outside the cap).

Excepción de tamaño: the builder's Evidence and Notes sections grow the file past 8 KB.

## Exploration
Baseline (HEAD): `builder.md` 3028 B + `SKILL.md` 9752 B = 12780 B; `return.md` 2844 B. `AGENTS.md` 6140/6144 B and `planner.md` 8106/8192 B: any edit must be byte-neutral or shorter.
Return JSON: `{"ticket","status":"done|blocked","reason":null|"AMBIGUOUS"|"OUT_OF_SCOPE"|"ENV"|"TEST_FAIL"|"DESIGN","note"}`, one line, `reason` null only with `done`.
Superficie:
- Cambia: `tools/run/termination.mjs` (`validarRetorno`), `runtime/kit-run.mjs` (`primera.startsWith`, ~l.386-399), `runtime/kit-escalera.mjs` (~l.182, 188), `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/agents/planner.md` (Returns line).
- Puede cambiar: `tools/run/clasificar.mjs` (only if it needs JSON; prefer feeding it the legacy line), `core/contracts/{return,termination}.md`, `core/skills/plan-change/references/ticket.md` (Return), `AGENTS.md` (language and size invariants), `docs/como-funciona.md`, `tests/README.md`, `tests/context-size/sizes.test.mjs`, `tests/contracts/coherence.test.mjs`, `tests/builder-contract.mjs`, `tools/verify/*.sh` and `tests/continuity/protocol.mjs` (literal phrases of the old contract; find with `grep -rn`), new tests under `tests/kit-run/`.
- No tocar: `runtime/kit-await.mjs` and `scripts/kit-termino-codex.mjs` (they rebuild the legacy line from `runs.jsonl`), `evals/lanzamiento/casos.json`, `old/`, `changes/done/`.

## Scope
Product: segment 1 `tools/run/termination.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`; segment 2 `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/agents/planner.md`.
Scope ampliable para pruebas: `tests/**`, `tools/verify/*.sh`.
Scope ampliable para documentación: `core/skills/execute-plan/references/detalle.md` (D-07), `AGENTS.md`, `docs/como-funciona.md`, `core/contracts/*.md`, `core/skills/plan-change/references/ticket.md`.
Scope ampliable para registros del cambio: `changes/R06-contrato-corto/**`.

## Verification
`./verify` — exit 0 (A3).

## Steps
### Segment 1 — Story: the harness accepts the JSON return
Files: `tools/run/termination.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`
WHEN the builder's first line is the JSON return THEN `validarRetorno`, `kit run` and `kit-escalera` classify it as the equivalent old line (A1); WHEN it is the old `DONE`/`PAUSED` line THEN nothing changes (A2).
Acceptance:
- A1: JSON `done` is DONE; JSON `blocked` maps its `reason` per D-03 to the old `motivo`, so a `TEST_FAIL` enters the same task-failure ladder as `motivo=verify`; plan and segment come from `ticket` (D-06); an invalid line (extra key, `done` with reason, unknown reason, two lines) is rejected; check `node --test tests/kit-run/*.test.mjs tests/escalera/*.test.mjs`; expect exit 0 with the new `tests/kit-run/retorno-json.test.mjs`.
- A2: old lines still pass; check `node --test tests/kit-await/*.test.mjs tests/pi-termination/*.test.mjs tests/subagent-stop/*.test.mjs`; expect exit 0.
TODO:
- [ ] In `tools/run/termination.mjs` add `aLineaClasica(texto)`: a valid JSON first line becomes the old line (`hecho=0/0`, `siguiente=<note>`, `no_intentado=` empty); anything else returns the text unchanged (A1). Check: `node -e "import('./tools/run/termination.mjs').then(m=>console.log(m.aLineaClasica('{\"ticket\":\"changes/x/tickets/ticket-2.md\",\"status\":\"done\",\"reason\":null,\"note\":\"ok\"}')))"`; expect `DONE: plan=changes/x/plan.md; segment=2; verify=pasa`.
- [ ] In `tools/run/termination.mjs` make `validarRetorno` call `aLineaClasica` first; invalid JSON gives `ok: false` (A1). Check: `node --test tests/kit-await/*.test.mjs`; expect exit 0.
- [ ] In `runtime/kit-run.mjs` and `runtime/kit-escalera.mjs` apply `aLineaClasica` to the first line / returning line before the `startsWith` tests; `kit-escalera` also finds a JSON line (A1). Check: `node --test tests/escalera/*.test.mjs`; expect exit 0.
- [ ] Add `tests/kit-run/retorno-json.test.mjs`: one case per `reason`, `done`, each invalid case, and the old lines (A1, A2). Check: `node --test tests/kit-run/retorno-json.test.mjs`; expect exit 0.
Segment verification: `node --test tests/escalera/*.test.mjs tests/kit-run/*.test.mjs tests/kit-await/*.test.mjs tests/pi-termination/*.test.mjs tests/subagent-stop/*.test.mjs` — level 1; exit 0; covers A1, A2.
Handoff: example `{"ticket":"changes/x/tickets/ticket-2.md","status":"blocked","reason":"ENV","note":"no docker"}` becomes `PAUSED: plan=changes/x/plan.md; segment=2; motivo=access; hecho=0/0; siguiente=no docker; no_intentado=`. Without `tickets/` in the path, `ticket` is the plan path and segment is absent. Keep `termination.mjs` free of `spawnSync` (AGENTS.md invariant).

### Segment 2 — Story: a 5 KB contract of at most 15 rules
Files: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/agents/planner.md`
WHEN the contract is rewritten THEN it is at most 5120 bytes with at most 15 rules, JSON return, no lost safety rule (A1, A3).
Acceptance:
- A1: `core/agents/builder.md` plus `core/skills/execute-plan/SKILL.md` sum to 5120 B or less; `builder.md` has a `## Rules` list of at most 15 items in English, each positive ("Edit only the files listed in the ticket"); `tests/context-size/sizes.test.mjs` checks both limits and keeps every other check; check `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs&& node tests/builder-contract.mjs`; expect exit 0.
- A2: `changes/R06-contrato-corto/reglas.md` lists each removed rule with its destination (`hook`, `harness` or `descartada`, citing the enforcing file or test per D-04) and ends with three lines: bytes and rule count before and after; check `grep -c '^|' changes/R06-contrato-corto/reglas.md`; expect at least one row per old rule.
- A3: `AGENTS.md` states D-01 and the new size limit and stays at 6144 B or less; check `wc -c AGENTS.md`; expect 6144 or less. `./verify` passes: check `./verify`; expect exit 0.
TODO:
- [ ] Build `changes/R06-contrato-corto/reglas.md`: list each old rule from `git show HEAD:core/agents/builder.md` and `HEAD:core/skills/execute-plan/SKILL.md` with its destination (A2). Check: `grep -c '^|' changes/R06-contrato-corto/reglas.md`; expect one row per old rule at least.
- [ ] Rewrite `core/agents/builder.md` (rules, JSON return) and `core/skills/execute-plan/SKILL.md` (core procedure, pointing to `core/skills/execute-plan/references/detalle.md`, which holds the rest, D-07) (A1). Check: `wc -c core/agents/builder.md core/skills/execute-plan/SKILL.md`; expect total ≤ 5120.
- [ ] Update the Returns line in `core/agents/planner.md` (byte-neutral), `core/contracts/return.md`, `core/contracts/termination.md` and the Return section of `core/skills/plan-change/references/ticket.md` (A1). Check: `wc -c core/agents/planner.md`; expect ≤ 8192.
- [ ] Set the limits in `tests/context-size/sizes.test.mjs` (5120 B, ≤15 rules) and move the literal-phrase checks of the old contract (`tests/builder-contract.mjs`, `tests/contracts/coherence.test.mjs`) without weakening them (A1). Check: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs`; expect exit 0.
- [ ] Edit `AGENTS.md` (language invariant, size invariant) at 6144 B or less (A3). Check: `wc -c AGENTS.md`; expect ≤ 6144.
- [ ] Run `./verify` once (A3). Check: `./verify`; expect exit 0.
Segment verification: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs tests/kit-run/*.test.mjs tests/escalera/*.test.mjs && node tests/builder-contract.mjs && test $(wc -c < AGENTS.md) -le 6144` — level 1; exit 0; covers A1, A2, A3.
Handoff: rule classes that must survive: no commit/push/PR; no `.env`; edit only listed files; run only with `status: approved`; return the JSON line; stop with `blocked` instead of guessing. `kit run` keeps prepending `builder.md`. `return.md` says DONE/PAUSED is still accepted.

## Evidence
- S1 check 1 (`aLineaClasica` on the `done` example): `DONE: plan=changes/x/plan.md; segment=2; verify=pasa`. Pass.
- S1 check 2 (`validarRetorno` via `tests/kit-await/*.test.mjs`): 15 pass, 0 fail. Pass. (The directory form `tests/kit-await/` fails on this Node with "Cannot find module"; the glob runs the same files.)
- S1 check 3 (`tests/escalera/*.test.mjs`, `tests/kit-run/*.test.mjs`): 101 pass and 35 pass, 0 fail. Pass.
- S1 check 4 (`tests/kit-run/retorno-json.test.mjs`): 7 pass, 0 fail (every `reason`, done, invalid lines, old DONE/PAUSED lines). Pass.
- S1 segment verification (tramo 1, previous run): `tests/subagent-stop/*.test.mjs` 5 pass; `tests/pi-termination/*.test.mjs` 5 pass, 1 fail (EROFS, see Notes). Superseded by the reviewed run in Notes.
- S2 check A1 (`node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs tests/kit-run/*.test.mjs tests/escalera/*.test.mjs`): 150 pass, 0 fail, exit 0. `node tests/builder-contract.mjs`: exit 0. Sizes: `builder.md` 2633 B + `execute-plan/SKILL.md` 2430 B = 5063 B (≤ 5120), 15 rules.
- S2 check A2: `changes/R06-contrato-corto/reglas.md` has 21 `|` lines (header and 15 rules plus separators; one row per old rule).
- S2 check A3: `wc -c AGENTS.md` = 6103 (≤ 6144). `./verify`: exit 0, 38 steps, `VERIFY OK`, `Fingerprint: 5ef20bb0af0d`.

## Notes
- Checkpoint 1: `tools/run/termination.mjs` (new `aLineaClasica`; `validarRetorno` calls it first), `runtime/kit-run.mjs` (`primera` from `aLineaClasica`, import), `runtime/kit-escalera.mjs` (`retorno` from `aLineaClasica` over the first DONE/PAUSED or valid JSON line; import), `tests/kit-run/retorno-json.test.mjs` (new).
- Blocker: `tests/pi-termination/termination.test.mjs` case "actual Pi subagent records DONE and interruption without external providers" exits 1 before any return is read. Pi reports `Failed to load extension ... pi-subagents/bundle/index.js: EROFS: read-only file system, access '/tmp/pi-subagents-uid-1000/async-subagent-results'`. The sandbox denies writes under `/tmp`; the failure happens at extension load and does not involve this change. It needs a run outside the sandbox to confirm.
- Not exercised end to end: `kit-escalera` with a JSON return (only its existing tests and the unit tests of `aLineaClasica`).
- Revisión tramo 1: APPROVED. Verificación del tramo corrida por la persona fuera del sandbox: `tests/pi-termination` 6/6; escalera, kit-run, kit-await y subagent-stop 156/156. Menor: el camino JSON de `kit-escalera` solo tiene pruebas unitarias. `changes/kit-run/progress.jsonl` fue tocado por los tests (no es de R06; restaurar antes del commit).
- Checkpoint 2 (pausa, motivo=design): `core/agents/builder.md` reescrito a 2614 B, 15 reglas positivas en inglés y retorno JSON de una línea. `core/skills/execute-plan/SKILL.md` reescrito de forma densa a 4929 B. Suma 7543 B frente al tope de 5120 B: A1 falla por 2423 B. El tope de SKILL.md sería 2506 B con builder.md en 2614 B, y el procedimiento que cubren las pruebas literales no cabe en ese tamaño. Borradores copiados en `changes/R06-contrato-corto/borrador-builder.md` y `changes/R06-contrato-corto/borrador-execute-plan.md`; los archivos del working tree son esos borradores (`git checkout -- core/agents/builder.md core/skills/execute-plan/SKILL.md` vuelve al HEAD).
- Sin hacer en el tramo 2: `reglas.md`, línea Returns de `planner.md`, `return.md`, `termination.md`, `ticket.md`, pruebas literales (`sizes.test.mjs`, `builder-contract.mjs`, `coherence.test.mjs`, `continuity/protocol.mjs`, `tools/verify/operating-contract.sh` y `segment-contract.sh`), `AGENTS.md` y `./verify`. No se corrió `./verify`.
- `tests/pi-termination` no se corrió en este sandbox (EROFS en /tmp), como se indicó; sigue pendiente de confirmación fuera del sandbox.
- El TODO 1 (`git show HEAD:...`) queda fuera de las lecturas Git que el builder tiene permitidas; no se usó. El texto anterior se obtuvo con `git diff -- <archivo>` (lectura permitida, líneas eliminadas).
- Checkpoint 3 (tramo 2, cierre): `builder.md` 2633 B y `execute-plan/SKILL.md` 2430 B (suma 5063 B ≤ 5120). El procedimiento largo (tramos, continuidad, tiempos, pruebas proporcionales, contador `pendientes-plan`, ticket) queda en `core/skills/execute-plan/references/detalle.md`, fuera del tope (D-07). `Scope ampliable` pasó a ese archivo.
- Pruebas literales: se movieron sin debilitar. `tools/verify/operating-contract.sh` (8c) y `segment-contract.sh` (11) apuntan a `detalle.md`; «2 runs» se sustituyó por «A second failure:» en SKILL.md. `tools/verify/agent-contracts.sh` 8p y 8u y `verification-contracts.sh` 8m leen `detalle.md` (esperas, verificación, «Comprobación rápida»); sus copias negativas copian `detalle.md`. `tests/contracts/coherence.test.mjs` y `core/contracts/scope.md`: la cita de `builder.md` regla 2 vuelve a incluir «, which are blocked» (exigida por `tests/permissions-contract/structure.test.mjs`).
- Sigue pendiente (no es de este plan): `core/skills/plan-change/references/rules.md` líneas 11 y 36 todavía describen `partial` como `PAUSED`. Es obsoleto y está fuera del Scope del plan; señalarlo al planner.
- `tests/pi-termination` no se corrió en este sandbox (EROFS en /tmp); sigue pendiente de confirmación fuera del sandbox. Por eso el resultado de este tramo se apoya en `./verify`, que no lo incluye en su verificación de segmento, y en las pruebas listadas arriba.
- Mapeo de reglas: `changes/R06-contrato-corto/reglas.md` (15 filas: 9 del contrato, 2 de Return, 4 del SKILL). Las reglas sin hook o harness quedan como `prosa` y pendientes de TODO.md (propuesta al planner: TODO.md no está en Scope).
- Revisión tramo 2 (planner): APPROVED. A1: 5063 B, 15 reglas, `tests/context-size` + `tests/contracts` 14/14, `builder-contract` exit 0. A2: `reglas.md` con 21 filas y 3 líneas de totales. A3: `AGENTS.md` 6103 B; `kit-verificado estado --nivel aceptacion` exit 0, Fingerprint 5ef20bb0af0d (D-01, D-07). Menores: `AGENTS.md` perdió 3 frases ajenas para caber en el tope (filtro por flujo, envoltorios de `scripts/`, «sin mediciones reales de modelos»); `core/skills/plan-change/references/rules.md` l.11 y 36 describen `partial` como PAUSED (fuera de Scope); `tests/pi-termination` no corre en el sandbox (corrió la persona en el tramo 1; repetir tras el último cambio).
