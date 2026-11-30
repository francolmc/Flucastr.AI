---
status: done
format: 2
branch: feature/P13-scripts
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
---
# P13-scripts

Excepción de tamaño: la persona eligió un solo plan de 3 tramos; cada mudanza toca ruta nueva, envoltorio y las pruebas que apuntan a ella.
Revisión: fin de historia

## Goal
Un solo punto de entrada, `scripts/kit <subcomando>`, con las implementaciones en `runtime/` y las rutas viejas funcionando como envoltorios.

## Exploration
- D-01 a D-05. `report` ya vive en `observability/runs-report.mjs`; `ventanas` es `scripts/resolver.mjs ventanas`.
- `kit-check`, `kit-scope`, `kit-close`, `kit-run`, `kit-await`, `kit-escalera` están en `scripts/`; `runtime/` no existe. Todas calculan la raíz con `..`, válido también desde `runtime/`.
- Fallo previo 1: `install-remote.sh` (`copiar_permitidas`) solo copia `scripts tools adapters core`; desde esa copia `install.sh --dry-run` sale 1 (`No encuentro templates/`) y los scripts fallan con `ERR_MODULE_NOT_FOUND`.
- Fallo previo 2: en una ruta con espacios `kit-close --help` sale 0 sin imprimir (guarda `file://${process.argv[1]}`, también en `kit-scope`).
- A2 sale 0 sin `kit.mjs`; `tests/kit-close/` no tiene `*.test.mjs`. Prueba la línea base, no los subcomandos: eso lo cubre A3.
- Línea base (Node 24.22.1, WSL2, sandbox): kit-check/scope/close y structure, 2 s; kit-run, compaction/kit-run y kit-await, 45 s; escalera, evals-builder y temporales, 15 s; aceptación, 45 s; todo exit 0.
- En sandbox, `git status` y `kit-scope` listan dotfiles sin seguimiento en la raíz (`.bashrc`, `.mcp.json`, `.vscode`, etc.): los monta el sandbox, no son del cambio.
- `./verify` en sandbox: exit 1 en paso 5, `EACCES` al abrir `.bash_profile` (dispositivo que monta el sandbox). Es entorno; su duración completa: no verificada.

## Assumptions
- La puerta de `kit run` pasa a buscar en `runtime/`; solo cambia la carpeta nombrada en su mensaje «faltan herramientas». Si se prefiere el texto idéntico, la puerta sigue en `scripts/` y no se toca `tools/run/puerta.mjs`.
- El instalador remoto copia además `runtime guardrails observability memory templates`. Si se excluye, la instalación remota sigue rota y cae A5.
- `kit-status`, `kit-nota`, `kit-verificado` y `kit-termino-codex` no se mueven. `AGENTS.md` lo actualiza el planner al cerrar.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
- Executor: builder, porque el cambio no es pequeño; requisitos, contexto y comprobaciones están definidos y no requiere credenciales, despliegue ni producción. Riesgo de entorno: `./verify` (ver Stop conditions).

## Validation
La persona aprobó el plan y sus criterios en la Puerta 1 (2026-11-30). No eligió salida para `./verify`: rige la Stop condition (el builder se detiene y la persona lo ejecuta).
Tras la revisión final pidió corregir los tres hallazgos menores (D-10): quedan solo las casillas sin marcar del tramo 3; los criterios no cambian.

## Scope
Permitido: `runtime/`, `scripts/kit`, `scripts/kit.mjs`, `scripts/kit-run.mjs`, `scripts/kit-await.mjs`, `scripts/kit-check.mjs`, `scripts/kit-scope.mjs`, `scripts/kit-close.mjs`, `scripts/kit-escalera.mjs`, `tools/run/puerta.mjs`, `evals/builder/lib/variante.mjs`, `install-remote.sh`, `verify`, `tests/kit/`, `tests/kit-run/run.mjs`, `tests/compaction/kit-run.test.mjs`, `tests/structure/`, `tests/evals-builder/variante.test.mjs`, `tests/temporales/estatico.test.mjs`, `tests/spawn-seguro/estatico.mjs`, `tests/README.md`, `README.md`, `docs/como-funciona.md`, `docs/decisions/estructura-objetivo.md`, `changes/P13-scripts/`.

