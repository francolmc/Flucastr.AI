# Tramo 2 (done) — doctor-tres-herramientas

### Segment 2 — Story: doctor sirve a las tres herramientas (diagnóstico)
Context: `runtime/kit-doctor.mjs:18-22` (tipos y cabecera), `:172-206` (referencia solo Claude), `:314-338` (secciones), `:285` («Pi y Codex no se revisan»); `tools/check/skills-instaladas.mjs` (`destinosDeSkills`); `adapters/pi/install-compaction.sh`. Entradas de Codex: `codex-reglas` en `.codex/rules/flucastr.rules`, `hook-compact` en `.codex/hooks.json`, agentes `.toml`, enlaces en `~/.agents/skills`, lanzadores y `kit-run`. Pi: agentes, enlaces, lanzadores, `compactacion` y, solo si existen, copias en `<proyecto>/.pi/skills`.
Edge cases: una, dos o tres herramientas; carpetas propias por variable; `.codex/rules/flucastr.rules` ajeno; compactación de Pi definida por la persona (EDITADO); proyecto con `repos:`.
Contracts to keep: pruebas actuales del doctor en verde; informe sano de 40 líneas o menos; solo lectura; no imprimir secretos; `--skills` igual.
Concrete example of the expected result: falta `.codex/agents/planner.toml` → `FALTANTE     Codex: falta archivo en ~/.codex/agents/planner.toml`, exit 1; sin carpeta de Pi → `Pi: no instalada`.
Do not touch: `install.sh`, `adapters/`, `core/agents/`.
Files: `runtime/kit-doctor.mjs`, `runtime/doctor/herramientas.mjs`
WHEN falta o está rota una entrada global o de proyecto de cualquier herramienta THEN sale un hallazgo que la nombra (A3, D-01)
WHEN el planner usa la skill en cualquiera de las tres THEN las instrucciones le sirven sin suponer Claude Code (A4)
Acceptance:
- A3: sana, FALTANTE, ROTO, EDITADO y «no instalada» por herramienta; check with `node --test tests/doctor/herramientas.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/herramientas.test.mjs`; esperado exit distinto de 0
- A4: skill, contrato y referencia describen las tres, incluido que Codex puede pedir permiso para escribir fuera del proyecto; revisión manual (la persona prueba una sesión real en cada herramienta).
TODO:
- [ ] 2.1 Crea `tests/doctor/herramientas.test.mjs` (A3); córrelo antes de editar producto y pega la salida en Notes. Check: `node --test tests/doctor/herramientas.test.mjs`; expect exit distinto de 0.
- [ ] 2.2 Crea `runtime/doctor/herramientas.mjs` con presencia, rutas y lectura de entradas por herramienta (A3). Check: `node --check runtime/doctor/herramientas.mjs`; expect exit 0.
- [ ] 2.3 En `runtime/kit-doctor.mjs` arma la referencia de las presentes, nombra la herramienta y quita «fuera de alcance» (A3). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
- [ ] 2.4 Actualiza `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/references/planner/doctor.md` y `docs/como-funciona.md` (A4). Check: `grep -n "no se revisan\|out of scope" core/skills/doctor/SKILL.md core/contracts/doctor.md`; expect sin coincidencias.
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A3, A4.

## Evidence
- 2.1 / A3 (falla antes, `node --test tests/doctor/herramientas.test.mjs`, HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales): exit 1; faltan «OK Codex: instalación sana» y «Codex: no instalada»; el informe anterior da «OK proyecto: instalación sana (63 entradas)» sin Codex ni Pi.
- 2.2 check `node --check runtime/doctor/herramientas.mjs`: exit 0.
- 2.3 / A3 check `node --test tests/doctor/herramientas.test.mjs` (entorno temporal): exit 0; 7 pruebas pasan.
- 2.3 / A1 y A3, check `node --test tests/doctor/*.test.mjs` (entorno temporal, tras aplicar D-09): exit 0; 25 pruebas pasan, 0 fallan.
- 2.4 check `grep -n "no se revisan\|out of scope" core/skills/doctor/SKILL.md core/contracts/doctor.md`: sin coincidencias (exit 1); `git diff --check`: exit 0.
- Verificación del tramo `./verify --cambios` (entorno temporal, identidad de Git por variables GIT_AUTHOR/COMMITTER, TMPDIR=/tmp): VERIFY OK, exit 0; 40 pasos, 23 corridos y 17 reutilizados; Fingerprint: 2d4c63540368.
- A4 (revisión manual, no hecha por el builder): la persona prueba una sesión real del planner en Claude Code, Codex y Pi con la skill y la referencia.

