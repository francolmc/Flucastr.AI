# Superficie preliminar

| Archivo de producto | Clasificación | Consumidores, pruebas y límites conocidos |
|---|---|---|
| core/skills/plan-change/SKILL.md | Cambia | tests/context-size; tools/verify/{verification-contracts,operating-contract,segment-contract}.sh; docs/como-funciona.md; tope 6144 |
| core/skills/plan-change/references/template.md | Cambia | templates/plan.md; tools/verify/{workspace-contracts,install-simulation}.sh exigen igualdad; tope 3072 |
| templates/plan.md | Cambia | install.sh y simulación de instalación; copia idéntica requerida |
| scripts/review-plan.mjs | Cambia | tests/review-plan; tools/verify/offline-selftests.sh; docs/como-funciona.md |
| tools/check/alcance.mjs | Cambia | runtime/kit-scope; tests/kit-scope y tests/contracts; scope contract |
| runtime/kit-scope.mjs | Cambia | genera filas y avisos de clasificación; scripts/kit-scope.mjs; tests/kit-scope |
| core/contracts/scope.md | Cambia | tests/contracts/coherence.test.mjs; literales del builder |
| core/agents/builder.md | Cambia | tools/run/prompts.mjs; tests/contracts y acceptance/builder-contract; suma con execute-plan ≤13500 |
| core/skills/execute-plan/SKILL.md | Cambia | tests/contracts, acceptance y context-size; tools/verify/agent-contracts.sh exige literales de espera; suma ≤13500 |
| core/contracts/return.md | Cambia | tests/contracts/coherence.test.mjs; literales de retorno |
| core/references/builder/esperas.md | Cambia | referencia nueva: comprobar instalación y rutas tras instalar |
| runtime/kit-evidence.mjs | Cambia | scripts/kit.mjs; pruebas kit-evidence; inventarios de instalación si corresponde |
| scripts/kit.mjs | Cambia | scripts/kit, tests/kit, tools/verify; docs/como-funciona.md |
| core/references/planner/paused-and-interrupted.md | Cambia | core/agents/planner.md; tests/escalera; Pi y Codex |
| core/agents/planner.md | Cambia | tests/context-size y tools/verify; tope 8192 |
| runtime/kit-escalera.mjs | Cambia | scripts/kit-escalera.mjs, tests/escalera; tools/run/escalera.mjs y nivel.mjs |
| runtime/kit-run.mjs, tools/run/escalera.mjs | Cambia | paso 3 y clasificación en kit run; tests/kit-run y tests/escalera |
| tools/run/prompts.mjs | Cambia | kit run, esquema revisor, tests/kit-run |
| observability/runs-report/informe.mjs | Cambia | observability/runs-report.mjs y tools/run/informe.mjs envoltorio; tests/runs-report |
| docs/como-funciona.md | Cambia | documentación de kit report, comandos y contratos |
| tests/structure/wrappers.mjs, tests/structure/wrappers.test.mjs | Puede cambiar | HUELLA_INVENTARIO si se agrega envoltorio; no crear uno innecesariamente |
| tools/verify/agent-contracts.sh | Puede cambiar | literal de espera movido: conservar prueba negativa equivalente |
| docs/ y tests/ relacionados | Puede cambiar | citas, instalación y comportamiento negativo; sin debilitar aceptación |
| models.json, install.sh, old/, changes/done/ | No tocar | decisiones explícitas; instalación se verifica sin reescribir install.sh |