Ediciones de pruebas existentes autorizadas, solo estas: rutas a `runtime/` en las mutaciones M1/M2, la copia y el mensaje de `puerta-preflight` y la lectura de fuente en compaction; seis pares, huella y conteo del inventario; quitar la excepción `runtime/`; añadir `runtime` al kit falso y a las carpetas de ambos escaneos. Ninguna otra aserción cambia.

Fuera: `AGENTS.md`, `core/`, `adapters/`, `models.json`, `old/`, `changes/done/`, edición manual de `pruebas/.temporales/`.

## Verification
`./verify` — nivel 3, sin caché; exit 0. Además `node --test tests/acceptance/*.test.mjs`; exit 0.

## Stop conditions
- Una prueba exige un cambio no autorizado en Scope: PAUSED `motivo=scope`.
- `./verify` falla por `EACCES` del sandbox: PAUSED `motivo=access` con la salida; no sortear el sandbox ni editar la huella.

## Steps
### Segment 1 — Story: la puerta mecánica vive en runtime y se instala
Files: `runtime/kit-check.mjs`, `runtime/kit-scope.mjs`, `runtime/kit-close.mjs`, `scripts/kit-check.mjs`, `scripts/kit-scope.mjs`, `scripts/kit-close.mjs`, `tools/run/puerta.mjs`, `scripts/kit-run.mjs`, `evals/builder/lib/variante.mjs`, `install-remote.sh`
WHEN se llama una ruta vieja THEN responde como antes desde `runtime/` (A4)
Acceptance:
- A4: las tres implementaciones están en `runtime/`; las rutas viejas conservan salida y códigos; la puerta usa `runtime/`; check with `node --test tests/kit-check/run.mjs tests/kit-scope/run.mjs tests/kit-close/run.mjs tests/kit-run/run.mjs tests/structure/wrappers.test.mjs`; expect exit 0.
- A5: en una copia hecha con `copiar_permitidas` bajo una ruta con espacios y vía enlace simbólico, `install.sh --dry-run` sale 0 con `HOME` temporal y las seis rutas viejas imprimen su uso con su código (check, scope, close `--help`: 0; run, await, escalera sin argumentos: 2); check with `node --test tests/kit/instalacion.test.mjs`; expect exit 0.
TODO:
- [x] Crear `tests/kit/instalacion.test.mjs` que extraiga la función real de `install-remote.sh` (A5). Check: `node --test tests/kit/instalacion.test.mjs`; expect fallo antes de corregir.
- [x] Mover con `mv` (sin Git) los tres scripts a `runtime/` y dejar envoltorios en `scripts/`; scope y close exportan `principal` y toda guarda usa `realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)` (A4, A5). Check: `node --test tests/kit-check/run.mjs tests/kit-scope/run.mjs tests/kit-close/run.mjs`; expect exit 0.
- [x] Apuntar `tools/run/puerta.mjs` y el mensaje de `scripts/kit-run.mjs` a `runtime/`; ajustar `puerta-preflight` en `tests/kit-run/run.mjs` (A4). Check: `node tests/kit-run/run.mjs`; expect exit 0.
- [x] Añadir `runtime` a `evals/builder/lib/variante.mjs` y a `tests/evals-builder/variante.test.mjs` (A4). Check: `node --test tests/evals-builder/variante.test.mjs`; expect exit 0.
- [x] Completar la lista de `install-remote.sh` con las cinco carpetas (A5). Check: `node --test tests/kit/instalacion.test.mjs`; expect exit 0.
- [x] Añadir `runtime` en `tests/temporales/estatico.test.mjs` y `tests/spawn-seguro/estatico.mjs`; registrar tres pares en `tests/structure/` (A4). Check: `node --test tests/temporales/estatico.test.mjs tests/spawn-seguro/estatico.mjs tests/structure/wrappers.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit/instalacion.test.mjs tests/kit-check/run.mjs tests/kit-scope/run.mjs tests/kit-close/run.mjs tests/kit-run/run.mjs tests/structure/wrappers.test.mjs tests/evals-builder/variante.test.mjs` — level 1; exit 0; covers A4 A5.

