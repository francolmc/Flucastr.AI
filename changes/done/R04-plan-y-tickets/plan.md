---
status: done
format: 2
branch: feature/R04-plan-y-tickets
base: main
repos: [.]
executor: builder
type: code
---
# R04 — plan.md short layout and tickets

## Goal
`review-plan` enforces a 12 KB ceiling with exception and ticket limits, and the kit ships a `format: 3` plan layout plus a ticket template. The builder does not use tickets yet (D-05).

## Exploration
Findings, evaluation, assumptions: `exploracion.md`. Decisions: D-01, D-02, D-03, D-04, D-05.
Superficie:
- Cambia: `scripts/review-plan.mjs`.
- Puede cambiar: `tests/review-plan/review-plan.test.mjs`, `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`, `docs/como-funciona.md`.
- No tocar: `core/agents/`, `core/skills/execute-plan/`, `AGENTS.md`.

## Scope
Product file: `scripts/review-plan.mjs`. Documents: `core/skills/plan-change/references/ticket.md` (new), `core/skills/plan-change/references/template.md`, `core/skills/plan-change/SKILL.md`, `docs/como-funciona.md`.
Tests: `tests/review-plan/tickets.test.mjs` (new), `tests/review-plan/review-plan.test.mjs`, fixture `tests/review-plan/fixtures/ticket-valid.md`.
Scope ampliable para pruebas: `tests/review-plan/`
Scope ampliable para documentación: `core/skills/plan-change/`, `templates/plan.md`, `ticket.md`, `exploracion.md`, `references/ticket.md`
Scope ampliable para inventarios: `core/agents/planner.md`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `AGENTS.md`, `./verify`, `review-plan.mjs` (read-only measurement)

## Verification
`./verify` — exit 0.

## Steps
### Segment 1 — Story: size and ticket limits in review-plan, with their templates
Files: `scripts/review-plan.mjs`
Acceptance:
- A1: WHEN review-plan runs on the P15 and P16 plans THEN both fail for size; check `node --test tests/review-plan/*.test.mjs`; expect exit 0 with the A1 test passing.
- A2: WHEN a ticket fixture follows `ticket.md` THEN review-plan exits 0; a ticket over 2048 bytes, with 4 files or with 4 checks exits 1; check `node --test tests/review-plan/*.test.mjs`; expect exit 0.
- A3: check `./verify`; expect exit 0.
TODO:
- [ ] Measure before: `wc -c core/agents/planner.md core/skills/plan-change/SKILL.md core/skills/plan-change/references/template.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md`; write the numbers in *Notes*. Check: `node --version`; expect the numbers recorded (A3).
- [ ] In `scripts/review-plan.mjs`, a non-empty `Excepción de tamaño:` raises the cap to 12288 bytes instead of cancelling it (D-03); update `tests/review-plan/review-plan.test.mjs:366-375` (8193 with exception passes; 12289 warns). Check: `node --test tests/review-plan/*.test.mjs`; expect exit 0 (A1).
- [ ] In `scripts/review-plan.mjs`, for a basename `ticket-*.md` (D-02) warn when: size over 2048 bytes; `Files you may edit` lists more than 3 paths; `Acceptance` has more than 3 checks (lines starting `- ` with a backticked command); a heading Goal, Files you may edit, Context, Acceptance or Return is missing (D-04). Skip the plan checks for tickets. Check: `node --test tests/review-plan/tickets.test.mjs`; expect exit 0 (A2).
- [ ] In `scripts/review-plan.mjs`, `format: 3` plans (D-01) require `## Goal`, `## Scope`, `## Tickets` with a table header `id | objetivo | depende de | A#`, and `## Acceptance`; no `## Steps` needed; `Superficie:` is read from the neighbor `exploracion.md`. Check: `node --test tests/review-plan/tickets.test.mjs`; expect exit 0 (A2).
- [ ] Create `tests/review-plan/tickets.test.mjs` and fixture `tests/review-plan/fixtures/ticket-valid.md`: P15 and P16 plans fail with `8192`/`12288` size warning (A1); valid ticket passes; 2049-byte, 4-file and 4-check tickets fail; a valid `format: 3` plan passes (A2). Check: `node --test tests/review-plan/*.test.mjs`; expect exit 0.
- [ ] Create `core/skills/plan-change/references/ticket.md` in English, at most 2 KB: Goal (one sentence); Files you may edit (at most 3); Context (signatures or `file:line`, and quoted `D-NN` rows verbatim); Acceptance (command and expected result, at most 3); Return. Check: `node scripts/review-plan.mjs core/skills/plan-change/references/ticket.md`; expect exit 0 (A2).
- [ ] In `core/skills/plan-change/references/template.md` add the `format: 3` layout (Goal, Scope, brief Design with IDs, ticket table, global Acceptance; exploration goes to `exploracion.md`), keep the file at 3072 bytes or less. Check: `node --test tests/context-size/*.test.mjs`; expect exit 0 (A3).
- [ ] In `core/skills/plan-change/SKILL.md` point to `references/ticket.md` and state "exception raises the cap to 12 KB"; pay the bytes by compressing text in the same file; keep 6144 or less. Check: `node --test tests/context-size/*.test.mjs`; expect exit 0 (A3).
- [ ] Add one line on `format: 3`/tickets to `docs/como-funciona.md` and update the `review-plan.mjs` HELP text. Check: `node scripts/review-plan.mjs --help`; expect exit 0 (A3).
- [ ] Measure after with the same `wc -c` command; write both sets in *Notes*; no capped file may exceed its cap. Check: `./verify`; expect exit 0 (A3).
Segment verification: `./verify` — level 3; exit 0; covers A1, A2, A3.

