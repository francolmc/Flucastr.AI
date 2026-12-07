# Tramo 1 (done) — doctor-tres-herramientas

### Segment 1 — Story: doctor sirve a las tres herramientas (`--fix` no destruye)
Context: `runtime/kit-doctor.mjs:433-475` (`arreglar`, llama a `install.sh --only claude` en la 463 y lo anuncia en la 443); `install.sh:355-374` (desinstala lo anterior); `~/.flucastr-ai/manifiesto.txt` (`tipo<TAB>ruta<TAB>dato`, primera línea `modo`); `tests/doctor/ayudas.mjs` (`instalar`, `caso`).
Edge cases: solo Claude instalado (sigue con `--only claude`); modo `descarga`; archivo de Codex o Pi editado a mano; ajustes de compactación de Pi en su `settings.json`; `CODEX_HOME` o `PI_CODING_AGENT_DIR` propios.
Contracts to keep: códigos de salida 0/1/2/3; lo EDITADO no se toca; sin `--fix` no se escribe nada.
Concrete example of the expected result: tres herramientas instaladas y falta un enlace de Claude → `--fix` lo repone; `~/.codex/agents/planner.toml` y `pi-planner` siguen idénticos.
Do not touch: `install.sh`, `uninstall.sh`, `tools/uninstall/`, `adapters/`.
Files: `runtime/kit-doctor.mjs`, `tools/verify/offline-selftests.sh`, `tools/verify/areas.json`
WHEN `--fix` repara Claude con Codex y Pi instalados THEN sus archivos y enlaces quedan byte a byte igual y en el manifiesto (A1)
WHEN corre `./verify` y cambia el doctor o el instalador THEN se ejecutan `tests/doctor/` (A2)
Acceptance:
- A1: `--fix` conserva Codex y Pi en modo repo y `descarga`; check with `node --test tests/doctor/fix-herramientas.test.mjs`; expect exit 0. Falla antes: `node --test tests/doctor/fix-herramientas.test.mjs`; esperado exit distinto de 0
- A2: el paso 10c incluye el doctor; check with `grep -q "tests/doctor/\*.test.mjs" tools/verify/offline-selftests.sh`; expect exit 0.
TODO:
- [ ] 1.1 Crea `tests/doctor/fix-herramientas.test.mjs` (A1); córrelo antes de editar producto y pega la salida en Notes. Check: `node --test tests/doctor/fix-herramientas.test.mjs`; expect exit distinto de 0.
- [ ] 1.2 En `runtime/kit-doctor.mjs` aplica D-02 y deja intactos archivos, enlaces y ajustes de Codex y Pi del manifiesto (A1). Check: `node --test tests/doctor/fix-herramientas.test.mjs`; expect exit 0.
- [ ] 1.3 Suma `tests/doctor/*.test.mjs` al paso 10c y, en `tools/verify/areas.json`, sus rutas del doctor e instalador, también para la caché (A2, D-03). Check: `node --test tests/verify-niveles/lista.test.mjs`; expect exit 0.
Segment verification: `node --test tests/doctor/*.test.mjs` — level 1; exit 0; covers A1, A2.

## Evidence
- 1.1 / A1 (falla antes, `node --test tests/doctor/fix-herramientas.test.mjs`, exit 1): repo: tras `--fix`, el árbol de Codex y Pi quedó `{}` (install.sh --only claude borró lo de Codex y Pi); descarga: `--fix` salió 2 (`EINVAL readlink` sobre una copia), con `FALTANTE planner.md` y nueve «enlace apunta a otro lugar».
- 1.2 check `node --test tests/doctor/fix-herramientas.test.mjs`: exit 0; 2 pruebas pasan (modo repo y modo descarga).
- 1.3 check `node --test tests/verify-niveles/lista.test.mjs`: exit 0; 2 pruebas pasan.
- A2 `grep -q "tests/doctor/\*.test.mjs" tools/verify/offline-selftests.sh`: exit 0.
- Verificación del tramo `node --test tests/doctor/*.test.mjs`: exit 0; 15 pruebas, 21 s (límite 3 min).
- `./verify --cambios`: VERIFY OK; 40 pasos corrieron, 352 s; Fingerprint: d400bab2d6e4.
- 1.1 / A1 (tercera vuelta, `node --test tests/doctor/fix-herramientas.test.mjs` con HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales): exit 1; falla «se conserva lo editado» en `.codex/agents/planner.toml` (la persona lo editó y conservó la cabecera) y «Pi en su carpeta propia queda igual» (`PI_CODING_AGENT_DIR=…/mi-pi` sin Codex: el árbol de Pi quedó `{}`).
- 1.2 check `node --test tests/doctor/fix-herramientas.test.mjs` (mismo entorno temporal): exit 0; 5 pruebas pasan (modo repo, modo descarga, editado con cabecera, carpeta propia y compactación de Pi en settings.json).
- 1.3 check `node --test tests/verify-niveles/lista.test.mjs`: exit 0; 2 pruebas pasan.
- A2 `grep -q "tests/doctor/\*.test.mjs" tools/verify/offline-selftests.sh`: exit 0.
- Verificación del tramo `node --test tests/doctor/*.test.mjs` (entorno temporal): exit 0; 17 pruebas pasan.
- `./verify --cambios` (entorno temporal, identidad de Git por variables GIT_AUTHOR/COMMITTER): VERIFY OK, exit 0; Fingerprint: eb2a6b6c57c3. Un primer intento falló en el paso 13 por «Author identity unknown» (el HOME temporal no tiene `~/.gitconfig`); no era del producto.