## Notes
- Checkpoint del tramo 2 (builder, BLOQUEADO: DESIGN). Hecho: `runtime/doctor/herramientas.mjs` (nuevo); `runtime/kit-doctor.mjs` con diagnóstico por herramienta (`presentesDe`, referencia de las presentes, «Codex/Pi: no instalada», «fuera de alcance» quitado, EDITADO de compactación de Pi por modelo, `directorio` y `codex-reglas` en la captura de `--fix`). A3: 7 de 7 pruebas en verde. Pendiente: 2.3 y 2.4.
- Tests del tramo: `node --test tests/doctor/*.test.mjs` con entorno temporal: exit 1; 25 pruebas, 23 pasan, 2 fallan. Las dos fallas son de A1 del tramo 1, no de A3:
  - «A1 (compactación de Pi)»: cambia `reserveTokens` de `openai/gpt-6.1-sol` a 50000 y espera `--fix` exit 0. La prueba A3 «la compactación de Pi que cambió la persona sale EDITADO con Pi y sale 3» pide el mismo cambio como EDITADO, exit 3; `core/contracts/doctor.md` dice «Si queda EDITADO, sale 3».
  - «A1 (editado)»: edita `~/.codex/agents/planner.toml`, `~/.pi/agent/agents/planner.md` y `~/.local/bin/pi-planner` y espera `--fix` exit 0. Los de Pi no tienen cabecera: son EDITADO y `--fix` sale 3. `planner.toml` (con cabecera) se clasifica ACTUALIZABLE; `--fix` lo conserva (comprobado a mano en un HOME temporal con una nota añadida) pero sale 1, no 0.
- Causa: el tramo 1 corrió solo con diagnóstico de Claude Code (`--only claude`), así que estas expectativas de exit 0 nunca se evaluaron con Codex y Pi en el diagnóstico. Con A3 (diagnóstico de las tres) el contrato de salida (EDITADO → 3) y estas aserciones no pueden cumplirse a la vez. No cambié las aserciones: el Scope dice que no se tocan y el tramo 3 (3.3) autoriza ajustar A1 «sin debilitarla» solo cuando renueve lo antiguo.
- Decisión que necesita el planner (sin tomarla aquí): (a) ajustar las dos aserciones de exit de A1 a 3 cuando quede EDITADO, o (b) tratar como ACTUALIZABLE lo que no trae cabecera, lo que contradice el contrato. Se recomienda (a), con revisión del tramo 2 antes de A5. Después se corre `node --test tests/doctor/*.test.mjs` de nuevo.
- Cambio de producto fuera del tramo 2 incluido en el archivo: `capturarEditados`/`restaurarEditados` ya guardan y devuelven `directorio` (copias de skills en modo descarga) y `codex-reglas`, y la compactación de Pi por modelo. Es lo que pide el tramo 3 (`directorio` EDITADO); revisar si se queda o se pasa al tramo 3.
- Sin hacer: 2.3 `kit-nota done` (la prueba del segmento falla), 2.4 (skill, contrato, referencia y `docs/como-funciona.md` dependen de la decisión de arriba). Sin commit.
- Segmento 2 (builder, cierre): D-09 aplicado. En `tests/doctor/fix-herramientas.test.mjs` las dos pruebas «A1 (editado)» y «A1 (compactación de Pi)» esperan salida 3 (antes 0) y siguen exigiendo que los archivos no cambien. Es el único cambio de aserciones; la Scope dice que no se cambian, pero D-09 lo aprueba.
- Cambiados en 2.4: `core/skills/doctor/SKILL.md` (tres herramientas, «no instalada», `--fix` con `install.sh --project`, aviso de permiso de Codex fuera del proyecto), `core/contracts/doctor.md` (alcance, referencia, asignación por herramienta, `--fix`), `core/references/planner/doctor.md` y la línea del doctor en `docs/como-funciona.md`.
- Pasos 2.3 y 2.4 hechos (`kit-nota done`). Falta A4 (revisión manual con sesión real en cada herramienta, a cargo de la persona). Tramo 3 (marca global, reparación de EDITADO en `directorio` y `codex-reglas`, `./verify` final) sigue pendiente. `segment:` queda en 2. Sin commit.
- Aislamiento: todas las corridas de este tramo fijaron HOME, CODEX_HOME y PI_CODING_AGENT_DIR en una carpeta temporal bajo el scratchpad.
- Revisión del tramo 2: APPROVED (planner). 25 pruebas; Fingerprint 2d4c63540368. Informe real de solo lectura en este repo y en Flucastr.Byteria sin escrituras; carpetas propias, `descarga` y agente de Codex faltante se comportan como pide el plan. A4: falta la prueba en sesión real de cada herramienta (persona).
- Para el paso 3.4: en `core/contracts/doctor.md`, la frase «Las carpetas de Codex y Pi de la referencia son las de la instalación real» es falsa; son las de por defecto dentro del HOME temporal. Corregirla.
