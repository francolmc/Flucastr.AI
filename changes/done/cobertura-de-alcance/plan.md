---
status: done
format: 2
branch: feature/cobertura-de-alcance
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# Cobertura de alcance (1/2): formato y regla

## Goal
Todo plan nuevo declara `## Request` (lo pedido, numerado) y `## Coverage` (item, scope, status, where). Lo que no cabe en el tope queda como filas `pending` en el mismo plan, no en un segundo plan. D-01 a D-04.

## Exploration
Superficie:
- Cambia: `core/skills/plan-change/SKILL.md` (6127/6144 B; línea 82 «split the work into two plans»), `core/skills/plan-change/references/cobertura.md` (nuevo), `core/skills/plan-change/references/template.md` y `templates/plan.md` (2506 B, idénticos; ≤ 3072), `core/agents/planner.md` (8176/8192; línea 65 cita `core/references/planner/`), `core/references/planner/cobertura.md` (nuevo), `docs/como-funciona.md`.
- Puede cambiar: ninguno.
- No tocar: `AGENTS.md`, `scripts/review-plan.mjs`, `tools/check/cierre.mjs`, `tools/check/alcance.mjs`, `runtime/kit-doctor.mjs`.
- Pruebas que lo miden: `tests/context-size/sizes.test.mjs` (tamaños y referencias nombradas existen), `tests/kit-scope/alcance.test.mjs` A3 (la plantilla conserva la línea `Scope ampliable`), `cmp` de plantillas en `tools/verify/`. Hay frases literales en `tests/contracts/`, `tests/continuity/` y `tests/builder-contract.mjs`: no se recortan.

## Scope
`core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/cobertura.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`, `core/agents/planner.md`, `core/references/planner/cobertura.md`, `docs/como-funciona.md`.
Scope ampliable para registros del cambio: `changes/cobertura-de-alcance/**`

## Verification
`node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs tests/structure/*.test.mjs && ./verify` — exit 0.

## Steps
Tramo 1 (done, A1–A2): ver `changes/cobertura-de-alcance/tramo-1.md`.

Tramo 2 (done, A3–A4): ver `changes/cobertura-de-alcance/tramo-2.md`.

### Segment 3 — Story: el planner informa y no cierra planes con pendientes
Files: `core/references/planner/cobertura.md`, `core/agents/planner.md`, `docs/como-funciona.md`
WHEN un plan tiene filas `pending` THEN el planner informa totales y pendientes al pedir aprobación y al cerrar, y no lo mueve a `changes/done/` (A5, A6)
Acceptance:
- A5: `core/references/planner/cobertura.md` detalla la línea de informe (totales por estado y pendientes nombrados), cuándo informa (aprobación y cierre), que actualiza Coverage en su revisión, que el builder no la edita, y que con `pending` el plan sigue vivo con el siguiente `segment:`. Check `for t in pending dropped 'changes/done' 'segment:'; do grep -q -- "$t" core/references/planner/cobertura.md || echo FALTA $t; done`; expect sin salida.
- A6: `core/agents/planner.md` ≤ 8192 B; la línea que cita `core/references/planner/` nombra `core/references/planner/cobertura.md`; Gate 1 y cierre remiten a la regla; `docs/como-funciona.md` tiene su entrada. Check `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs tests/structure/*.test.mjs && grep -q cobertura docs/como-funciona.md`; expect exit 0.
TODO:
- [ ] Crear `core/references/planner/cobertura.md` con A5, concisa (A5). Check: el bucle de A5; expect sin salida.
- [ ] En `core/agents/planner.md`, nombrar `core/references/planner/cobertura.md` en la línea de References y remitir desde Gate 1 y cierre; recortar para ≤ 8192 B sin quitar frases exigidas (A6). Check: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs`; expect exit 0.
- [ ] Añadir la entrada del tema en `docs/como-funciona.md` (A6). Check: `grep -q cobertura docs/como-funciona.md`; expect exit 0.
Segment verification: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs tests/structure/*.test.mjs` — level 1; exit 0; covers A5, A6.

