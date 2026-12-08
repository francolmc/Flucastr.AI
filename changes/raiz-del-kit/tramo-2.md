### Segment 2 — Story: kit run y kit-escalera usan tu carpeta

Context: `runtime/kit-run.mjs:116` y `runtime/kit-escalera.mjs:42` ponen la raíz del kit como raíz del proyecto. `docs/kit-run.md:11` describe `--root` como raíz del kit: es la del proyecto. El paso 28 de `tools/verify/areas.json` no tiene `cache_globs` y no vería cambios en `tools/run/**` ni `scripts/review-plan.mjs`.
Edge cases: `--root` y `--raiz` explícitos ganan; carpeta sin el plan: «no existe el plan», exit 2; dentro del repo del kit nada cambia.
Contracts to keep: `RAIZ_KIT` sigue localizando agentes, skills y modelos del kit.
Concrete example of the expected result: en el proyecto, `kit-run changes/demo/plan.md` con plan `draft` → «el plan está en status «draft»» (hoy: «no existe el plan»).
Do not touch: `core/**`, `scripts/kit.mjs`.
Open questions:
Files: `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `tools/verify/areas.json`
WHEN se lanza sin raíz desde un proyecto THEN lee y registra en ese proyecto (A3).
Acceptance:
- A3: sin raíz usan la carpeta actual (la escalera escribe su registro de corridas en el proyecto); la opción explícita gana; sin plan, exit 2; check with `node --test tests/kit/raiz-proyecto.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit/raiz-proyecto.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 2.1 Escribe `tests/kit/raiz-proyecto.test.mjs` (A3). Check: falla antes de editar; salida en Notes.
- [ ] 2.2 Usa `process.cwd()` por defecto en `runtime/kit-run.mjs` y `runtime/kit-escalera.mjs`; corrige `docs/kit-run.md` (A3). Check: `node --test tests/kit/raiz-proyecto.test.mjs`; exit 0.
- [ ] 2.3 En `tools/verify/areas.json`, añade al paso 28 los globs `scripts/**`, `tools/**` y `core/skills/diagnose/**` (A3). Check: `node --test tests/verify-niveles/*.test.mjs`; exit 0.
Segment verification: `node --test tests/kit/*.test.mjs tests/escalera/*.test.mjs tests/kit-run/*.test.mjs` — level 1; exit 0; covers A3.

## Evidence

- A3: `node --test tests/kit/raiz-proyecto.test.mjs` exit 0, 6/6.
