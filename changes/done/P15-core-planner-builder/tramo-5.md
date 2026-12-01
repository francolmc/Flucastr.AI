## Steps
### Segment 5 — Story: builder cierra y revisa antes de DONE
Scope: `core/skills/execute-plan/SKILL.md`, `core/contracts/return.md`, `core/references/builder/esperas.md`, `runtime/kit-scope.mjs`
Files: `core/skills/execute-plan/SKILL.md`, `core/contracts/return.md`, `core/references/builder/esperas.md`, `runtime/kit-scope.mjs`
Acceptance:
- A4: exige check, scope y close sin fallas y autorrevisión por A#; coherencia y suma ≤13500. Check: `node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
TODO:
- [x] Mover solo prosa de espera por herramienta a referencia y ajustar comprobación literal `tools/verify/agent-contracts.sh` sin debilitarla (A4). Check: `node --test tests/context-size/*.test.mjs`; expect exit 0.
- [x] Exigir antes de DONE tres comandos, corrección conjunta de fallas y autorrevisión con archivo:línea por A# y cuatro defectos frecuentes solicitados (A4). Check: `node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs`; expect exit 0.
- [x] Omitir en `runtime/kit-scope.mjs` los archivos de dispositivo sin seguimiento, con prueba positiva y negativas en `tests/kit-scope/run.mjs` (A4, D-10). Check: `node tests/kit-scope/run.mjs`; expect exit 0.
- [x] Corregir en `core/contracts/return.md` la regla previa a DONE: criterio de falla, directorio y ruta de los comandos, tramo activo y efecto de `check`, sin debilitar `tests/contracts/antes-de-done.test.mjs` (A4). Check: `node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs` — level 1; exit 0; covers A4.

## Evidence

