## Steps
### Segment 9 — Story: revisor enumera todos los defectos
Scope: `tools/run/prompts.mjs`
Files: `tools/run/prompts.mjs`
Acceptance:
- A8: prompt pide todos los defectos, archivo, línea, A# y comando, y cuatro controles; check `node --test tests/kit-run/run.mjs`; expect exit 0.
TODO:
- [x] Ajustar `tools/run/prompts.mjs` y formato compatible con el esquema existente (incluir comando en descripcion, sin ampliar el esquema); comprobar caso con múltiples defectos (A8). Check: `node --test tests/kit-run/run.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/run.mjs` — level 1; exit 0; covers A8.

## Evidence

A8 — revisor enumera todos los defectos (check del segmento 9)
$ node --test tests/kit-run/run.mjs
a-relanza: A# en rojo no llega al revisor y el builder recibe la lista exacta y el resumen
ok puerta-fuera-de-alcance: un archivo fuera de Scope bloquea sin revisor y la segunda falla pide consejo con motivo scope
ok puerta-tercer-fallo: la segunda corrida con la puerta en rojo pide consejo con exit 1 y sin revisor
ok runs-report-puerta: el informe acepta el motivo puerta y los campos nuevos
ok D1 progreso normal: con avance cada 100 ms no hay corte aunque el modo sea cortar
ok D2 cortar: bucle de sondeos sin avance deja PAUSED motivo=access, partial, nota y casillas intactas
ok D3 observar: el bucle de sondeos no corta y queda registrado en runs.jsonl y progress.jsonl
ok D4 comando declarado largo: ./verify en curso sin escribir no se corta
ok D5 KIT_RUN_PEGADO=0: no se evalúa nada aunque haya bucle de sondeos
ok M2 mutación sensible: sin la compuerta de la puerta la roja-relanza falla
ok A7 sin diagnóstico de capacidad, --paso 3 se rechaza sin correr el builder
ok A7 sin diagnóstico, la escalera agotada no propone el paso 3 y pide el diagnóstico
ok A7 con diagnóstico escrito, --paso 3 corre el builder una vez y cierra DONE
ok A7 sin diagnóstico, la corrida que agota la escalera no propone el paso 3
ok A7 con diagnóstico escrito, la corrida que agota la escalera sí propone el paso 3
kit-run: 58 casos pasaron
✔ tests/kit-run/run.mjs (49068.685576ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 49075.714602
exit 0
Fingerprint: no emitido por node --test

A4 — kit check del plan, segmento 9
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 9
A# | estado | comando ejecutado | motivo/cola
A8 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=1 revisado=0
exit 3

A4 — alcance del cambio (kit scope)
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
ok               runtime/kit-scope.mjs        dentro de Scope
ok               scripts/kit.mjs              dentro de Scope
ok               scripts/review-plan.mjs      dentro de Scope
ok               templates/plan.md            dentro de Scope
ok               tests/README.md              dentro de Scope
ok               tests/contracts/antes-de-done.test.mjs dentro de Scope
ok               tests/contracts/coherence.test.mjs dentro de Scope
ok               tests/escalera/cli.test.mjs  dentro de Scope
ok               tests/escalera/pasos12.test.mjs dentro de Scope
ok               tests/escalera/pasos34.test.mjs dentro de Scope
ok               tests/kit-evidence/evidencia.test.mjs dentro de Scope
ok               tests/kit-run/run.mjs        dentro de Scope
ok               tests/kit-scope/alcance.test.mjs dentro de Scope
ok               tests/kit-scope/run.mjs      dentro de Scope
ok               tests/kit/kit.test.mjs       dentro de Scope
ok               tests/luna-reviewer/measure.mjs dentro de Scope
ok               tests/review-plan/review-plan.test.mjs dentro de Scope
ok               tools/check/alcance.mjs      dentro de Scope
ok               tools/run/escalera.mjs       dentro de Scope
ok               tools/run/prompts.mjs        dentro de Scope
ok               tools/verify/agent-contracts.sh dentro de Scope
aviso            observability/runs-report/informe.mjs posible omisión: no se tocó

resumen: ok 52, aviso 1, error 0, no verificable 1
codigo: 3
exit 3

A4 — cierre sin cerrar el plan (kit close DONE)
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
evidencia con exit 0
ok               paso: Exigir antes de DONE tres comandos, corrección con evidencia con exit 0
ok               paso: Omitir en `runtime/kit-scope.mjs` los archivos de  evidencia con exit 0
ok               paso: Corregir en `core/contracts/return.md` la regla pr evidencia con exit 0
ok               paso: Implementar en `runtime/kit-evidence.mjs` ejecució evidencia con exit 0
ok               paso: Registrar subcomando en `scripts/kit.mjs` y método evidencia con exit 0
ok               paso: Implementar preguntas en `runtime/kit-escalera.mjs evidencia con exit 0
ok               paso: Documentar corrección de plan, handoff de puerta,  evidencia con exit 0
ok               paso: Investigar Pi y probar subagente real solo si está evidencia con exit 0
ok               paso: Hacer que la línea `$` de `runtime/kit-evidence.mj evidencia con exit 0
ok               paso: Redactar la sección Pi de `core/references/planner evidencia con exit 0
ok               paso: Redactar en `runtime/kit-evidence.mjs` antes de ci evidencia con exit 0
ok               paso: Aplicar el mismo diagnóstico de cinco preguntas y  evidencia con exit 0
ok               paso: Poner al día `tests/escalera/pasos12.test.mjs` y ` evidencia con exit 0
ok               paso: Ajustar `tools/run/prompts.mjs` y formato compatib evidencia con exit 0
ok               status                       status: done coherente con DONE

resumen: ok 21, aviso 0, error 0, no verificable 0
codigo: 0
exit 0

## Notes
- Punto de control segmento 9: `tools/run/prompts.mjs` (`promptRevisor`) pide todos los defectos en una respuesta, cada uno con `archivo`, `linea`, `criterio` (A#) y `descripcion` (qué falla y el comando); aplica los cuatro controles de D-18 a cada A#. Esquema intacto (`tools/run/verdict.mjs`: `descripcion` es texto libre, sin límite de longitud). Ver D-19 y D-20.
- Archivos: `tools/run/prompts.mjs`; `tests/kit-run/run.mjs` (`comprobarControlesA8`, caso «A8 varios defectos»); `tests/luna-reviewer/measure.mjs` (copia del prompt que compara la prueba de igualdad; mismo texto).
- Autoevaluación A8: `A8: tools/run/prompts.mjs:36-37` (lista de defectos y cuatro controles); `A8: tests/kit-run/run.mjs:439-452` (caso con tres defectos que llegan completos al builder, con A# y comando).
- Comprobaciones: `node --test tests/kit-run/run.mjs`: exit 0 (58 casos); `node tests/kit-run/run.mjs`: 58 casos, exit 0; `node --test 'tests/escalera/*.test.mjs'`: 99 pruebas, exit 0; `node tests/luna-reviewer/measure.mjs --autoprueba`: AUTOPRUEBA OK, exit 0; `node --test tests/kit/kit.test.mjs tests/kit/instalacion.test.mjs tests/compaction/kit-run.test.mjs tests/evals-builder/*.test.mjs tests/temporales/barrido.test.mjs tests/permissions-contract/hook.test.mjs tests/kit-run/pegado.test.mjs`: todas exit 0; `node tests/progress/run.mjs` y `node tests/structure/wrappers.mjs`: exit 0.
- Nota para el planner: `tests/luna-reviewer/resultados.jsonl` se midió con el prompt anterior; las mediciones nuevas no son comparables con él sin una corrida nueva (D-20).
- A8 no automatizable en `kit check --segment 9` (sin comando, exit 3, igual que el tramo 8): verificación manual = `node --test tests/kit-run/run.mjs` con exit 0, registrada arriba.
- `kit scope`: `no verificable` por `changes/P15-core-planner-builder/plan.md` («plan sin versión previa en la base»: el plan es nuevo y sin commit); `aviso` por `observability/runs-report/informe.mjs` (posible omisión, no tocado, no necesario). Las 11 entradas de la raíz del sandbox (D-11) no aparecieron como filas de error; no hay filas `error`.
- `kit close --resultado DONE`: exit 0 (21 ok; estado `done` coherente).
- Pendientes de la historia: ninguno dentro de Scope. Siguiente: segmento 10 (fuera de esta ejecución).