### Segment 2 — Story: el ciclo del builder vive en runtime
Files: `runtime/kit-run.mjs`, `runtime/kit-await.mjs`, `runtime/kit-escalera.mjs`, `scripts/kit-run.mjs`, `scripts/kit-await.mjs`, `scripts/kit-escalera.mjs`
WHEN se llama `kit-run`, `kit-await` o `kit-escalera` por la ruta vieja THEN responde como antes desde `runtime/` (A6)
Acceptance:
- A6: las tres implementaciones están en `runtime/`; el envoltorio de await reexporta sus símbolos y expone la ejecución; salida y códigos se conservan; check with `node --test tests/kit/instalacion.test.mjs tests/kit-run/run.mjs tests/kit-run/pegado.test.mjs tests/kit-await/*.test.mjs tests/escalera/*.test.mjs tests/compaction/kit-run.test.mjs tests/progress/run.mjs tests/temporales/barrido.test.mjs tests/structure/wrappers.test.mjs`; expect exit 0.
TODO:
- [x] Mover con `mv` `scripts/kit-run.mjs` a `runtime/`, importar `casillasDelPlan` desde `observability/`, conservar `scripts/progress-watch.mjs` como vigilante y dejar envoltorio (A6). Check: `node tests/progress/run.mjs`; expect exit 0.
- [x] Apuntar a `runtime/` las mutaciones M1/M2 de `tests/kit-run/run.mjs` y la lectura de `tests/compaction/kit-run.test.mjs` (A6). Check: `node --test tests/kit-run/run.mjs tests/compaction/kit-run.test.mjs`; expect exit 0.
- [x] Mover `scripts/kit-await.mjs` y `scripts/kit-escalera.mjs` a `runtime/` y dejar envoltorios; await exporta `main` (A6). Check: `node --test tests/kit-await/*.test.mjs tests/escalera/*.test.mjs`; expect exit 0.
- [x] Registrar tres pares más, huella y conteo en `tests/structure/` (A6). Check: `node --test tests/structure/wrappers.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit/instalacion.test.mjs tests/kit-run/run.mjs tests/kit-run/pegado.test.mjs tests/kit-await/*.test.mjs tests/escalera/*.test.mjs tests/compaction/kit-run.test.mjs tests/progress/run.mjs tests/temporales/barrido.test.mjs tests/structure/wrappers.test.mjs` — level 1; exit 0; covers A6.

