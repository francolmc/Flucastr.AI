# Tramo 5 (done) — doctor-tres-herramientas

### Segment 5 — Story: diagnose informa bien y los permisos leen `Acceptance:`
Context: `core/skills/diagnose/scripts/diagnose.mjs:12-17` (claves), `:24-35` (`disponible` parte `PATH` con `sep`), `:62-104` (avisos de las tres siempre), `:175-188`; `guardrails/permissions-hook.mjs:16` (`CAPACIDADES`, usada en `:64` y `:215`); `tests/permissions-v2.test.mjs:108-135`.
Edge cases: `Aceptación:` sigue válida; ambas líneas; negrita o sin guion; `Acceptance:` con acción protegida o metacaracteres no genera allow; ninguna carpeta de herramienta (sin avisos de herramientas); `PATH` vacío.
Contracts to keep: `diagnose` es de solo lectura, sale 0 y no ejecuta comandos; sus textos de aviso y `--json` no cambian de forma; las condiciones del hook para autorizar son las mismas.
Concrete example of the expected result: `- Acceptance: `node tests/run.mjs`` → Aceptación «declarada» y allow `Bash(node tests/run.mjs)`; sin carpeta de Pi → sin aviso de Pi.
Do not touch: `guardrails/deny-codex.mjs`, `runtime/`, `install.sh`.
Files: `core/skills/diagnose/scripts/diagnose.mjs`, `guardrails/permissions-hook.mjs`
WHEN un proyecto declara `Acceptance:` THEN diagnóstico y permisos la tratan como `Aceptación:` (A7)
WHEN `bwrap` y `socat` están en `PATH` THEN no se avisa que faltan (A8)
WHEN una herramienta no tiene carpeta de configuración THEN no salen sus avisos (A9, D-13)
Acceptance:
- A7: las dos etiquetas, con negativos de seguridad; check with `node --test tests/diagnosis-suggests/avisos.test.mjs tests/permissions-v2.test.mjs`; expect exit 0. Falla antes: `node --test tests/diagnosis-suggests/avisos.test.mjs tests/permissions-v2.test.mjs`; esperado exit distinto de 0
- A8: dependencias presentes y ausentes según `PATH`; check with `node --test tests/diagnosis-suggests/avisos.test.mjs`; expect exit 0. Falla antes: `node --test tests/diagnosis-suggests/avisos.test.mjs`; esperado exit distinto de 0
- A9: avisos de cada herramienta solo si está presente; check with `node --test tests/diagnosis-suggests/avisos.test.mjs`; expect exit 0. Falla antes: `node --test tests/diagnosis-suggests/avisos.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 5.1 Crea `tests/diagnosis-suggests/avisos.test.mjs` y agrega el caso del hook a `tests/permissions-v2.test.mjs`; córrelos antes de editar producto. Check: `node --test tests/diagnosis-suggests/avisos.test.mjs tests/permissions-v2.test.mjs`; expect exit distinto de 0.
- [ ] 5.2 En `guardrails/permissions-hook.mjs` acepta `Acceptance` en `CAPACIDADES` (A7). Check: `node --test tests/permissions-v2.test.mjs`; expect exit 0.
- [ ] 5.3 En `core/skills/diagnose/scripts/diagnose.mjs` acepta las dos etiquetas, parte `PATH` con `delimiter` y filtra avisos por herramienta (A7, A8, A9). Check: `node --test tests/diagnosis-suggests/*.test.mjs`; expect exit 0.
- [ ] 5.4 Actualiza `core/skills/diagnose/SKILL.md` y `docs/como-funciona.md` (A9). Check: `git diff --check`; expect exit 0.
- [ ] 5.5 Corre `./verify` desde la raíz. Check: `./verify`; expect `VERIFY OK`.
Segment verification: `node --test tests/diagnosis-suggests/*.test.mjs tests/permissions-v2.test.mjs` — level 1; exit 0; covers A7, A8, A9.

## Evidence
- 5.2 (A7): `node --test tests/permissions-v2.test.mjs` → exit 0; 11 pruebas, 11 pasan (incluye `Acceptance:` en las reglas allow y sus negativos).
- 5.3 (A7, A8, A9): `node --test tests/diagnosis-suggests/*.test.mjs` → exit 0; 12 pruebas, 12 pasan.
- 5.4 (A9): `git diff --check` → exit 0.
- 5.5: `./verify` → `VERIFY OK`; `Fingerprint: 4bb179112d6f`.
- Segmento 5 (`node --test tests/diagnosis-suggests/*.test.mjs tests/permissions-v2.test.mjs`, nivel 1): exit 0; 23 pruebas, 23 pasan; cubre A7, A8, A9.

## Notes
- Todas las pruebas y comandos corrieron con `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` en `/tmp/claude-1000/s/742210018417/scratchpad/` (no se ejecutó `install.sh` ni `kit doctor --fix` contra el HOME real).
- Segmento 5, falla antes (5.1): `node --test tests/diagnosis-suggests/avisos.test.mjs tests/permissions-v2.test.mjs` → exit 1 antes de editar producto; fallaron A7 (`Acceptance:` no reconocido, también en el hook), A8 (PATH repartido con `:` no se detecta) y A9 (avisos de Claude, Codex y Pi sin carpeta). Registro: `/tmp/claude-1000/s/742210018417/scratchpad/h5/falla-antes-5.log`.
- Checkpoint segmento 5: archivos `tests/diagnosis-suggests/avisos.test.mjs` (nuevo, 9 casos), `tests/permissions-v2.test.mjs` (caso A7 del hook e import de `reglasAllowDelProyecto`), `guardrails/permissions-hook.mjs` (`CAPACIDADES` acepta `Acceptance`), `core/skills/diagnose/scripts/diagnose.mjs` (alias `acceptance`, `PATH` con `delimiter`, avisos de cada herramienta solo si existe su carpeta), `core/skills/diagnose/SKILL.md` y `docs/como-funciona.md`. Decisiones: D-13 aplicada; D-14 agregada (Claude presente con `~/.claude` o `.claude/` del proyecto). Scope ampliable usado: `tests/diagnosis-suggests/**`, `tests/permissions-v2.test.mjs`, `core/skills/diagnose/SKILL.md`, `docs/como-funciona.md`.
- Verificación: el primer `./verify` falló en el paso 13 (`tests/kit-run/`): `git commit` sin identidad en el HOME temporal (exit 128). Causa ambiental, no el cambio. Se relanzó una vez con identidad temporal por variables `GIT_AUTHOR_*` y `GIT_COMMITTER_*` (sin tocar el HOME real): `VERIFY OK`, Fingerprint `4bb179112d6f`.
- Fin del segmento 5 (historia «diagnose informa bien y los permisos leen `Acceptance:`»). El segmento 6 (marca de proyecto fuera de `.claude/`) no se avanzó; queda para revisión del planner. `status` sigue `in progress`.
