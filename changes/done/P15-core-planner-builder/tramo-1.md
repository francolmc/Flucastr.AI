## Steps
### Segment 1 — Story: planes que identifican superficie
Scope: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`
Files: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`
Acceptance:
- A2: superficie y plantilla sincronizada; check `node --test tests/context-size/*.test.mjs`; expect exit 0 y topes vigentes.
TODO:
- [x] Sustituir límite temporal por inventario Cambia/Puede cambiar/No tocar, con importadores, pruebas, envoltorios, docs, verify y topes (A2). Check: `rg 'Superficie:' core/skills/plan-change/SKILL.md`; esperar coincidencia.
- [x] Añadir `Scope ampliable:` opcional en ambas plantillas idénticas (A2). Check: `cmp templates/plan.md core/skills/plan-change/references/template.md`; expect exit 0.
Segment verification: `node --test tests/context-size/*.test.mjs` — level 1; exit 0; covers A2.

## Evidence

A2 — superficie y plantilla sincronizada:
$ ! rg -n 'Explore for 10 minutes at most' core/skills/plan-change/SKILL.md
exit 0
Fingerprint: no emitido por rg
$ rg -n 'Superficie:' core/skills/plan-change/SKILL.md
42:For code plans, `## Exploration` inventories `Superficie:` as `Cambia`, `Puede cambiar`, and `No tocar`. Trace product paths to importers, tests, wrappers, docs, verification scripts, and byte caps. Classify evidenced paths; state exclusions, not time limits. In `## Scope`, optional `Scope ampliable:` lists paths and conditions.
exit 0
Fingerprint: no emitido por rg
$ node --test tests/builder-contract.mjs
✔ tests/builder-contract.mjs
ℹ tests 1
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test
$ node --test tests/context-size/*.test.mjs
✔ tests/context-size/frontmatter.test.mjs
✔ tests/context-size/sizes.test.mjs
ℹ tests 2
ℹ pass 2
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test

$ rg 'Superficie:' core/skills/plan-change/SKILL.md
For code plans, `## Exploration` inventories `Superficie:` as `Cambia`, `Puede cambiar`, and `No tocar`. Trace product paths to importers, tests, wrappers, docs, verification scripts, and byte caps. Classify evidenced paths; state exclusions, not time limits. In `## Scope`, optional `Scope ampliable:` lists paths and conditions.
exit 0
Fingerprint: no emitido por rg
$ cmp templates/plan.md core/skills/plan-change/references/template.md
exit 0
Fingerprint: no emitido por cmp
$ node --test tests/context-size/*.test.mjs
✔ tests/context-size/frontmatter.test.mjs
✔ tests/context-size/sizes.test.mjs
ℹ tests 2
ℹ pass 2
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test

## Notes
Punto de control segmento 1: se eliminó la regla temporal contradictoria de `core/skills/plan-change/SKILL.md`; `Superficie:` se conserva y las plantillas siguen idénticas. `tests/builder-contract.mjs` y la verificación de segmento `tests/context-size/*.test.mjs` pasan (exit 0). Contador canónico sobre plan.md: 0 casillas pendientes. A2 completo; siguiente: segmento 2.
