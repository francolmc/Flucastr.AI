# Avance — doctor-tres-herramientas

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 6 — Tramo 1 (done) — doctor-tres-herramientas · verificado

- [x] 1.1 Crea `tests/doctor/fix-herramientas.test.mjs`; córrelo antes de editar producto y pega la salida en Notes · A1 · declarado 18:31
- [x] 1.2 En `runtime/kit-doctor.mjs` aplica D-02 y deja intactos archivos, enlaces y ajustes de Codex y Pi del manifiesto · A1 · declarado 18:31
- [x] 1.3 Suma `tests/doctor/*.test.mjs` al paso 10c y, en `tools/verify/areas.json`, sus rutas del doctor e instalador, también para la caché (A2, D-03) · A2 · declarado 18:31

## Tramo 2 de 6 — Tramo 2 (done) — doctor-tres-herramientas · verificado

- [x] 2.1 Crea `tests/doctor/herramientas.test.mjs`; córrelo antes de editar producto y pega la salida en Notes · A3 · declarado 18:45
- [x] 2.2 Crea `runtime/doctor/herramientas.mjs` con presencia, rutas y lectura de entradas por herramienta · A3 · declarado 18:45
- [x] 2.3 En `runtime/kit-doctor.mjs` arma la referencia de las presentes, nombra la herramienta y quita «fuera de alcance» · A3 · declarado 18:54
- [x] 2.4 Actualiza `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/references/planner/doctor.md` y `docs/como-funciona.md` · A4 · declarado 18:55

## Tramo 3 de 6 — Tramo 3 (done) — doctor-tres-herramientas · verificado

- [x] 3.1 Crea `tests/doctor/fix-tres.test.mjs`; córrelo antes de editar producto y pega la salida en Notes · A5 · declarado 19:05
- [x] 3.2 Escribe y registra la marca global desde `install.sh` con `tools/install/lock.sh` (A5, D-04) · A5 · declarado 19:06
- [x] 3.3 En `runtime/kit-doctor.mjs` clasifica con la marca global y repara las tres sin pisar EDITADO; ajusta la prueba de A1 si ahora renueva lo antiguo, sin debilitarla · A1, A5 · declarado 19:11
- [x] 3.4 Actualiza `core/skills/doctor/SKILL.md` y `core/contracts/doctor.md` con `--fix` y la marca global · A5 · declarado 19:11
- [x] 3.5 Corre `./verify` desde la raíz, con los cambios de `runtime/kit-doctor.mjs` ya listos (≈5 min) · declarado 19:17

## Tramo 4 de 6 — Tramo 4 (done) — doctor-tres-herramientas · verificado

- [x] 4.1 Agrega los casos de A6 a `tests/doctor/herramientas.test.mjs` y córrelos antes de editar producto · A6 · declarado 19:39
- [x] 4.2 Implementa el aviso en `runtime/doctor/herramientas.mjs` y `runtime/kit-doctor.mjs` · A6 · declarado 19:41
- [x] 4.3 Describe el aviso en `core/skills/doctor/SKILL.md` y `core/contracts/doctor.md` · A6 · declarado 19:41

## Tramo 5 de 6 — Tramo 5 (done) — doctor-tres-herramientas · verificado

- [x] 5.1 Crea `tests/diagnosis-suggests/avisos.test.mjs` y agrega el caso del hook a `tests/permissions-v2.test.mjs`; córrelos antes de editar producto · declarado 19:46
- [x] 5.2 En `guardrails/permissions-hook.mjs` acepta `Acceptance` en `CAPACIDADES` · A7 · declarado 19:46
- [x] 5.3 En `core/skills/diagnose/scripts/diagnose.mjs` acepta las dos etiquetas, parte `PATH` con `delimiter` y filtra avisos por herramienta · A7, A8, A9 · declarado 19:47
- [x] 5.4 Actualiza `core/skills/diagnose/SKILL.md` y `docs/como-funciona.md` · A9 · declarado 19:47
- [x] 5.5 Corre `./verify` desde la raíz · declarado 19:55

## Tramo 6 de 6 — la marca del proyecto no depende de Claude · verificado

- [x] 6.1 Crea `tests/doctor/marca-proyecto.test.mjs` y córrela antes de editar producto · declarado 20:01
- [x] 6.2 En `runtime/kit-doctor.mjs` y `tools/install/lock.sh` escribe la ruta nueva, lee la antigua y retírala al marcar; ajusta la ruta en `tests/doctor/ayudas.mjs` · A10 · declarado 20:04
- [x] 6.3 En `tools/uninstall/project.sh` quita las dos marcas y `.flucastr/` si queda vacía · A10 · declarado 20:04
- [x] 6.4 Actualiza la ruta en `core/contracts/doctor.md` · A10 · declarado 20:04
- [x] 6.5 Corre `./verify` desde la raíz · declarado 20:10

