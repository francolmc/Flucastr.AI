## Steps
### Segment 8 — Story: kit run respeta el diagnóstico
Scope: `runtime/kit-run.mjs`, `tools/run/escalera.mjs`, `runtime/kit-escalera.mjs`
Files: `runtime/kit-run.mjs`, `tools/run/escalera.mjs`, `runtime/kit-escalera.mjs`
Acceptance:
- A7: kit run exige `Diagnóstico de capacidad:` antes de ofrecer o aceptar paso 3; check `node --test tests/kit-run/run.mjs`; expect exit 0.
TODO:
- [x] Aplicar el mismo diagnóstico de cinco preguntas y la barrera del paso 3 a `runtime/kit-run.mjs` y `tools/run/escalera.mjs` (A7). Check: `node --test tests/kit-run/run.mjs`; expect exit 0, incluyendo rechazo sin diagnóstico.
- [x] Poner al día `tests/escalera/pasos12.test.mjs` y `tests/escalera/pasos34.test.mjs` con el diagnóstico en sus planes de prueba, sin debilitar ni borrar aserciones (A7; devolución de la revisión). Check: `node --test tests/escalera/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/run.mjs` — level 1; exit 0; covers A7.

## Evidence

A7 — kit run exige el diagnóstico de capacidad antes del paso 3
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
kit-run: 57 casos pasaron
✔ tests/kit-run/run.mjs (46912.660267ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 46919.058427
exit 0

A4 — check del tramo 8 (kit check)
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 8
A# | estado | comando ejecutado | motivo/cola
A7 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=1 revisado=0
exit 3

A4 — alcance del cambio (kit scope)
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
            runtime/kit-escalera.mjs     dentro de Scope
ok               runtime/kit-evidence.mjs     dentro de Scope
ok               runtime/kit-run.mjs          dentro de Scope
ok               runtime/kit-scope.mjs        dentro de Scope
ok               scripts/kit.mjs              dentro de Scope
ok               scripts/review-plan.mjs      dentro de Scope
ok               templates/plan.md            dentro de Scope
ok               tests/README.md              dentro de Scope
ok               tests/contracts/antes-de-done.test.mjs dentro de Scope
ok               tests/contracts/coherence.test.mjs dentro de Scope
ok               tests/escalera/cli.test.mjs  dentro de Scope
ok               tests/kit-evidence/evidencia.test.mjs dentro de Scope
ok               tests/kit-run/run.mjs        dentro de Scope
ok               tests/kit-scope/alcance.test.mjs dentro de Scope
ok               tests/kit-scope/run.mjs      dentro de Scope
ok               tests/kit/kit.test.mjs       dentro de Scope
ok               tests/review-plan/review-plan.test.mjs dentro de Scope
ok               tools/check/alcance.mjs      dentro de Scope
ok               tools/run/escalera.mjs       dentro de Scope
ok               tools/verify/agent-contracts.sh dentro de Scope
aviso            tools/run/prompts.mjs        posible omisión: no se tocó
aviso            observability/runs-report/informe.mjs posible omisión: no se tocó

resumen: ok 48, aviso 2, error 0, no verificable 1
codigo: 3
exit 3

A4 — cierre sin cerrar el plan (kit close DONE)
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
 evidencia con exit 0
ok               paso: Actualizar `core/agents/builder.md` y su cita en ` evidencia con exit 0
ok               paso: Mover solo prosa de espera por herramienta a refer evidencia con exit 0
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
ok               status                       status: done coherente con DONE

resumen: ok 19, aviso 0, error 0, no verificable 0
codigo: 0
exit 0

A7 — tests de la escalera con el diagnóstico en sus planes de prueba
$ node --test tests/escalera/*.test.mjs
7: estimación de créditos y nota paso 4 (1290.435421ms)
▶ core/agents/planner.md (A9)
  ✔ la línea de PAUSED y caída remite a la escalera (0.584243ms)
  ✔ no ofrece ejecutar tras dos PAUSED (0.127409ms)
  ✔ conserva el límite de dos relanzamientos (0.111711ms)
✔ core/agents/planner.md (A9) (1.819281ms)
▶ referencia de la escalera (A9)
  ✔ los cuatro pasos (0.258818ms)
  ✔ las clases de falla con sus nombres de kit run (0.132256ms)
  ✔ el relevo exige respuesta explícita con estimación (0.119485ms)
  ✔ el paso 3 exige el sí cada vez y el nivel se sube según la herramienta (0.256565ms)
  ✔ el consejo tiene el límite de 500 tokens y 2000 caracteres (0.145784ms)
  ✔ explica scripts/kit-escalera.mjs, sus opciones y la devolución de la revisión (0.736531ms)
  ✔ el comando de la referencia tiene la forma de kit-escalera con <kit-root> (0.233532ms)
  ✔ docs/kit-run.md muestra el comando completo y la decisión de Pi (0.095727ms)
  ✔ infra, entorno, plan y decisión nunca llevan relevo (1.054581ms)
  ✔ conserva la limpieza de Docker y la reconstrucción por git status (0.128743ms)
  ✔ ya no sugiere subir agents.builder.level (0.094211ms)
✔ referencia de la escalera (A9) (3.879061ms)
▶ docs/kit-run.md (A9)
  ✔ describe la escalera, sus pasos y los campos del registro (0.125312ms)
✔ docs/kit-run.md (A9) (0.199734ms)
ℹ tests 99
ℹ suites 15
ℹ pass 99
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 8094.823709
exit 0

A7 — kit run exige el diagnóstico de capacidad antes del paso 3 (verificación del segmento)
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
kit-run: 57 casos pasaron
✔ tests/kit-run/run.mjs (46301.575727ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 46307.876796
exit 0

A4 — check del tramo 8 (kit check)
$ node scripts/kit.mjs check changes/P15-core-planner-builder/plan.md --segment 8
A# | estado | comando ejecutado | motivo/cola
A7 | no-automatizable | (sin comando) | sin comando
kit-check: pasa=0 falla=0 bloqueado=0 no-automatizable=1 revisado=0
exit 3

A4 — alcance del cambio (kit scope)
$ node scripts/kit.mjs scope changes/P15-core-planner-builder/plan.md
      runtime/kit-run.mjs          dentro de Scope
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
ok               tests/review-plan/review-plan.test.mjs dentro de Scope
ok               tools/check/alcance.mjs      dentro de Scope
ok               tools/run/escalera.mjs       dentro de Scope
ok               tools/verify/agent-contracts.sh dentro de Scope
aviso            tools/run/prompts.mjs        posible omisión: no se tocó
aviso            observability/runs-report/informe.mjs posible omisión: no se tocó

resumen: ok 50, aviso 2, error 0, no verificable 1
codigo: 3
exit 3

A4 — cierre sin cerrar el plan (kit close DONE)
$ node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE
evidencia con exit 0
ok               paso: Mover solo prosa de espera por herramienta a refer evidencia con exit 0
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
ok               status                       status: done coherente con DONE

resumen: ok 20, aviso 0, error 0, no verificable 0
codigo: 0
exit 0

## Notes
- Checkpoint tramo 8 (D-14, D-17): cambios en `runtime/kit-run.mjs` (import; barrera `--paso 3` sin diagnóstico; oferta de la escalera según diagnóstico), `tools/run/escalera.mjs` (`diagnosticoDelPlan`, `PREGUNTAS_CAPACIDAD`, `CABECERA_DIAGNOSTICO`, `MAX_DIAGNOSTICO`, `ofertaPasoTres`, movidos desde `runtime/kit-escalera.mjs`), `runtime/kit-escalera.mjs` (importa lo movido; sin cambio de conducta) y `tests/kit-run/run.mjs` (5 casos A7). Check: `node --test tests/kit-run/run.mjs` exit 0 (57 casos; 52 previos más 5). Tambien `node --test tests/escalera/cli.test.mjs` (16/16) y `tests/escalera/reglas.test.mjs` (15/15) pasan.
- A7: `runtime/kit-run.mjs:229-233` (barrera del `--paso 3` sin diagnóstico); `runtime/kit-run.mjs:242` (la escalera agotada al arrancar no propone el paso 3 sin diagnóstico); `runtime/kit-run.mjs:301` (la pausa de la corrida usa la misma oferta); `tools/run/escalera.mjs:99` (`ofertaPasoTres`: propone el paso 3 solo con `diagnosticoDelPlan`, que vive en `tools/run/escalera.mjs:89`).
- `./verify` no se corre en esta sandbox (no requerido para este tramo). Los 11 archivos de la raíz del sandbox se dejan intactos (D-11).
- A4 check: `kit check --segment 8` sale 3 sin filas de error: A7 queda «no-automatizable» (su check va en prosa del criterio). Check manual de A7: `node --test tests/kit-run/run.mjs` exit 0, registrado arriba en Evidence. `kit scope`: 0 errores; avisos «posible omisión» en `tools/run/prompts.mjs` y `observability/runs-report/informe.mjs`, no tocados (no están en Files). `kit close --resultado DONE` exit 0.
- Relanzamiento tras la devolución de la revisión (TODO 2): en `tests/escalera/pasos12.test.mjs` y `tests/escalera/pasos34.test.mjs` se añadió una línea «Diagnóstico de capacidad (tramo 1): 1) …; 5)» al plan de prueba (sección de decisiones). Ninguna aserción tocada. `node --test 'tests/escalera/*.test.mjs'`: 99/99, exit 0 (antes 90/99). `node tests/kit-run/run.mjs`: 57 casos, exit 0. Dependientes revisados con exit 0: `tests/kit/kit.test.mjs`, `tests/compaction/kit-run.test.mjs`, `tests/structure/wrappers.mjs`, `tests/progress/run.mjs`, `tests/kit-await/contract.test.mjs`, `tests/evals-builder/{senal,variante}.test.mjs`, `tests/temporales/barrido.test.mjs`, `tests/contracts/{coherence,antes-de-done}.test.mjs`. La falla era de fixtures; no hubo defecto de producto.
- A7: runtime/kit-run.mjs:229 (barrera de `--paso 3`). Detalle: `runtime/kit-run.mjs:229-233` (barrera de `--paso 3` sin diagnóstico); `runtime/kit-run.mjs:242` (escalera agotada al arrancar: la oferta usa `ofertaPasoTres`); `runtime/kit-run.mjs:301` (la pausa de la corrida usa la misma oferta); `tools/run/escalera.mjs:99` (`ofertaPasoTres`, que nombra el paso 3 solo con `diagnosticoDelPlan`, definido en `tools/run/escalera.mjs:89`).
- Gate previo a DONE: `kit check --segment 8` exit 3 sin filas de error (A7 no-automatizable; su comprobación manual es la de `node --test tests/kit-run/run.mjs`, exit 0). `kit scope`: error 0, avisos 2 (`tools/run/prompts.mjs`, `observability/runs-report/informe.mjs`: fuera de Files, no tocados), `no verificable` 1 por falta de versión previa del plan en la base. `kit close --resultado DONE`: exit 0. D-11: los 11 archivos de la raíz del sandbox (`.bash_profile`, `.bashrc`, …) quedan sin tocar y no bloquean.
- Fingerprint del árbol tras la última edición (fixtures y plan): `1620ef5ff7ad` (`node scripts/kit-verificado.mjs estado --nivel rapida`: `huella_distinta`, sin verificación previa registrada para este árbol en el sandbox). `./verify` no se corre en el sandbox (D-11).
