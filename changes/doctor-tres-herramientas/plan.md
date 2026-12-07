---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/doctor-tres-herramientas
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
approved_hash: 89312a4ba75f5907
memoria: 1
---
# doctor para Claude Code, Codex y Pi

## Goal
`kit doctor` revisa y repara la instalación de Claude Code, Codex y Pi sin borrar ni pisar nada, y el planner puede usarlo desde cualquiera de las tres.

## Request
1. `doctor` revisa Claude Code, Codex y Pi.
2. `--fix` repara las tres sin pisar lo editado.
3. La marca de versión sirve para cualquier herramienta.
4. Corregir los dos fallos de `diagnose`.
5. Los avisos de `diagnose` corresponden a la herramienta usada.
6. El planner ejecuta `doctor` en las tres.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 2 | A1, A2 | done | segment 1 (en `plan.md`) |
| 1 | A3 | done | segment 2 (en `plan.md`) |
| 6 | A4 | done | segment 2 (en `plan.md`); falta la prueba manual de la persona |
| 2 | A5 | done | segment 3 (en `plan.md`) |
| 3 | — marca de proyecto fuera de `.claude/` | pending | segment 5 |
| 4 | — `Acceptance:` y `PATH` | pending | segment 4 |
| 5 | — avisos por herramienta | pending | segment 4 |

## Exploration
Reproducido con `HOME` temporal y las tres herramientas: `kit doctor <p> --fix` borra agentes, skills, lanzadores y `kit-run` de Codex y Pi, y sale 0 «sana». Causa: `install.sh --only claude` desinstala todo el manifiesto y reinstala solo Claude. Un agente generado antiguo sale EDITADO (sin cabecera ni marca global). `tests/doctor/` no corre en `./verify`.
La revisión a fondo del proyecto y su plan de actualización son otro cambio, posterior.
Superficie:
- Cambia: `runtime/kit-doctor.mjs`, `runtime/doctor/herramientas.mjs` (nuevo), `tools/verify/offline-selftests.sh`, `tools/verify/areas.json`, `install.sh`, `tools/install/lock.sh`.
- Puede cambiar: `tests/doctor/**`, `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/references/planner/doctor.md`, `docs/como-funciona.md`.
- No tocar: `core/agents/`, `uninstall.sh`, `tools/uninstall/`, `adapters/`, `AGENTS.md`, `old/`, `changes/done/`.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
Executor: builder, porque no es pequeño; requisitos, rutas y comprobaciones son accesibles, sin credenciales ni despliegue.

## Scope
Producto: las rutas de «Cambia».
Scope ampliable para pruebas: `tests/doctor/**`.
Scope ampliable para documentación: `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/references/planner/doctor.md`, `docs/como-funciona.md`.
Scope ampliable para registros del cambio: `changes/doctor-tres-herramientas/**`.
Las pruebas usan siempre `HOME` y proyecto temporales; nunca el `HOME` real. Las aserciones actuales de `tests/doctor/` no se cambian.

## Verification
`./verify` — salida 0 (≈5 min, estimado), una vez al final.

## Steps
Excepción de tamaño: tres tramos con bordes de tres herramientas y campos de tramo listo.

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
- 2.1 / A3 (falla antes, `node --test tests/doctor/herramientas.test.mjs`, HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales): exit 1; faltan «OK Codex: instalación sana» y «Codex: no instalada»; el informe anterior da «OK proyecto: instalación sana (63 entradas)» sin Codex ni Pi.
- 2.2 check `node --check runtime/doctor/herramientas.mjs`: exit 0.
- 2.3 / A3 check `node --test tests/doctor/herramientas.test.mjs` (entorno temporal): exit 0; 7 pruebas pasan.
- 2.3 / A1 y A3, check `node --test tests/doctor/*.test.mjs` (entorno temporal, tras aplicar D-09): exit 0; 25 pruebas pasan, 0 fallan.
- 2.4 check `grep -n "no se revisan\|out of scope" core/skills/doctor/SKILL.md core/contracts/doctor.md`: sin coincidencias (exit 1); `git diff --check`: exit 0.
- Verificación del tramo `./verify --cambios` (entorno temporal, identidad de Git por variables GIT_AUTHOR/COMMITTER, TMPDIR=/tmp): VERIFY OK, exit 0; 40 pasos, 23 corridos y 17 reutilizados; Fingerprint: 2d4c63540368.
- A4 (revisión manual, no hecha por el builder): la persona prueba una sesión real del planner en Claude Code, Codex y Pi con la skill y la referencia.
- 3.1 / A5 (falla antes, `node --test tests/doctor/fix-tres.test.mjs`, HOME, CODEX_HOME y PI_CODING_AGENT_DIR temporales): exit 1; 4 pruebas, falla «el agente de Codex editado sale EDITADO» (salía ACTUALIZABLE) y ENOENT sobre `marca.json`.
- 3.3 check `node --test tests/doctor/fix-tres.test.mjs` (entorno temporal): exit 0; 4 pruebas pasan (reparación de las tres con segunda corrida en 0, EDITADO conservado con salida 3, marca global registrada y borrada por uninstall, instalación sin marca → EDITADO).
- 3.3 check `node --test tests/doctor/*.test.mjs` (entorno temporal, tras D-10 y D-11): exit 0; 29 pruebas pasan, 0 fallan.
- 3.4 check `git diff --check`: exit 0 (sin errores de espacios en el diff).
- 3.5 `./verify` (raíz, entorno temporal con HOME, CODEX_HOME y PI_CODING_AGENT_DIR; identidad de Git por variables): VERIFY OK, exit 0; 40 pasos, 325 s, 22 corridos y 18 reutilizados; Fingerprint: 2dcc4a8d93ed.
## Notes
- Tramo 3 (story «doctor sirve a las tres herramientas (reparación)»). Archivos: `runtime/kit-doctor.mjs` (`marcarGlobal`, `marcar-global`, `leerMarcaGlobal`, `huellaDe`, `clasificar` con la marca global, `arreglar` quita enlaces ROTOS y ya no captura `otras`), `install.sh` y `tools/install/lock.sh` (`escribir_marca_global`), `tests/doctor/fix-tres.test.mjs` (nuevo), `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`. Decisiones nuevas: D-10 (clasificación con la marca global) y D-11 (quitar el enlace ROTO antes de reinstalar). Sin cambios en `tools/install/links.sh`.
- Medición del paso 10c de `./verify`: 60 s (tramo 3). El valor `segundos: 1` de `tools/verify/areas.json` sigue sin cambiar: fuera de Scope de este tramo.
- Error del builder: un `./verify` se lanzó antes de crear los HOME temporales y lo detuve; se relanzó completo con ellos. El `sh -c` de una prueba intermedia lo lanzó el builder sin necesidad; no cambia el resultado.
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
- Revisión final de los tramos 1–3: APPROVED (planner). `./verify` Fingerprint 2dcc4a8d93ed vigente (`estado` exit 0); pruebas previas del doctor sin cambios de aserciones. Sobre una copia del kit con HOME aislado: antiguo → ACTUALIZABLE y renovado; editado conservado (repo y `descarga`); sin marca global → EDITADO con aviso; desinstalar no deja restos; `--dry-run` no escribe. Pendiente: A4 en sesión real (persona) y tramos 4 y 5 sin escribir.