### Segment 3 — Story: un solo punto de entrada
Files: `scripts/kit.mjs`, `scripts/kit`, `verify`
WHEN se corre `scripts/kit <subcomando>` THEN ejecuta el destino con sus argumentos, salida y código (A1, A2, A3)
Acceptance:
- A1: WHEN se corre `scripts/kit --help` THEN lista `run`, `await`, `check`, `scope`, `close`, `escalera`, `report`, `ventanas`, uno por línea, y sale 0; check with `node scripts/kit.mjs --help | rg -c "run|await|check|scope|close"`; expect número ≥ 5.
- A2: WHEN se llama a un subcomando THEN conserva los códigos de salida del script que reemplaza; check with `node --test tests/kit-check/*.test.mjs tests/kit-scope/*.test.mjs tests/kit-close/*.test.mjs tests/kit-run/*.test.mjs`; expect exit 0.
- A3: en los 8 subcomandos, `kit <sub>` y la ruta vieja (`report`: `scripts/runs-report.mjs`; `ventanas`: `scripts/resolver.mjs ventanas`) dan igual stdout, stderr y código, con un caso de error y, salvo `run`, otro que no sea de uso; cada caso fija el código esperado. Sin argumentos o subcomando desconocido: uso en stderr y exit 2. SIGTERM a `kit` termina también el hijo. `scripts/kit --help` equivale a `kit.mjs`. Una copia mutada que devuelve siempre 0 es detectada; check with `node --test tests/kit/kit.test.mjs tests/kit-check/run.mjs tests/kit-scope/run.mjs tests/kit-close/run.mjs tests/kit-run/run.mjs`; expect exit 0.
TODO:
- [x] Crear `tests/kit/kit.test.mjs` con los casos de A3, sin red ni modelos y limpiando temporales (A3). Check: `node --test tests/kit/kit.test.mjs`; expect fallo antes de implementar.
- [x] Crear `scripts/kit.mjs`: proceso hijo con `stdio: "inherit"`, reenvío de SIGINT, SIGTERM y SIGHUP, destinos en `runtime/`, `observability/` y `scripts/resolver.mjs` (A1, A2, A3). Check: `node --test tests/kit/kit.test.mjs`; expect exit 0.
- [x] Crear `scripts/kit` ejecutable (shell) que delega en `kit.mjs` (A1, A3). Check: `scripts/kit --help`; expect exit 0.
- [x] Añadir a `./verify` el paso 28 con `node --test tests/kit/*.test.mjs` (A3). Check: `rg -n "tests/kit/" verify`; expect coincidencia.
- [x] Quitar la excepción `runtime/` en `tests/structure/structure.test.mjs` y documentar entrada y carpeta en `README.md`, `tests/README.md`, `docs/como-funciona.md` y el mapa (A3). Check: `node --test tests/structure/*.test.mjs`; expect exit 0.
- [x] Ejecutar A2, aceptación y `./verify`; anotar en `changes/P13-scripts/plan.md` salida, duración y fingerprint (A1, A2). Check: `node --test tests/acceptance/*.test.mjs`; expect exit 0.
- [x] En `tests/kit/kit.test.mjs`, la prueba de SIGTERM espera además `close` (el hijo hereda las salidas) y una copia de `kit.mjs` sin reenvío de señales es detectada, sin dejar procesos vivos (A3, D-10). Check: `node --test tests/kit/kit.test.mjs`; expect exit 0.
- [x] `scripts/kit` resuelve enlaces al archivo (también en cadena, con destino relativo y rutas con espacios) antes de buscar `kit.mjs`, sin opciones exclusivas de GNU; el caso en `tests/kit/kit.test.mjs` falla antes de corregir (A1, D-10). Check: `node --test tests/kit/kit.test.mjs`; expect exit 0.
- [x] Corregir la frase de `README.md` que aún presenta `runtime/` como destino propuesto; `harness/` sigue siéndolo (A3, D-10). Check: `rg -c "y .runtime/. son destinos propuestos" README.md`; expect sin coincidencias (exit 1).
- [x] Repetir la verificación del segmento, aceptación y `./verify`; anotar en `changes/P13-scripts/plan.md` salida, duración y fingerprint (A1, A2, A3, D-10). Check: `node --test tests/acceptance/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit/kit.test.mjs tests/kit-check/*.test.mjs tests/kit-scope/*.test.mjs tests/kit-run/*.test.mjs tests/structure/structure.test.mjs` — level 1; exit 0; covers A1 A2 A3.

## Evidence
Segmento 1 (2026-11-30):
- Antes de corregir: `node --test tests/kit/instalacion.test.mjs` → exit 1 (`falta runtime/ en la copia`; `install.sh --dry-run salió 1: No encuentro templates/`; `scripts/kit-check.mjs --help: código 1`).
- `$ node --test tests/kit/instalacion.test.mjs tests/kit-check/run.mjs tests/kit-scope/run.mjs tests/kit-close/run.mjs tests/kit-run/run.mjs tests/structure/wrappers.test.mjs tests/evals-builder/variante.test.mjs` → `ℹ tests 70`, `ℹ pass 70`, `ℹ fail 0`, `exit 0`.
- `$ node --test tests/temporales/estatico.test.mjs tests/spawn-seguro/estatico.mjs tests/structure/wrappers.test.mjs` → `exit 0`.