## Evidence
- Segment 1, A1: loop over `## Request`, `## Coverage`, `in segment`, `pending`, `dropped`, `tramo-N`, `cobertura: 1`, `changes/done` in `core/skills/plan-change/references/cobertura.md`: no output (pass).
- Segment 1, A2: `core/skills/plan-change/SKILL.md` is 6141 B (≤ 6144), names `core/skills/plan-change/references/cobertura.md`, no longer contains «split the work into two plans»; `node --test tests/context-size/*.test.mjs` pass 11, fail 0 (pass).
- Segment 1 verification (glob form of `tests/context-size/ tests/contracts/`): `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` pass 11 + 3, exit 0 (pass).
- `./verify --cambios`: exit 0, `Fingerprint: e3a9f14c3c79`.
- Segment 2, A3: `cmp templates/plan.md core/skills/plan-change/references/template.md` exit 0; `grep -c -e 'cobertura: 1' -e '## Request' -e '## Coverage' templates/plan.md` prints `3`; `wc -c` 2820 B (≤ 3072) (pass).
- Segment 2, A4: `node --test tests/kit-scope/*.test.mjs tests/context-size/*.test.mjs` pass 66, fail 0; `Scope ampliable` kept, no `## Alcance` (pass).
- Segment 2 verification (`cmp ... && node --test tests/kit-scope/*.test.mjs tests/context-size/*.test.mjs`): exit 0 (pass).
- `./verify --cambios` after segment 2: exit 0, `Fingerprint: ee293a3c0b6e`.
- Segment 3, A5: loop over `pending dropped changes/done segment:` in `core/references/planner/cobertura.md`: no output (pass).
- Segment 3, A6: `core/agents/planner.md` 8186 B (≤ 8192); the line citing `core/references/planner/` names `cobertura.md`; Gate 1 and close cite it; `grep -q cobertura docs/como-funciona.md` exit 0 (pass).
- Segment 3 verification: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs tests/structure/*.test.mjs` exit 0 (pass).
- Final `./verify` (Verification, segment 3): exit 0, `Fingerprint: 810c15788ea0`.
## Notes
- Segment 1 checkpoint: changed `core/skills/plan-change/references/cobertura.md` (new), `core/skills/plan-change/SKILL.md` (split sentence replaced, reference added, 6127 → 6141 B after trims; kept «cross-layer flow», «Verification levels», «Level 2», «Comprobación rápida», «design-experience», «pantallas.md», «unless the user explicitly asks you to execute» because `tools/verify/segment-contract.sh` and `verification-contracts.sh` require them).
- Node v24.22.1 treats a directory argument to `node --test` as a file and fails; `./verify` uses globs (`tests/x/*.test.mjs`). The planned directory form was run as the equivalent glob form, over the same files.
- An accidental `./verify --help` run (unknown option, exit 1) wrote a log and a registered fingerprint `e3b0c44298fc` in `pruebas/.temporales/verify.log`; it is not a pass.
- Segment 2 checkpoint (story complete; segment 3 is a separate story, not run): changed `core/skills/plan-change/references/template.md` (added `cobertura: 1` after `format: 2`; added `## Request` and `## Coverage` after `## Goal`, with the four statuses named; 2506 → 2820 B) and `templates/plan.md` (copied, identical by `cmp`). Check: A3 and A4 pass; `./verify --cambios` exit 0. No minor decisions. `segment:` stays 2 for the planner to advance to segment 3 after review. Status stays `in progress` because segment 3 remains (same as after segment 1). Not tried: segment 3 work and the final `./verify`.
- Segment 3 checkpoint (final segment): created `core/references/planner/cobertura.md`; edited `core/agents/planner.md` (Gate 1, close, References line, merged Context and Stop sections; 8203 → 8186 B to fit the cap) and `docs/como-funciona.md` (Cobertura entry, reference list, size). Checks A5, A6, segment verification and full `./verify` pass (Fingerprint `810c15788ea0`). A second `./verify` started by mistake (task `bwq8lm2sw`) was still running at return; it may append to `pruebas/.temporales/verify.log`. Status set to `done`. No minor decisions; D-01 to D-04 unchanged.
- Revisión del planner: APPROVED. A1–A6 cumplidos (diff revisado; `AGENTS.md`, `review-plan.mjs`, `cierre.mjs`, `kit-doctor.mjs` sin cambios; `./verify` exit 0, Fingerprint 810c15788ea0). Menores: `docs/como-funciona.md` conserva «4366 hoy» para SKILL.md (ya era inexacto; hoy 6141); la entrada de cobertura quedó bajo el párrafo de v1. `changes/kit-run/*.jsonl` los modificó el arnés.