## Notes
- Tramo 1 (story «doctor sirve a las tres herramientas (`--fix` no destruye)»). Archivos: `tests/doctor/fix-herramientas.test.mjs` (nuevo), `runtime/kit-doctor.mjs` (`manifiestoReal`, `modoInstalado`, `registraOtrasHerramientas`, `argumentosInstalar`; `referencia` y `arreglar` usan el modo), `tools/verify/offline-selftests.sh` (10c suma `tests/doctor/*.test.mjs`), `tools/verify/areas.json` (solo la línea del 10c). Decisión nueva: D-06 (la referencia sigue el modo `descarga`).
- Incidente (antes del paso 1.1, durante la exploración): una instalación de prueba con HOME temporal escribió `~/.codex/agents/builder.toml` y `planner.toml` reales, porque `CODEX_HOME=/home/franco/.codex` viene del entorno del shell. El contenido es el generado desde el repo; no hay copia previa. Las pruebas nuevas fijan `CODEX_HOME` y `PI_CODING_AGENT_DIR` dentro del HOME temporal. Revisar con la persona.
- `segundos: 1` del 10c en `areas.json` sigue sin medir; medir en el tramo 3 (`./verify`).
- Cierre de la historia 1 (segment 1): pasos 1.1 a 1.3 hechos; checks y `./verify --cambios` en verde. `segment:` queda en 1: el segmento 2 es otra historia y lo reaprueba el planner. Pendiente para el segmento 2: A3 (paso 2.1, con falla antes), A4 y la skill, contrato y referencia del doctor. La marca global (tramo 3) sigue fuera de este tramo.
- Devuelto: defecto — tramo 1 — runtime/kit-doctor.mjs:489, A1: `--fix` sobrescribe archivos de Codex y Pi editados a mano (`.codex/agents/planner.toml`, `.pi/agent/agents/planner.md`, `~/.local/bin/pi-planner`): contradice el paso 1.2 y «lo EDITADO no se toca».
- Devuelto: defecto — tramo 1 — runtime/kit-doctor.mjs:181, A1: con `PI_CODING_AGENT_DIR` propio (`$HOME/mi-pi`) y sin Codex, la detección por nombre de carpeta no ve Pi, pasa `--only claude` y borra sus agentes y skills (borde «carpetas propias»). Aplica igual a `CODEX_HOME`.
- Relanzamiento: ambos casos necesitan prueba en `tests/doctor/fix-herramientas.test.mjs` que falle antes de corregir. Cubre también los ajustes de compactación de Pi en su `settings.json`.
- Aislamiento obligatorio en toda prueba y comando de exploración: fijar `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` en carpetas temporales. El shell define `CODEX_HOME` real; `tests/doctor/ayudas.mjs` hoy lo hereda.
- Segmento 1 (historia «doctor sirve a las tres herramientas (`--fix` no destruye)»), segunda corrida: devueltos los dos defectos; corregidos con pruebas que fallaban antes. Archivos: `runtime/kit-doctor.mjs` (`esDeOtraHerramienta`, `registraOtrasHerramientas`, `capturarOtras`, `restaurarOtras`, importa `chmodSync`), `tests/doctor/fix-herramientas.test.mjs` (dos pruebas nuevas: editado con cabecera y carpeta propia; y una de compactación de Pi), `tests/doctor/ayudas.mjs` (`entornoAislado`: `instalar` y `doctor` fijan CODEX_HOME y PI_CODING_AGENT_DIR dentro del HOME temporal), `tools/verify/offline-selftests.sh` y `tools/verify/areas.json` (sin cambio nuevo).
- Decisiones nuevas: D-07 (`--fix` devuelve archivos y enlaces de Codex y Pi tal como estaban; no actualiza los obsoletos, eso es del tramo 3) y D-08 (qué línea del manifiesto es de Codex o Pi).
- Límite conocido: `directorio` (copias de skills en modo descarga) y los `hook-compact`/`codex-reglas` no se devuelven si los editan a mano; quedan para el tramo 2 (clasificación) o 3.
- Incidente de la exploración: el `~/.codex` real tiene mtime 17:57 desde antes de esta corrida; estas corridas no lo tocaron. Revisar con la persona si los `builder.toml` y `planner.toml` de ese incidente deben quitarse.
- Cierre de la historia 1 (segment 1): pasos 1.1 a 1.3 hechos; checks y `./verify --cambios` en verde. `segment:` queda en 1: los tramos 2 y 3 los reaprueba el planner.
- Revisión del tramo 1: APPROVED (planner). A1 y A2 cumplen; 18 pruebas en verde; `./verify --cambios` con Fingerprint eb2a6b6c57c3.
- Pasa al tramo 3 (A5, «sin pisar EDITADO»): `--fix` todavía sobrescribe `.codex/rules/flucastr.rules` editado y, en modo `descarga`, una copia de skill editada (`directorio`). Reproducido en la revisión. Tampoco actualiza archivos antiguos de Codex y Pi (D-07).
- Para el tramo 2 (A3): en modo `descarga` una copia de skill borrada (`directorio`) sale «sana»; el diagnóstico debe verla, en las tres herramientas.
- Para el tramo 3: medir `segundos` del paso 10c (las pruebas del doctor tardan ≈34 s).
- Corrección a la nota del incidente: `~/.codex/agents/builder.toml` y `planner.toml` son archivos legítimos de la instalación, registrados en el manifiesto. No se quitan.