Segmento 2:
- `$ node tests/progress/run.mjs` → `exit 0`.
- `$ node --test tests/kit-run/run.mjs tests/compaction/kit-run.test.mjs` → `exit 0`.
- `$ node --test tests/kit-await/*.test.mjs tests/escalera/*.test.mjs` → `ℹ pass 112`, `ℹ fail 0`, `exit 0` (tras guardar el envoltorio de await; ver D-08).
- `$ node --test tests/structure/wrappers.test.mjs` → `exit 0`.
- `$ node --test tests/kit/instalacion.test.mjs tests/kit-run/run.mjs tests/kit-run/pegado.test.mjs tests/kit-await/*.test.mjs tests/escalera/*.test.mjs tests/compaction/kit-run.test.mjs tests/progress/run.mjs tests/temporales/barrido.test.mjs tests/structure/wrappers.test.mjs` → `ℹ tests 145`, `ℹ pass 145`, `ℹ fail 0`, `exit 0`.

Segmento 3:
- Antes de implementar: la primera corrida de `node --test tests/kit/kit.test.mjs` quedó en segundo plano y no devolvió salida; no hay fallo registrado, así que la prueba previa no está evidenciada.
- `$ node --test tests/kit/kit.test.mjs` (tras implementar) → `ℹ tests 20`, `ℹ pass 20`, `ℹ fail 0`, `exit 0`.
- `$ node --test tests/temporales/estatico.test.mjs tests/kit/kit.test.mjs` (tras cerrar la limpieza de temporales, paso 24) → `ℹ pass 34`, `ℹ fail 0`, `exit 0`.
- A1: `$ node scripts/kit.mjs --help | grep -cE 'run|await|check|scope|close'` → `6`; `exit 0` (se usó `grep`, no `rg`).
- Segment verification: `$ node --test tests/kit/kit.test.mjs tests/kit-check/*.test.mjs tests/kit-scope/*.test.mjs tests/kit-run/*.test.mjs tests/structure/structure.test.mjs` → `ℹ pass 69`, `ℹ fail 0`, `exit 0`.
- A2: suites `tests/kit-check/*.test.mjs`, `tests/kit-scope/*.test.mjs`, `tests/kit-run/*.test.mjs` → `exit 0`; `tests/kit-close/*.test.mjs` no existe, se ejecutó `node tests/kit-close/run.mjs` → `exit 0` (ver Notes, revisar).
- Aceptación: `$ node --test tests/acceptance/*.test.mjs` → `exit 0`.
- `./verify`, primera corrida: `exit 1` en el paso 24 (`tests/kit/kit.test.mjs:31`, temporal sin lista de limpieza en `after`); corregido en la prueba; duración 185 s.
- `$ ./verify` (corrida final, nivel 3, sin caché) → `VERIFY OK`, `exit 0`, duración 200 s, `Fingerprint: a0a26d860f78`.

