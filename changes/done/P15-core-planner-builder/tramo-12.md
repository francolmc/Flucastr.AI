## Steps
### Segment 12 — Story: aceptación final
Scope: `changes/P15-core-planner-builder/plan.md`
Files: `changes/P15-core-planner-builder/plan.md`
Acceptance:
- A10: check `./verify`; expect exit 0 y topes respetados.
TODO:
- [x] Ejecutar `./verify` y medir topes de bytes en `changes/P15-core-planner-builder/plan.md` (A10). Check: `./verify`; expect exit 0 y fingerprint.
- [x] Registrar `wc -c` de todos los archivos con tope en `changes/P15-core-planner-builder/plan.md` (A10). Check: `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md core/skills/plan-change/SKILL.md core/skills/plan-change/references/template.md`; expect límites de Verification.
Segment verification: `node --test tests/context-size/*.test.mjs` — level 1; exit 0; covers A10.

## Evidence
### A10 — verify final (corrido por la persona fuera del sandbox)
```
$ ./verify
verify: 38 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: ec1e344fb652
VERIFY OK
exit 0
```

A10 — topes
$ wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md core/skills/plan-change/SKILL.md core/skills/plan-change/references/template.md
 8106 core/agents/planner.md
 6105 AGENTS.md
 2938 core/agents/builder.md
10441 core/skills/execute-plan/SKILL.md
 6127 core/skills/plan-change/SKILL.md
 2102 core/skills/plan-change/references/template.md
35819 total
exit 0

## Notes

- Tramo hecho por el planner, sin builder, con el «cierra» de la persona: el builder no puede correr `./verify`. A10 cumplido (`./verify` exit 0; topes en Evidence).
