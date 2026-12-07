# Tramo 4 (done) — doctor-tres-herramientas

### Segment 4 — Story: doctor avisa de una herramienta sin el kit
Context: `runtime/doctor/herramientas.mjs:34` (`presentesDe`, solo mira el manifiesto), `:11` (`carpetasDe`); `runtime/kit-doctor.mjs:370-395` (`formatear`), `:449` (presentes).
Edge cases: sin carpeta (sigue «no instalada»); carpeta propia por variable; manifiesto con la herramienta y carpeta borrada (igual que hoy); proyecto con `repos:` (el aviso sale una vez).
Contracts to keep: códigos 0/1/2/3 y resumen sin cambios; el aviso no es hallazgo; `--fix` no instala esa herramienta; informe sano de 40 líneas o menos.
Concrete example of the expected result: kit solo en Claude y existe `~/.codex` → `Codex: presente sin el kit (instalar: bash install.sh)`, exit 0.
Do not touch: `install.sh`, `guardrails/`, `core/skills/diagnose/`.
Files: `runtime/doctor/herramientas.mjs`, `runtime/kit-doctor.mjs`, `tests/doctor/herramientas.test.mjs`
WHEN existe la carpeta de Codex o Pi y el manifiesto no la registra THEN el informe lo avisa sin fallar (A6, D-12)
Acceptance:
- A6: aviso por herramienta, sin hallazgo y sin escritura en su carpeta con `--fix`; check with `node --test tests/doctor/herramientas.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/herramientas.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 4.1 Agrega los casos de A6 a `tests/doctor/herramientas.test.mjs` y córrelos antes de editar producto. Check: `node --test tests/doctor/herramientas.test.mjs`; expect exit distinto de 0.
- [ ] 4.2 Implementa el aviso en `runtime/doctor/herramientas.mjs` y `runtime/kit-doctor.mjs` (A6). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
- [ ] 4.3 Describe el aviso en `core/skills/doctor/SKILL.md` y `core/contracts/doctor.md` (A6). Check: `git diff --check`; expect exit 0.
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A6.

## Evidence
- 4.1 (A6, falla antes): `node --test tests/doctor/herramientas.test.mjs` → exit 1, con los casos A6 de aviso de Codex y Pi fallando como se esperaba (sin «presente sin el kit»); el caso `--fix` ya pasaba.
- 4.2 (A6): `node --test tests/doctor/*.test.mjs` → exit 0; 32 pruebas, 32 pasan (incluye los 3 casos A6: aviso de Codex, aviso de Pi, `--fix` sin escritura).
- 4.3 (A6): `git diff --check` → exit 0 (texto de `core/skills/doctor/SKILL.md` y `core/contracts/doctor.md`).
- Segmento 4 (`node --test tests/doctor/*.test.mjs`, nivel 1): exit 0; 32 pruebas, 32 pasan; cubre A6.

## Notes
- Segmento 4, paso 4.1: `Falla antes` ejecutado antes de editar producto; salida exit 1 con 2 aserciones que no encuentran «presente sin el kit» (la salida muestra «Codex: no instalada» y «Pi: no instalada»). Registro completo en `/tmp/claude-1000/s/742210018417/scratchpad/h41/falla-antes.log`.
- Checkpoint segmento 4 (historia «doctor avisa de una herramienta sin el kit»): archivos cambiados `runtime/doctor/herramientas.mjs` (nueva `carpetaExiste`), `runtime/kit-doctor.mjs` (`formatear` usa `presente sin el kit (instalar: bash install.sh)` si la carpeta existe; si no, «no instalada» como antes), `tests/doctor/herramientas.test.mjs` (3 casos A6), `core/skills/doctor/SKILL.md` y `core/contracts/doctor.md` (una frase cada uno). Resultado del chequeo: `node --test tests/doctor/*.test.mjs` exit 0, 32/32. Decisión aplicada: D-12 (sin nueva fila). Fin de historia: el segmento 5 es otra historia y no se avanzó.
- Revisión del tramo 4: APPROVED (planner). 32 pruebas del doctor; aviso comprobado en instalación aislada. `./verify` queda para el paso 5.5.