Segmento 3, repetición tras D-10 (2026-11-30):
- `$ node --test tests/kit/kit.test.mjs` → `ℹ tests 22`, `ℹ pass 22`, `ℹ fail 0`, `exit 0` (incluye SIGTERM con cierre del hijo, copia sin reenvío de señales detectada, y enlaces absoluto, relativo y en cadena con ruta con espacios).
- Sonda previa al arreglo: `scripts/kit` antiguo invocado por un enlace desde otra carpeta → `exit 1` (`MODULE_NOT_FOUND`); tras el arreglo, el caso pasa.
- `$ rg -c "y .runtime/. son destinos propuestos" README.md` → sin coincidencias, `exit 1`.
- Segment verification: `$ node --test tests/kit/kit.test.mjs tests/kit-check/*.test.mjs tests/kit-scope/*.test.mjs tests/kit-run/*.test.mjs tests/structure/structure.test.mjs` → `ℹ pass 71`, `ℹ fail 0`, `exit 0`.
- Aceptación: `$ node --test tests/acceptance/*.test.mjs` → `ℹ pass 4`, `ℹ fail 0`, `exit 0` (45 s).
- A1: `$ node scripts/kit.mjs --help | grep -cE 'run|await|check|scope|close'` → `6`; `exit 0`.
- `./verify` primera corrida (en segundo plano, sin argumentos): el registro `pruebas/.temporales/verify.log` se corta en el paso 28 sin resumen final; no se identificó causa.
- `$ ./verify` (segunda corrida, sin argumentos; el envoltorio no recibe nivel, el registro lo marca como aceptación) → `VERIFY OK`, `resultado registrado: Fingerprint: 3683cbaebfb7`, `VERIFY_EXIT=0`; 38 pasos. Duración no medida con cronómetro.

## Notes
Segmento 1 · checkpoint:
- Archivos: `runtime/kit-{check,scope,close}.mjs` (mv; `principal` exportado; guarda por `realpathSync`); `scripts/kit-{check,scope,close}.mjs` envoltorios; `scripts/kit-await.mjs` (guarda por `realpathSync`, A5); `tools/run/puerta.mjs`, `scripts/kit-run.mjs` (mensaje), `tests/kit-run/run.mjs` (puerta-preflight); `evals/builder/lib/variante.mjs` y su prueba; `install-remote.sh` (cinco carpetas); `tests/temporales/estatico.test.mjs`; `tests/spawn-seguro/estatico.mjs`; `tests/structure/wrappers.mjs` (+3 pares: 35) y `wrappers.test.mjs` (huella nueva); `tests/kit/instalacion.test.mjs` (nuevo).
- Resultado: verificación del segmento 1 pasa (exit 0).
- Decisiones menores: D-06, D-07.
Segmento 2 · checkpoint:
- Archivos: `runtime/kit-{run,await,escalera}.mjs` (mv; `kit-run` y `kit-escalera` importan `casillasDelPlan` de `observability/`; `kit-await` exporta `main`); envoltorios `scripts/kit-{run,await,escalera}.mjs` (await reexporta y ejecuta solo como entrada); `tests/kit-run/run.mjs` (M1/M2 y `KIT_RUNTIME`); `tests/compaction/kit-run.test.mjs` (lectura de `runtime/`); `tests/structure/wrappers.mjs` (+3 pares: 38) y huella nueva en `wrappers.test.mjs`.
- Resultado: verificación del segmento 2 pasa (exit 0, 145/145).
- Decisiones menores: D-08.
Segmento 3 · checkpoint:
- Archivos: `scripts/kit.mjs` (nuevo; ocho subcomandos hacia `runtime/`, `observability/runs-report.mjs` y `scripts/resolver.mjs ventanas`; señales reenviadas); `scripts/kit` (shell, ejecutable); `tests/kit/kit.test.mjs` (nuevo); `verify` (paso 28); `tests/structure/structure.test.mjs` (sin excepción `runtime/`); `docs/decisions/estructura-objetivo.md` (fila `runtime/`); `README.md`, `tests/README.md`, `docs/como-funciona.md`.
- Resultado: `./verify` exit 0, Fingerprint `a0a26d860f78`; aceptación exit 0.
- Decisiones menores: D-09.
- Revisar: (a) A2 cita `tests/kit-close/*.test.mjs`, que no existe; se ejecutó `tests/kit-close/run.mjs`. Conviene corregir el glob en el plan si se quiere la forma literal. (b) Al sondear `kit escalera --resuelto` sobre un fixture, dejó `tests/kit-check/fixtures/runs.jsonl`; se borró y las pruebas no tocan el fixture. (c) `./verify` tarda unos 200 s en este entorno.

