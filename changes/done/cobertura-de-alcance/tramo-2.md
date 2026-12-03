### Segment 2 — Story: la plantilla de plan trae Request y Coverage
Files: `core/skills/plan-change/references/template.md`, `templates/plan.md`
WHEN se crea un plan desde la plantilla THEN trae `cobertura: 1`, `## Request` y `## Coverage` mínimos (A3, A4)
Acceptance:
- A3: ambas plantillas son idénticas, ≤ 3072 B, con `cobertura: 1` en el frontmatter y los bloques `## Request` y `## Coverage` mínimos (tabla con los cuatro estados nombrados). Check `cmp templates/plan.md core/skills/plan-change/references/template.md && grep -c -e 'cobertura: 1' -e '## Request' -e '## Coverage' templates/plan.md`; expect exit 0 y `3`.
- A4: la plantilla conserva la línea `Scope ampliable`, no usa `## Alcance` y la prueba de tamaño pasa. Check `node --test tests/kit-scope/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
TODO:
- [ ] Añadir `cobertura: 1` al frontmatter y los bloques mínimos `## Request` y `## Coverage` en `core/skills/plan-change/references/template.md` (A3). Check: `wc -c` ≤ 3072; expect ≤ 3072.
- [ ] Copiar el resultado a `templates/plan.md` (A3). Check: `cmp templates/plan.md core/skills/plan-change/references/template.md`; expect exit 0.
Segment verification: `cmp templates/plan.md core/skills/plan-change/references/template.md && node --test tests/kit-scope/*.test.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A3, A4.
