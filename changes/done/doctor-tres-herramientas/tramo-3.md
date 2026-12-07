# Tramo 3 (done) — doctor-tres-herramientas

### Segment 3 — Story: doctor sirve a las tres herramientas (reparación)
Context: `runtime/kit-doctor.mjs:208-240` (`clasificar`: archivo sin cabecera en la primera línea = EDITADO), `:382-475` (`capturarEditados`, `arreglar`); `tools/install/lock.sh` (marca de proyecto); `install.sh:246` (manifiesto), `:402` (marca).
Edge cases: instalación previa sin marca global (sigue EDITADO e indica `bash install.sh`); marca ilegible (ROTO); lanzador con cabecera en la segunda línea; segunda corrida de `--fix`; `--dry-run` no escribe.
Contracts to keep: lo EDITADO queda igual y sale 3; `uninstall.sh` no cambia y borra la marca global por el manifiesto; `--fix` no duplica reglas ni hooks.
Concrete example of the expected result: agente instalado por un kit anterior y sin tocar → `ACTUALIZABLE` y `--fix` lo renueva; el mismo agente editado → `EDITADO` y se conserva.
Do not touch: `uninstall.sh`, `tools/uninstall/`, `adapters/`, `core/agents/`.
Files: `runtime/kit-doctor.mjs`, `install.sh`, `tools/install/lock.sh`
WHEN una entrada de cualquier herramienta está antigua, rota o falta THEN `--fix` la repara y conserva lo editado (A5, D-04)
Acceptance:
- A5: reparación de las tres, marca global y segunda corrida en 0; check with `node --test tests/doctor/fix-tres.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/fix-tres.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 3.1 Crea `tests/doctor/fix-tres.test.mjs` (A5); córrelo antes de editar producto y pega la salida en Notes. Check: `node --test tests/doctor/fix-tres.test.mjs`; expect exit distinto de 0.
- [ ] 3.2 Escribe y registra la marca global desde `install.sh` con `tools/install/lock.sh` (A5, D-04). Check: `bash -n install.sh`; expect exit 0.
- [ ] 3.3 En `runtime/kit-doctor.mjs` clasifica con la marca global y repara las tres sin pisar EDITADO; ajusta la prueba de A1 si ahora renueva lo antiguo, sin debilitarla (A5). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
- [ ] 3.4 Actualiza `core/skills/doctor/SKILL.md` y `core/contracts/doctor.md` con `--fix` y la marca global (A5). Check: `git diff --check`; expect exit 0.
- [ ] 3.5 Corre `./verify` desde la raíz, con los cambios de `runtime/kit-doctor.mjs` ya listos (≈5 min). Check: `./verify`; expect `VERIFY OK`.
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A5.

## Evidence
- 3.1 / A5 (falla antes, `node --test tests/doctor/fix-tres.test.mjs`, HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales): exit 1; 4 pruebas, falla «el agente de Codex editado sale EDITADO» (salía ACTUALIZABLE) y ENOENT sobre `marca.json`.
- 3.3 check `node --test tests/doctor/fix-tres.test.mjs` (entorno temporal): exit 0; 4 pruebas pasan (reparación de las tres con segunda corrida en 0, EDITADO conservado con salida 3, marca global registrada y borrada por uninstall, instalación sin marca → EDITADO).
- 3.3 check `node --test tests/doctor/*.test.mjs` (entorno temporal, tras D-10 y D-11): exit 0; 29 pruebas pasan, 0 fallan.
- 3.4 check `git diff --check`: exit 0 (sin errores de espacios en el diff).
- 3.5 `./verify` (raíz, entorno temporal con HOME, CODEX_HOME y PI_CODING_AGENT_DIR; identidad de Git por variables): VERIFY OK, exit 0; 40 pasos, 325 s, 22 corridos y 18 reutilizados; Fingerprint: 2dcc4a8d93ed.

## Notes
- Tramo 3 (story «doctor sirve a las tres herramientas (reparación)»). Archivos: `runtime/kit-doctor.mjs` (`marcarGlobal`, `marcar-global`, `leerMarcaGlobal`, `huellaDe`, `clasificar` con la marca global, `arreglar` quita enlaces ROTOS y ya no captura `otras`), `install.sh` y `tools/install/lock.sh` (`escribir_marca_global`), `tests/doctor/fix-tres.test.mjs` (nuevo), `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`. Decisiones nuevas: D-10 (clasificación con la marca global) y D-11 (quitar el enlace ROTO antes de reinstalar). Sin cambios en `tools/install/links.sh`.
- Medición del paso 10c de `./verify`: 60 s (tramo 3). El valor `segundos: 1` de `tools/verify/areas.json` sigue sin cambiar: fuera de Scope de este tramo.
- Error del builder: un `./verify` se lanzó antes de crear los HOME temporales y lo detuve; se relanzó completo con ellos. El `sh -c` de una prueba intermedia lo lanzó el builder sin necesidad; no cambia el resultado.
- Revisión final de los tramos 1–3: APPROVED (planner). `./verify` Fingerprint 2dcc4a8d93ed vigente (`estado` exit 0); pruebas previas del doctor sin cambios de aserciones. Sobre una copia del kit con HOME aislado: antiguo → ACTUALIZABLE y renovado; editado conservado (repo y `descarga`); sin marca global → EDITADO con aviso; desinstalar no deja restos; `--dry-run` no escribe. Pendiente: A4 en sesión real (persona) y tramos 4 y 5 sin escribir.
