## Steps
### Segment 6 — Story: evidencia real
Scope: `runtime/kit-evidence.mjs`, `scripts/kit.mjs`, `core/skills/execute-plan/SKILL.md`
Files: `runtime/kit-evidence.mjs`, `scripts/kit.mjs`, `core/skills/execute-plan/SKILL.md`
Acceptance:
- A5: registrar comando, cola real hasta 1500 bytes y exit real; propagar fallo y satisfacer kit close; check `node --test tests/kit-evidence/*.test.mjs`; expect exit 0.
TODO:
- [x] Implementar en `runtime/kit-evidence.mjs` ejecución sin shell y bloque Evidence en éxito y fallo sin marcar casillas; si no arranca, registrar fallo real no exitoso (A5). Check: `node --test tests/kit-evidence/*.test.mjs`; exit 0 incluyendo fallo y kit close.
- [x] Registrar subcomando en `scripts/kit.mjs` y método preferido en `core/skills/execute-plan/SKILL.md`, conservar límites y pruebas de instalación (A5). Check: `node --test tests/kit/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-evidence/*.test.mjs` — level 1; exit 0; covers A5.

## Evidence

A5 — paso 1: tests de kit evidence
$ node --test tests/kit-evidence/*.test.mjs
▶ kit evidence
  ✔ éxito: registra cabecera, comando, salida real y exit 0 sin marcar casillas (A5) (99.592914ms)
  ✔ fallo: propaga el exit del comando y lo registra (A5) (69.299189ms)
  ✔ no arranca: registra el fallo real con exit 127 y el error del sistema (A5) (102.511867ms)
  ✔ cola real: como mucho 1500 bytes, los del final de la salida (A5) (92.179975ms)
  ✔ sin shell: los metacaracteres llegan literales al programa (A5) (73.215644ms)
  ✔ salida con forma de casilla, cierre o encabezado se escapa y no cuenta como estructura (A5) (72.672335ms)
  ✔ sin sección Evidence: la añade al final del archivo (A5) (72.499689ms)
  ✔ uso: archivo inexistente, cabecera vacía o sin programa no ejecutan nada (A5) (79.031331ms)
  ✔ scripts/kit evidence reenvía al registro con los mismos argumentos y código (A5) (81.642429ms)
  ✔ --help imprime el uso y sale con 0 (24.881872ms)
  ✔ kit close: un paso con su bloque registrado no tiene error; un fallo queda como aviso (A5) (136.84586ms)
✔ kit evidence (905.960536ms)
ℹ tests 11
ℹ suites 1
ℹ pass 11
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 961.548655
exit 0

A5 — paso 2: tests de kit
$ node --test tests/kit/*.test.mjs
995ms)
✔ kit close caso 8: igual que scripts/kit-close.mjs y código 2 (84.735001ms)
✔ kit close caso 9: igual que scripts/kit-close.mjs y código 3 (81.223162ms)
✔ kit escalera caso 10: igual que scripts/kit-escalera.mjs y código 2 (94.5843ms)
✔ kit escalera caso 11: igual que scripts/kit-escalera.mjs y código 0 (106.49186ms)
✔ kit report caso 12: igual que scripts/runs-report.mjs y código 2 (78.319511ms)
✔ kit report caso 13: igual que scripts/runs-report.mjs y código 0 (81.821401ms)
✔ kit ventanas caso 14: igual que scripts/resolver.mjs ventanas y código 2 (104.537798ms)
✔ kit ventanas caso 15: igual que scripts/resolver.mjs ventanas y código 1 (104.817664ms)
✔ sin subcomando o con uno desconocido: uso en stderr y código 2 (50.088023ms)
✔ --help lista los nueve subcomandos, uno por línea, y sale 0 (A1) (24.35576ms)
✔ scripts/kit es ejecutable y --help equivale a kit.mjs (62.477678ms)
✔ SIGTERM a kit termina también el hijo: kit sale por SIGTERM y el hijo cierra sus salidas (A3) (810.282556ms)
✔ una copia de kit sin reenvío de señales es detectada: el hijo sigue vivo tras SIGTERM (A3) (6613.173485ms)
✔ scripts/kit resuelve enlaces (absoluto, relativo y en cadena) con rutas con espacios antes de buscar kit.mjs (A1) (172.137004ms)
✔ una copia mutada que devuelve siempre 0 es detectada por la comparación (120.40766ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11499.515709
exit 0

A4 — kit check del segmento 6
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 6
A# | estado | comando ejecutado | motivo/cola
A5 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=1 revisado=0
exit 3

A4 — kit scope del plan
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
            dentro de Scope
ok               scripts/review-plan.mjs      dentro de Scope
ok               templates/plan.md            dentro de Scope
ok               tests/README.md              dentro de Scope
ok               tests/contracts/antes-de-done.test.mjs dentro de Scope
ok               tests/contracts/coherence.test.mjs dentro de Scope
ok               tests/kit-evidence/evidencia.test.mjs dentro de Scope
ok               tests/kit-run/run.mjs        dentro de Scope
ok               tests/kit-scope/alcance.test.mjs dentro de Scope
ok               tests/kit-scope/run.mjs      dentro de Scope
ok               tests/kit/kit.test.mjs       dentro de Scope
ok               tests/review-plan/review-plan.test.mjs dentro de Scope
ok               tools/check/alcance.mjs      dentro de Scope
ok               tools/verify/agent-contracts.sh dentro de Scope
aviso            core/references/planner/paused-and-interrupted.md posible omisión: no se tocó
aviso            core/agents/planner.md       posible omisión: no se tocó
aviso            runtime/kit-escalera.mjs     posible omisión: no se tocó
aviso            runtime/kit-run.mjs          posible omisión: no se tocó
aviso            tools/run/escalera.mjs       posible omisión: no se tocó
aviso            tools/run/prompts.mjs        posible omisión: no se tocó
aviso            observability/runs-report/informe.mjs posible omisión: no se tocó

resumen: ok 42, aviso 7, error 0, no verificable 1
codigo: 3
exit 3

A4 — kit close con resultado DONE
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
nivel            elemento                     detalle
ok               paso: Sustituir límite temporal por inventario Cambia/Pu evidencia con exit 0
ok               paso: Añadir `Scope ampliable:` opcional en ambas planti evidencia con exit 0
ok               paso: Detectar planes de código sin `Superficie:` en Exp evidencia con exit 0
ok               paso: Interpretar en `tools/check/alcance.mjs` y `runtim evidencia con exit 0
ok               paso: Actualizar `core/agents/builder.md` y su cita en ` evidencia con exit 0
ok               paso: Mover solo prosa de espera por herramienta a refer evidencia con exit 0
ok               paso: Exigir antes de DONE tres comandos, corrección con evidencia con exit 0
ok               paso: Omitir en `runtime/kit-scope.mjs` los archivos de  evidencia con exit 0
ok               paso: Corregir en `core/contracts/return.md` la regla pr evidencia con exit 0
ok               paso: Implementar en `runtime/kit-evidence.mjs` ejecució evidencia con exit 0
ok               paso: Registrar subcomando en `scripts/kit.mjs` y método evidencia con exit 0
ok               status                       status: done coherente con DONE

resumen: ok 12, aviso 0, error 0, no verificable 0
codigo: 0
exit 0

A5 — paso 3: secretos en argumentos, cabecera y error redactados
$ node --test tests/kit-evidence/*.test.mjs
▶ kit evidence
  ✔ éxito: registra cabecera, comando, salida real y exit 0 sin marcar casillas (A5) (108.020286ms)
  ✔ fallo: propaga el exit del comando y lo registra (A5) (78.99429ms)
  ✔ no arranca: registra el fallo real con exit 127 y el error del sistema (A5) (109.752062ms)
  ✔ cola real: como mucho 1500 bytes, los del final de la salida (A5) (93.883162ms)
  ✔ sin shell: los metacaracteres llegan literales al programa (A5) (81.571974ms)
  ✔ secretos en argumentos, cabecera o error no llegan al plan ni a la salida; la línea «$» va redactada (A5) (202.455181ms)
  ✔ salida con forma de casilla, cierre o encabezado se escapa y no cuenta como estructura (A5) (82.905712ms)
  ✔ sin sección Evidence: la añade al final del archivo (A5) (77.922863ms)
  ✔ uso: archivo inexistente, cabecera vacía o sin programa no ejecutan nada (A5) (88.752098ms)
  ✔ scripts/kit evidence reenvía al registro con los mismos argumentos y código (A5) (99.36684ms)
  ✔ --help imprime el uso y sale con 0 (34.863435ms)
  ✔ kit close: un paso con su bloque registrado no tiene error; un fallo queda como aviso (A5) (161.260751ms)
✔ kit evidence (1221.992939ms)
ℹ tests 12
ℹ suites 1
ℹ pass 12
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1277.531214
exit 0

A5 — paso 4: tests de kit tras el cambio
$ node --test tests/kit/*.test.mjs
ms)
✔ kit close caso 8: igual que scripts/kit-close.mjs y código 2 (71.835754ms)
✔ kit close caso 9: igual que scripts/kit-close.mjs y código 3 (83.601569ms)
✔ kit escalera caso 10: igual que scripts/kit-escalera.mjs y código 2 (131.71302ms)
✔ kit escalera caso 11: igual que scripts/kit-escalera.mjs y código 0 (108.858296ms)
✔ kit report caso 12: igual que scripts/runs-report.mjs y código 2 (83.854999ms)
✔ kit report caso 13: igual que scripts/runs-report.mjs y código 0 (74.775221ms)
✔ kit ventanas caso 14: igual que scripts/resolver.mjs ventanas y código 2 (85.309585ms)
✔ kit ventanas caso 15: igual que scripts/resolver.mjs ventanas y código 1 (92.957545ms)
✔ sin subcomando o con uno desconocido: uso en stderr y código 2 (46.525869ms)
✔ --help lista los nueve subcomandos, uno por línea, y sale 0 (A1) (25.526308ms)
✔ scripts/kit es ejecutable y --help equivale a kit.mjs (61.589597ms)
✔ SIGTERM a kit termina también el hijo: kit sale por SIGTERM y el hijo cierra sus salidas (A3) (811.057041ms)
✔ una copia de kit sin reenvío de señales es detectada: el hijo sigue vivo tras SIGTERM (A3) (6610.051979ms)
✔ scripts/kit resuelve enlaces (absoluto, relativo y en cadena) con rutas con espacios antes de buscar kit.mjs (A1) (174.535535ms)
✔ una copia mutada que devuelve siempre 0 es detectada por la comparación (112.560584ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11437.977199
exit 0

A4 — kit check del segmento 6
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 6
A# | estado | comando ejecutado | motivo/cola
A5 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=1 revisado=0
exit 3

A4 — kit scope del plan
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
           dentro de Scope
ok               scripts/review-plan.mjs      dentro de Scope
ok               templates/plan.md            dentro de Scope
ok               tests/README.md              dentro de Scope
ok               tests/contracts/antes-de-done.test.mjs dentro de Scope
ok               tests/contracts/coherence.test.mjs dentro de Scope
ok               tests/kit-evidence/evidencia.test.mjs dentro de Scope
ok               tests/kit-run/run.mjs        dentro de Scope
ok               tests/kit-scope/alcance.test.mjs dentro de Scope
ok               tests/kit-scope/run.mjs      dentro de Scope
ok               tests/kit/kit.test.mjs       dentro de Scope
ok               tests/review-plan/review-plan.test.mjs dentro de Scope
ok               tools/check/alcance.mjs      dentro de Scope
ok               tools/verify/agent-contracts.sh dentro de Scope
aviso            core/references/planner/paused-and-interrupted.md posible omisión: no se tocó
aviso            core/agents/planner.md       posible omisión: no se tocó
aviso            runtime/kit-escalera.mjs     posible omisión: no se tocó
aviso            runtime/kit-run.mjs          posible omisión: no se tocó
aviso            tools/run/escalera.mjs       posible omisión: no se tocó
aviso            tools/run/prompts.mjs        posible omisión: no se tocó
aviso            observability/runs-report/informe.mjs posible omisión: no se tocó

resumen: ok 42, aviso 7, error 11, no verificable 1
codigo: 1
exit 1

A4 — kit close con resultado DONE
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
nivel            elemento                     detalle
ok               paso: Sustituir límite temporal por inventario Cambia/Pu evidencia con exit 0
ok               paso: Añadir `Scope ampliable:` opcional en ambas planti evidencia con exit 0
ok               paso: Detectar planes de código sin `Superficie:` en Exp evidencia con exit 0
ok               paso: Interpretar en `tools/check/alcance.mjs` y `runtim evidencia con exit 0
ok               paso: Actualizar `core/agents/builder.md` y su cita en ` evidencia con exit 0
ok               paso: Mover solo prosa de espera por herramienta a refer evidencia con exit 0
ok               paso: Exigir antes de DONE tres comandos, corrección con evidencia con exit 0
ok               paso: Omitir en `runtime/kit-scope.mjs` los archivos de  evidencia con exit 0
ok               paso: Corregir en `core/contracts/return.md` la regla pr evidencia con exit 0
ok               paso: Implementar en `runtime/kit-evidence.mjs` ejecució evidencia con exit 0
ok               paso: Registrar subcomando en `scripts/kit.mjs` y método evidencia con exit 0
ok               status                       status: done coherente con DONE

resumen: ok 12, aviso 0, error 0, no verificable 0
codigo: 0
exit 0

## Notes
- Checkpoint tramo 6 (A5). Archivos: `runtime/kit-evidence.mjs` (nuevo, 112 líneas), `tests/kit-evidence/evidencia.test.mjs` (nuevo, 11 pruebas), `scripts/kit.mjs` (subcomando `evidence`), `tests/kit/kit.test.mjs` (lista de nueve subcomandos), `core/skills/execute-plan/SKILL.md` (método preferido; builder.md + SKILL = 13379 ≤ 13500, sin tope nuevo), `docs/como-funciona.md` y `tests/README.md` (lista e inventario). Checks: `node --test tests/kit-evidence/*.test.mjs` exit 0 (11/11); `node --test tests/kit/*.test.mjs` exit 0 (25/25); contratos, context-size, structure, temporales, review-plan, kit-close y kit-scope en verde.
- Revertido: un cambio en `README.md` (lista de subcomandos) estaba fuera de Scope; el archivo queda igual que HEAD.
- Menores (D-12, D-13): líneas de salida con forma de casilla, cierre, encabezado o comando llevan «> »; la salida se redacta antes del corte a 1500 bytes; exit 127/126 si no arranca, 128 + señal, corte a 600 s.
- A# (autoverificación): A5: `runtime/kit-evidence.mjs:88-100` (ejecución sin shell y bloque Evidence); `tests/kit-evidence/evidencia.test.mjs` (cola, exit propagado, fallo de arranque, escape, kit close).
- `kit check --segment 6`: A5 queda `no-automatizable` (el criterio no tiene `Check:` automatizable), exit 3 sin filas de error. Comprobación manual: `node --test tests/kit-evidence/*.test.mjs` exit 0, registrada en Evidence (paso 1).
- A4: `kit scope` exit 3 sin filas de error («plan sin versión previa en la base» es no verificable; comprobación manual: los archivos cambiados están en Scope; 7 avisos «posible omisión» no bloquean). D-11 no se usó: ninguna entrada del sandbox apareció en la corrida. `kit close --resultado DONE` exit 0 con `status: done`.
- Revisar: `tests/kit-evidence/` no está en `./verify`; no añadí paso para no cambiar la numeración ni salir de Scope.
- Corrección tramo 6 (A5, devuelto): `runtime/kit-evidence.mjs` pasa por `redactar` la cabecera, la línea «$», el error de arranque y los mensajes de uso o de escritura (líneas 31, 96–103); un comando sin secretos queda literal para que `kit close` lo reconozca. Regresión en `tests/kit-evidence/evidencia.test.mjs` («secretos en argumentos, cabecera o error…»); no se ejecutó contra el código anterior. Sonda real con credenciales ficticias en un plan temporal: `$ node -e 0 'Authorization: [redactado]' token=[redactado]`. `node --test 'tests/kit-evidence/*.test.mjs'`: 12/12, exit 0; `node --test 'tests/kit/*.test.mjs'`: 25/25, exit 0. Verificación del segmento: pasa; `status: done`.
- Autoverificación A5: `runtime/kit-evidence.mjs:100-103` (cabecera y «$» redactados) y `runtime/kit-evidence.mjs:31` (uso); `tests/kit-evidence/evidencia.test.mjs` (regresión de secretos y kit close). Archivos del tramo sin cambios fuera de Scope.
- A4 (segmento 6, esta corrida): `kit check --segment 6` exit 3 sin filas de error (A5 no automatizable; comprobación manual: `node --test 'tests/kit-evidence/*.test.mjs'` exit 0, registrada). `kit scope` exit 1 con 11 filas `error`, todas las entradas de D-11 (`.bash_profile`, `.bashrc`, `.gitconfig`, `.gitmodules`, `.idea`, `.mcp.json`, `.profile`, `.ripgreprc`, `.vscode`, `.zprofile`, `.zshrc`; dispositivos vacíos del sandbox, no cambios del producto): no bloquean según D-11. Ningún otro error; los archivos del tramo están dentro de Scope. `kit close --resultado DONE` exit 0 con `status: done`.
