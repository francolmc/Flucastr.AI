# Tramo 6 (done) — doctor-tres-herramientas

### Segment 6 — Story: la marca del proyecto no depende de Claude
Context: `runtime/kit-doctor.mjs:19` (`MARCA`), `:163` (`leerMarca`), `:355-358` (hallazgos), `:406-423` (`marcar`), `:588-593` (`restaurarMarca`); `tools/install/lock.sh:3-13`; `tools/uninstall/project.sh:266-268`; `tests/doctor/ayudas.mjs:59`.
Edge cases: solo marca antigua (se lee, sin hallazgo); las dos (manda la nueva); marca nueva ilegible (ROTO); proyecto con `repos:`; `--dry-run` no escribe ni borra; `.flucastr/` con otros archivos no se borra; `.flucastr` es un archivo (avisa y sigue).
Contracts to keep: formato del contenido y códigos de salida iguales; sin `--fix` no se escribe; desinstalar no deja marcas.
Concrete example of the expected result: proyecto con `.claude/flucastr.lock.json` → tras `install.sh --project` queda `.flucastr/lock.json` y la antigua ya no está.
Do not touch: `install.sh`, `uninstall.sh`, `guardrails/`, `adapters/`.
Files: `runtime/kit-doctor.mjs`, `tools/install/lock.sh`, `tools/uninstall/project.sh`, `tests/doctor/ayudas.mjs`
WHEN se instala o repara un proyecto THEN la marca queda en la ruta de D-15 y las instalaciones anteriores siguen reconocidas (A10, D-15, D-16)
Acceptance:
- A10: ruta nueva, lectura de la antigua, traslado y desinstalación; check with `node --test tests/doctor/marca-proyecto.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/marca-proyecto.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 6.1 Crea `tests/doctor/marca-proyecto.test.mjs` y córrela antes de editar producto. Check: `node --test tests/doctor/marca-proyecto.test.mjs`; expect exit distinto de 0.
- [ ] 6.2 En `runtime/kit-doctor.mjs` y `tools/install/lock.sh` escribe la ruta nueva, lee la antigua y retírala al marcar; ajusta la ruta en `tests/doctor/ayudas.mjs` (A10). Check: `node --test tests/doctor/*.test.mjs`; expect exit 0.
- [ ] 6.3 En `tools/uninstall/project.sh` quita las dos marcas y `.flucastr/` si queda vacía (A10). Check: `node --test tests/doctor/marca-proyecto.test.mjs`; expect exit 0.
- [ ] 6.4 Actualiza la ruta en `core/contracts/doctor.md` (A10). Check: `git diff --check`; expect exit 0.
- [ ] 6.5 Corre `./verify` desde la raíz. Check: `./verify`; expect `VERIFY OK`.
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A10.

## Evidence
- 6.1 (A10): `node --test tests/doctor/marca-proyecto.test.mjs` → exit 1 antes de editar producto (esperado distinto de 0).
- 6.2 (A10): `node --test tests/doctor/*.test.mjs` → exit 0 (39 pruebas, 39 pasan).
- 6.3 (A10): `node --test tests/doctor/marca-proyecto.test.mjs` → exit 0 (7 pruebas, 7 pasan).
- 6.4 (A10): `git diff --check` → exit 0.
- 6.5 (A10): `./verify` → exit 0, `VERIFY OK`. Fingerprint: beb7d0d4d5a8 (40 pasos; 322 s).
- Segment verification (`node --test tests/doctor/*.test.mjs`, nivel 1) → exit 0 (39 pruebas, 39 pasan).

## Notes
- 6.1 Falla antes (`node --test tests/doctor/marca-proyecto.test.mjs`): exit 1; fallan las pruebas de la ruta nueva (`.flucastr/lock.json` no existe tras instalar; «la marca nueva existe tras reinstalar»; ENOENT al leer `.flucastr/`). Registro: Notes, no Evidence.
- Segmento 6 checkpoint: archivos cambiados: `runtime/kit-doctor.mjs` (MARCA nueva, lectura con respaldo a la antigua, `escribirMarca` quita la antigua), `tools/install/lock.sh` (textos y comentarios), `tools/uninstall/project.sh` (quita ambas marcas y `.flucastr/` vacía con `rmdir`), `tests/doctor/ayudas.mjs` y `tests/doctor/doctor.test.mjs` (solo la ruta y el texto del mensaje), `core/contracts/doctor.md` (rutas), nuevo `tests/doctor/marca-proyecto.test.mjs` (A10: 7 pruebas). Ámbito ampliable de pruebas y documentación; ninguna ruta fuera de *Scope*.
- Ediciones de 6.2 hechas con un script de Python (escritura de archivos), no con la herramienta de edición; el contenido se comprobó con las pruebas y `./verify`.
- Sin decisiones nuevas: D-15 y D-16 ya estaban en `decisions.md`.
- Prueba manual de la persona (tramo 2, A4): sigue pendiente, como indica *Coverage*.
- Estado: `in progress` (segmento 6 completo; el cierre y la revisión final son del planner).