A4 — TODO 1: espera por herramienta movida a esperas.md; comprobación 8p apunta a ella
$ node --test tests/context-size/*.test.mjs
ℹ tests 10
ℹ suites 4
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 141.194327
exit 0

A4 — TODO 2: antes de DONE (check, scope, close), corrección conjunta y autorrevisión por A#
$ node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 165.065875
exit 0

A4 — Segment verification: builder-contract, contratos y tamaños
$ node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs
ℹ tests 14
ℹ suites 4
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 178.267909
exit 0

A4 — check antes de DONE: 0 fallas; exit 3 = no verificable (A4 sin comando automatizable en kit-check)
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md
A# | estado | comando ejecutado | motivo/cola
A4 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=13 revisado=0
exit 3

A4 — scope antes de DONE: falla por 11 filas de error (dotfiles del sandbox en la raíz, fuera de Scope; no tocadas)
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
error            .bash_profile                fuera de Scope
error            .bashrc                      fuera de Scope
error            .gitconfig                   fuera de Scope
error            .gitmodules                  fuera de Scope
error            .idea                        fuera de Scope
error            .mcp.json                    fuera de Scope
error            .profile                     fuera de Scope
error            .ripgreprc                   fuera de Scope
error            .vscode                      fuera de Scope
error            .zprofile                    fuera de Scope
error            .zshrc                       fuera de Scope
resumen: ok 38, aviso 9, error 11, no verificable 1
codigo: 1
exit 1

A4 — close antes de DONE: solo lectura; con status done registrado en el índice
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
ok               status                       status: done coherente con DONE
resumen: ok 8, aviso 0, error 0, no verificable 0
codigo: 0
exit 0

A4 — TODO 3 (D-10): omisión de dispositivos sin seguimiento; prueba positiva con lstat simulado y negativas con lstat real
$ node tests/kit-scope/run.mjs
ℹ tests 29
ℹ pass 29
ℹ fail 0
ℹ duration_ms 2591.074555
exit 0

A4 — TODO 4: return.md corregido (criterio de falla, <kit-root>, --segment, check no es solo lectura); literales intactas
$ node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs
ℹ tests 14
ℹ pass 14
ℹ fail 0
exit 0

A4 — lstat de las entradas raíz del sandbox: son archivos regulares de 0 bytes, no dispositivos; D-10 no las omite
$ node -e 'const fs=require("fs");for(const f of [".bashrc",".idea"]){const s=fs.lstatSync(f);console.log(f,"regular:",s.isFile(),"caracter:",s.isCharacterDevice(),"bloque:",s.isBlockDevice())}'
.bashrc regular: true caracter: false bloque: false
.idea regular: true caracter: false bloque: false
exit 0

A4 — gate antes de DONE (1/3): check con --segment 5 (sin comando automatizable; exit 3 sin filas de error)
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 5
A# | estado | comando ejecutado | motivo/cola
A4 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=1 revisado=0
exit 3

A4 — gate antes de DONE (2/3): scope sigue con 11 filas de error tras D-10 (mismas entradas raíz, regulares); no tocadas
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
error            .bash_profile                fuera de Scope
error            .bashrc                      fuera de Scope
error            .gitconfig                   fuera de Scope
error            .gitmodules                  fuera de Scope
error            .idea                        fuera de Scope
error            .mcp.json                    fuera de Scope
error            .profile                     fuera de Scope
error            .ripgreprc                   fuera de Scope
error            .vscode                      fuera de Scope
error            .zprofile                    fuera de Scope
error            .zshrc                       fuera de Scope
resumen: ok 38, aviso 9, error 11, no verificable 1
codigo: 1
exit 1

A4 — gate antes de DONE (3/3): close con status in progress; no se devuelve DONE
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
nivel            elemento                     detalle
error            casillas                     2 casillas pendientes (contador canónico)
ok               paso: Sustituir límite temporal por inventario Cambia/Pu evidencia con exit 0
ok               paso: Añadir `Scope ampliable:` opcional en ambas planti evidencia con exit 0
ok               paso: Detectar planes de código sin `Superficie:` en Exp evidencia con exit 0
ok               paso: Interpretar en `tools/check/alcance.mjs` y `runtim evidencia con exit 0
ok               paso: Actualizar `core/agents/builder.md` y su cita en ` evidencia con exit 0
ok               paso: Mover solo prosa de espera por herramienta a refer evidencia con exit 0
ok               paso: Exigir antes de DONE tres comandos, corrección con evidencia con exit 0
error            status                       status: in progress; el builder devolvió DONE (se espera done)

resumen: ok 7, aviso 0, error 2, no verificable 0
codigo: 1
exit 1

## Notes

Checkpoint tramo 5 (PAUSED, motivo=access; status: partial).
- Cambios: `core/skills/execute-plan/SKILL.md` (prosa de espera por herramienta movida a `core/references/builder/esperas.md`; puntero a `return.md` antes de DONE; 10562→10319 bytes); `core/references/builder/esperas.md` (nuevo, 697 bytes); `core/contracts/return.md` (sección «Before DONE (A4)», 2011→3309 bytes); `tools/verify/agent-contracts.sh` (bloque 8p apunta a esperas.md, con copias negativas); `docs/como-funciona.md` (cita actualizada); `tests/contracts/antes-de-done.test.mjs` (nuevo, 2 pruebas literales).
- Tamaño: builder.md 2938 + SKILL 10319 = 13257 bytes (≤13500; antes 13500 exacto).
- Checks: TODO 1 exit 0; TODO 2 exit 0; Segment verification exit 0 (14 pruebas). Regresiones relacionadas (compaction, permissions-contract, escalera/reglas, evals-builder, acceptance/structure, review-plan) exit 0, sin cola capturada. `./verify` no se corrió (sandbox; no es el tramo final). `tests/continuity/protocol.mjs` no se corrió: necesita el builder Codex real y el sandbox bloquea su red; queda para la Verification final.
- Autorrevisión A4: `core/skills/execute-plan/SKILL.md:47` (espera) y `:78` (puntero antes de DONE); `core/references/builder/esperas.md:1-7`; `core/contracts/return.md:14-31`; `tools/verify/agent-contracts.sh:65-92`; `tests/contracts/antes-de-done.test.mjs:1-43`.
- Gate antes de DONE: check exit 3 (0 fallas; no verificable); scope exit 1 (11 dotfiles del sandbox, también con `--base main`); close exit 0 con status done. Por eso no se devuelve DONE: el criterio «scope sin fallas» no se cumple en este sandbox.
- Opciones para la persona: (1) correr `scope` fuera del sandbox o excluir esas dotfiles (recomendado); (2) aceptar esas filas como artefactos del sandbox y registrar la excepción en `decisions.md`; (3) reabrir el tramo para que el builder no toque ni excluya nada fuera de Scope.
- Pendiente: reaprobar el tramo 5 tras esa decisión; luego ejecutar `kit check --segment 5` y `kit close` con status done. `kit-check` no toma el comando `Check:` de A4 del tramo (no automatizable), límite conocido del verificador.

Checkpoint tramo 5 (relanzamiento; PAUSED motivo=design; status: partial).
- Hecho: TODO 3 (D-10) y TODO 4 (return.md). Cambios: `runtime/kit-scope.mjs` (`esDispositivo` y `lstat` inyectable en `analizar`; omite solo entradas sin seguimiento que lstat marca como dispositivo de carácter o de bloque); `tests/kit-scope/run.mjs` (4 pruebas D-10: positiva con lstat simulado y negativas con lstat real: archivo regular, enlace a `/dev/null` y dispositivo simulado en archivo seguido); `core/contracts/return.md` (criterio de falla exit 1/2 o fila `error`/`falla`; `node "<kit-root>/scripts/kit.mjs"`; `--segment <n>`; `check` puede tener efectos). Las frases literales de `tests/contracts/antes-de-done.test.mjs` siguen en el archivo.
- Checks: `node tests/kit-scope/run.mjs` 29/29, exit 0; `node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs` 14/14, exit 0 (Segment verification).
- Autorrevisión A4: `core/contracts/return.md:14-22`; `runtime/kit-scope.mjs:77-85,112-117,157`; `tests/kit-scope/run.mjs:371-420`; `core/skills/execute-plan/SKILL.md:47` (espera) y `:78` (puntero antes de DONE); `core/references/builder/esperas.md`.
- Gate antes de DONE: check exit 3 (0 fallas; no automatizable); scope exit 1 (11 errores); close exit 1 (status partial; error de status y casillas pendientes). No se devuelve DONE.
- Causa: el plan (D-10) supone que las entradas raíz del sandbox son dispositivos de carácter según lstat. Aquí son archivos regulares de 0 bytes de solo lectura (`lstat`: isFile true, isCharacterDevice false), así que D-10 no las omite. Omitir archivos regulares sin seguimiento excedería D-10 y debilitaría el alcance; no se tocan las entradas raíz.
- Opciones para la persona: (1) ejecutar `kit scope` fuera del sandbox, donde esas entradas no aparecen si allí no existen (recomendado); (2) ampliar D-10 para omitir entradas raíz regulares, vacías y de solo lectura sin seguimiento; (3) aceptar las 11 filas como artefactos del sandbox con registro en `decisions.md` (A4 queda sin cumplir).
- Retomar: con la decisión, reaprobar el tramo 5 y ejecutar `kit check --segment 5`, `kit scope` y `kit close` con status done.
