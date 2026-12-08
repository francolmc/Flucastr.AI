# Avance — modo-ticket

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 2 — dos tickets corren seguidos · verificado

- [x] 1.1 Añade los casos de A1–A3 a las pruebas; córrelas antes de tocar producto y pega el fallo en Notes · A1, A3 · declarado 07:47
- [x] 1.2 En `tools/run/preflight.mjs`, sella de `tickets/` solo `ticket-*.md` · A1 · declarado 07:47
- [x] 1.3 En `runtime/kit-scope.mjs`, une las rutas de los tickets 1..N, con exclusiones solo del actual · A3 · declarado 07:48
- [x] 1.4 Completa `tests/kit-run/dos-tickets.test.mjs`; borra temporales también al fallar · A2 · declarado 07:48
- [x] 1.5 En `tools/verify/usage-and-run.sh`, el paso 17 corre también las pruebas `*.test.mjs` de kit-scope · A3 · declarado 07:55

## Tramo 2 de 2 — un ticket mal escrito se detecta antes de lanzar · verificado

- [x] 2.1 Añade los casos a `tests/review-plan/tickets.test.mjs`; córrelos antes y pega el fallo en Notes · declarado 07:56
- [x] 2.2 Exporta en `tools/check/cierre.mjs` las funciones citadas y úsalas en `tools/check/tickets.mjs` · A4 · declarado 07:57
- [x] 2.3 Llámalo desde `scripts/review-plan.mjs` y describe los avisos en su ayuda · A4, A5 · declarado 07:57
- [x] 2.4 En `core/skills/plan-change/references/ticket.md`: «Tickets run only with `kit run`», `format: 2` con un tramo por ticket, alcance acumulado, `format: 3` aún no cierra · A5 · declarado 07:57
- [x] 2.5 En `core/skills/plan-change/SKILL.md` (nombre `tickets/ticket-<n>.md`, quitar «3 = tickets») y `core/references/planner/planning.md` (subagentes sin tickets) · A4 · declarado 07:58
- [x] 2.6 En `core/references/planner/launch.md`, `docs/preflight.md` y `docs/kit-run.md`: el sello cubre `tickets/ticket-*.md`; tickets solo con `kit run` · A4 · declarado 07:58