Revisión final (planner, 2026-11-30) · APPROVED con una reserva:

| A# | Resultado | Comprobación del planner | Decisión |
|----|-----------|--------------------------|----------|
| A1 | pasa | comando literal con `rg -c` → 6 | D-04 |
| A2 | pasa | comando literal, 46/46 (el glob de `kit-close` no aporta pruebas; cubre A3) | D-03 |
| A3 | pasa | con A4 y A5, 82/82; sonda: `SIGTERM` termina el hijo y la copia sin reenvío lo deja vivo | D-03, D-09 |
| A4 | pasa | 82/82; los archivos movidos solo cambian export, guarda, imports y mensaje | D-01 |
| A5 | pasa | `tests/kit/instalacion.test.mjs` en la corrida anterior | D-06 |
| A6 | pasa | 145/145 | D-08 |

- Aceptación: 4/4. Scope: sin cambios fuera; las ediciones de pruebas existentes son las autorizadas.
- Reserva: mi `./verify` salió 1 en el paso 5 (`EACCES` en `.bash_profile`, igual que antes del cambio; huella `c95f2ef5d1ae`). El del builder salió 0 (`$TMPDIR/verify-run2.out`, `a0a26d860f78`) y ningún archivo fuera de `changes/` cambió desde que empezó. No encontré por qué su corrida no topó con el `EACCES`. Falta una corrida fuera del sandbox.
- Menor 1: `tests/kit/kit.test.mjs`, prueba de `SIGTERM`: no mira el proceso hijo; pasaría sin reenvío de señales.
- Menor 2: `README.md:14` aún dice que `runtime/` no es una carpeta existente; contradice la línea 20.
- Menor 3: `scripts/kit` falla (`MODULE_NOT_FOUND`, 1) si se invoca por un enlace al archivo; por enlace a la carpeta funciona. Ningún A# lo exige (D-04).

Segmento 3 · checkpoint tras D-10:
- Archivos: `scripts/kit` (resuelve enlaces en bucle con `readlink` sin opciones, tope de 40); `tests/kit/kit.test.mjs` (SIGTERM espera `close`; el await corre en grupo propio y se mata con SIGKILL al salir; copia sin reenvío detectada; prueba de enlaces); `README.md:14` (solo `harness/` queda como destino propuesto).
- Hallazgos de la revisión final: menor 1 resuelto; menor 2 resuelto; menor 3 resuelto (enlace al archivo funciona).
- Resultado: segment verification exit 0; aceptación exit 0; `./verify` exit 0, Fingerprint `3683cbaebfb7`.
- Decisiones menores: D-11.
- Revisar: la primera corrida de `./verify` (en segundo plano) se cortó en el paso 28 sin resumen y sin causa identificada; la segunda pasó. Estado `done` por el criterio de verificación; el cierre lo hace el planner.

Revisión final del arreglo D-10 (planner, 2026-11-30) · APPROVED con la misma reserva:
- A1 pasa: `rg -c` → 6; por enlace al archivo, `close --help` sale 0 y un subcomando desconocido, 2 (D-10, D-11).
- A3 pasa: 77/77; verificación del segmento 74/74 (incluye `instalacion`); la prueba nueva detecta la copia sin reenvío (D-09, D-11). A2 y A4–A6 sin cambios en sus archivos de producto.
- README corregido; estructura y temporales 21/21; aceptación 4/4; las pruebas no dejaron temporales; sin cambios fuera de Scope.
- La corrida «cortada» no se cortó: su salida (tarea `bstcm6fp9`) termina `VERIFY OK`, exit 0, 208 s, Fingerprint `3683cbaebfb7`; se leyó el registro mientras seguía en curso. Hay dos corridas verdes del builder.
- Reserva: mi `./verify` vuelve a salir 1 en el paso 5 por `EACCES` del sandbox (huella `deb24263fa60`). Falta la corrida de la persona fuera del sandbox.