## Evidence
- Medición antes (`wc -c`, bytes): `core/agents/planner.md` 8106/8192; `core/skills/plan-change/SKILL.md` 6127/6144; `core/skills/plan-change/references/template.md` 2102/3072; `AGENTS.md` 6125/6144; `core/agents/builder.md` 2901 + `core/skills/execute-plan/SKILL.md` 9174 = 12075/13500. `node --version`: v24.22.1.
- Paso «Excepción de tamaño» 12288 (D-03): `scripts/review-plan.mjs` sube el tope a 12288 con razón; `tests/review-plan/review-plan.test.mjs` añade el caso 12288 pasa / 12289 falla. `node --test tests/review-plan/*.test.mjs`: 49 pasan, exit 0. P15 (41939 B) ahora avisa por tamaño.
- Paso ticket en review-plan (D-02, D-04): `ticket-*.md` con tope 2048 B, ≤3 rutas en Files, ≤3 comprobaciones en Acceptance y encabezados requeridos. `node --test tests/review-plan/tickets.test.mjs`: 10 pasan, exit 0.
- Paso `format: 3` (D-01): Goal, Scope, Tickets (tabla `id | objetivo | depende de | A#`), Acceptance; sin ## Steps; Superficie desde `exploracion.md` vecino. Cubierto por `tests/review-plan/tickets.test.mjs`, exit 0.
- Paso `references/ticket.md` (inglés, 1194 B): `node scripts/review-plan.mjs core/skills/plan-change/references/ticket.md`, exit 0.
- Verification (`./verify`, nivel 3): exit 0, «VERIFY OK» en `pruebas/.temporales/verify.log` (primera corrida; la tarea en background terminó con exit 0 después de que yo leyera un log incompleto). Esta corrección reemplaza la PAUSED anterior.
- Paso `references/template.md` format 3 (2506 B ≤ 3072) y `templates/plan.md` sincronizado (`cmp` igual); `node --test tests/context-size/*.test.mjs`: 10 pasan, exit 0.
- Paso `SKILL.md` (6127 B ≤ 6144): enlace a `references/ticket.md`, «la excepción sube el tope a 12 KB»; `node --test tests/context-size/*.test.mjs`, exit 0.
- Paso `docs/como-funciona.md` y HELP de `review-plan.mjs`: `node scripts/review-plan.mjs --help`, exit 0.
- Paso tests y fixture: `tests/review-plan/tickets.test.mjs` y `tests/review-plan/fixtures/ticket-valid.md` creados; A1 (P15 12288, P16 8192) y A2 (válido, 2049 B, 4 archivos, 4 comprobaciones) pasan. `node --test tests/review-plan/*.test.mjs`: 59 pasan, exit 0.

## Notes
- Hecho (checkpoint): archivos cambiados, todos dentro de Scope: `scripts/review-plan.mjs`, `tests/review-plan/review-plan.test.mjs`, `tests/review-plan/tickets.test.mjs` (nuevo), `tests/review-plan/fixtures/ticket-valid.md` (nuevo), `core/skills/plan-change/references/ticket.md` (nuevo), `core/skills/plan-change/references/template.md`, `templates/plan.md` (copia idéntica), `core/skills/plan-change/SKILL.md`, `docs/como-funciona.md`. Sin ampliación de scope. `node --test tests/review-plan/*.test.mjs`: 59 pasan, exit 0. `node --test tests/context-size/*.test.mjs`: 10 pasan, exit 0. Medición después (bytes): planner.md 8106/8192, SKILL.md 6127/6144, template.md 2506/3072, AGENTS.md 6125/6144, builder.md+execute-plan 12075/13500 (sin cambio en estos dos últimos).
- PAUSED (motivo=verify): `./verify` (Verification, nivel 3) no llegó a resultado en 2 intentos. El proceso desaparece tras el paso «8r negativa» de `pruebas/.temporales/verify.log` sin línea de cierre ni código de salida; no hay «VERIFY_EXIT». Un tercer intento excedería el límite de 2 corridas. Siguiente acción exacta: ejecutar `./verify` fuera del sandbox y leer la cola de `pruebas/.temporales/verify.log`; si pasa, marcar «Measure after» y cerrar el segmento (`status: done`).
- Un Stop hook devolvió `builder-return-invalid: no se pudo identificar un plan activo inequívoco` tras mi turno sin DONE/PAUSED; esta PAUSED lo corrige.
- Revisión del planner: `./verify` corrido por la persona fuera del sandbox: VERIFY OK, `Fingerprint: 96fd88ee2d2f`; `kit-verificado estado --nivel aceptacion` exit 0 con el mismo fingerprint. A1 (D-03), A2 (D-02, D-04), A3: cumplidos. Hallazgo menor de Scope: `changes/kit-run/progress.jsonl` (+7 líneas) lo escribió un hook sobre el plan activo equivocado; no es del cambio, se revierte antes del commit.
