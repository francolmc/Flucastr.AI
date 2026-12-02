---
status: done
format: 2
branch: fix/R01-revisor-umbral
base: main
repos: [.]
executor: builder
segment: 1
type: code
---
# R01 — Umbral del revisor de `kit run`

## Goal
El revisor de `kit run` devuelve RETURNED solo por A# roto, ítem de Blockers, seguridad o Scope (como `planner.md`, «Final review»). Lo demás va en `menores` con veredicto APPROVED y `kit run` lo anota sin relanzar.

## Exploration
Verificado: `tools/run/prompts.mjs` `promptRevisor` pide «List ALL defects» y 4 chequeos por A# sin umbral; `ESQUEMA_VEREDICTO` (`tools/run/verdict.mjs`) solo tiene `defectos`; `runtime/kit-run.mjs` ~l.467 aprueba y ~l.502 anota.
Superficie:
- Cambia: `tools/run/prompts.mjs`, `tools/run/verdict.mjs`, `runtime/kit-run.mjs`.
- Puede cambiar: `tests/kit-run/run.mjs` (frases y simulados), `tests/luna-reviewer/measure.mjs` (copia del esquema y del prompt; un test exige que coincidan con el productivo).
- No tocar: `core/agents/planner.md`, `core/agents/builder.md`.

## Scope
`tools/run/prompts.mjs`, `tools/run/verdict.mjs`, `runtime/kit-run.mjs`.
Scope ampliable para pruebas: `tests/kit-run/run.mjs`, `tests/luna-reviewer/measure.mjs`, `tests/acceptance/kit-run.test.mjs`, `tests/kit-run/pegado.test.mjs`, `tests/escalera/paso0.test.mjs`, `tests/escalera/pasos12.test.mjs`, `tests/escalera/pasos34.test.mjs`, `tests/progress/run.mjs`, `tests/permissions-contract/hook.test.mjs`, `tests/evals-builder/senal.test.mjs`, `tests/evals-builder/correr.test.mjs`

Excepción de tamaño: las secciones Evidence y Notes del builder (dos pausas de verify) superan 8 KB; el plan original medía 3.7 KB.

## Verification
`node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs` — exit 0; luego `./verify` una vez (fuera del sandbox si cae en el paso 5).

## Steps
### Segment 1 — Story: el revisor solo devuelve por causas graves
Files: `tools/run/prompts.mjs`, `tools/run/verdict.mjs`, `runtime/kit-run.mjs`
Contracts to keep: PAUSED, APPROVED sin hallazgos y RETURNED con `defectos` siguen igual; el revisor no escribe; `defectos` mantiene sus 4 campos.
Concrete example: `{"veredicto":"APPROVED","defectos":[],"menores":[{archivo,linea,criterio,descripcion}]}` → DONE y nota `menores=` en el plan, sin relanzar.
WHEN el diff solo tiene defectos menores THEN APPROVED con los menores registrados en Notes, sin relanzar (A1)
WHEN hay un A# roto THEN RETURNED con ese defecto y el builder se relanza (A2)
Acceptance:
- A1: `ESQUEMA_VEREDICTO` y `validarVeredicto` aceptan `menores` (requerido, lista con los 4 campos); APPROVED con `menores` pasa; `kit run` anota los menores y devuelve DONE; check `node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs`; expect exit 0.
- A2: el prompt manda RETURNED solo por A# roto, ítem de Blockers (commit, secretos, pruebas de aceptación alteradas, `verify` fallando), seguridad o Scope, y lo demás a `menores`; RETURNED sin `defectos` o con solo `menores` es inválido; mismo check; expect exit 0.
TODO:
- [x] En `tools/run/verdict.mjs`: añadir `menores` al esquema (required) y a `validarVeredicto` (claves `defectos,menores,veredicto`; APPROVED con menores permitido; APPROVED con defectos sigue inválido) (A1, A2). Check: `node --test tests/acceptance/kit-run.test.mjs`; expect exit 0.
- [x] En `tools/run/prompts.mjs`: sustituir «List ALL defects» y los 4 chequeos por el umbral de 4 causas y `menores` para el resto, manteniendo sus cuatro campos (A1, A2). Check: `node --test tests/acceptance/kit-run.test.mjs`; expect exit 0.
- [x] En `runtime/kit-run.mjs`: al aprobar, añadir `menores=<JSON recortado a 600>` a la nota APPROVED si hay menores (A1). Check: `node --test tests/acceptance/kit-run.test.mjs`; expect exit 0.
- [x] En `tests/kit-run/run.mjs` y `tests/luna-reviewer/measure.mjs`: mover las frases antiguas con su comprobación sin debilitarla; los simulados emiten `menores: []`; caso nuevo APPROVED con menores (nota, sin relanzar) y caso RETURNED por A# roto (A1, A2). Check: `node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs`; expect exit 0.
Segment verification: `node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs` — level 1; exit 0; covers A1, A2.

## Evidence
Casillas 1–4 marcadas con sus checks reales (bloque final). `./verify` falla en el paso 13 (bloque final).

$ node --test tests/kit-run/ tests/acceptance/kit-run.test.mjs   (antes de los cambios)
...
Error: Cannot find module '/home/franco/Codes/flucastr/Flucastr.AI/tests/kit-run'
✔ kit-run: la suite de kit run pasa (47352.01577ms)
ℹ tests 2 / ℹ pass 1 / ℹ fail 1
exit 1

$ node --test tests/kit-run/ tests/acceptance/kit-run.test.mjs   (después de los cambios, segunda vez)
...
Error: Cannot find module '/home/franco/Codes/flucastr/Flucastr.AI/tests/kit-run'
✔ kit-run: la suite de kit run pasa (48950.426371ms)
ℹ tests 2 / ℹ pass 1 / ℹ fail 1
exit 1

Diagnóstico (no sustituye el check; mismas pruebas sin el argumento de directorio):
$ node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs
ℹ tests 11 / ℹ pass 11 / ℹ fail 0
exit 0

Sintaxis: `node --check` de los cinco archivos tocados, sin error.

$ node --test tests/acceptance/kit-run.test.mjs   (TODO 1 a 3)
ℹ tests 1 / ℹ suites 0 / ℹ pass 1 / ℹ fail 0
✔ kit-run: la suite de kit run pasa (52035.343217ms)
exit 0
Fingerprint: n/a (`node --test` no imprime Fingerprint; el de `./verify` va abajo)

$ node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs   (TODO 4 y Segment verification)
ℹ tests 11 / ℹ suites 3 / ℹ pass 11 / ℹ fail 0
exit 0
Fingerprint: n/a (`node --test` no imprime Fingerprint)

$ ./verify   (verificación final, corrida 1 de 2)
FALLO: 13: pruebas de la escalera de recuperación (tests/escalera) no pasaron
resultado registrado: Fingerprint: c93ea72dbf36
VERIFY FALLO: paso 13 (exit 1); detalle en pruebas/.temporales/verify.log
exit 1

Causa: `tests/escalera/paso0.test.mjs`, `pasos12.test.mjs` y `pasos34.test.mjs` simulan revisores con `{"veredicto":"APPROVED","defectos":[]}` sin `menores`. El validador nuevo exige `menores` (A1), así que la corrida pausa con «veredicto del revisor inválido (claves inesperadas: defectos,veredicto)». Los pasos 14 y siguientes de `./verify` no se ejecutaron (corta en el primer fallo).

$ node --test tests/escalera/paso0.test.mjs tests/escalera/pasos12.test.mjs tests/escalera/pasos34.test.mjs   (tras añadir `menores: []`)
ℹ tests 41 / ℹ pass 41 / ℹ fail 0
exit 0

$ ./verify   (verificación final, corrida 2 de 2)
== 15. progreso en vivo: pruebas de eventos, estado, kit-status y kit-nota sobre fixtures ==
FALLO A1 kit run lanza el vigilante alrededor del builder: un builder de 3 s deja ≥ 2 líneas de estado y el run termina
FALLO A3 kit run escribe progress-resumen.md antes de salir: con el encabezado de corte solo si corta por tope
FALLO A5 stdout y código de salida son idénticos con y sin vigilante en DONE, PAUSED por verify, PAUSED por tope y exit 2
progress: 3 caso(s) fallaron
FALLO: 15: pruebas del progreso en vivo (tools/progress, scripts/kit-status.mjs, scripts/kit-nota.mjs) no pasaron
resultado registrado: Fingerprint: 08aa6263ae6e
VERIFY FALLO: paso 15 (exit 1); detalle en pruebas/.temporales/verify.log
exit 1

Pasos 1–14 de `./verify` pasan en esta corrida (el paso 13, `tests/escalera`, ya no falla). Corrida 2 de 2 usada: no hay tercer intento.

Diagnóstico (probable, no comprobado en aislamiento): `tests/progress/run.mjs:686` simula un revisor con `{"veredicto":"APPROVED","defectos":[]}` sin `menores`. El validador nuevo lo rechaza y `kit run` sale con 1 en los casos de vigilante. Ese archivo está fuera de *Scope* y de «Scope ampliable». Otros simulados con la misma forma fuera del alcance: `tests/permissions-contract/hook.test.mjs:160`, `tests/evals-builder/senal.test.mjs:58`, `tests/evals-builder/correr.test.mjs:370`.

$ node --test tests/kit-run/pegado.test.mjs tests/acceptance/kit-run.test.mjs   (Verification, tras la corrida 3 de cambios)
ℹ tests 11 / ℹ suites 3 / ℹ pass 11 / ℹ fail 0
exit 0
Fingerprint: n/a (`node --test` no imprime Fingerprint)

$ node tests/progress/run.mjs   (local, no cuenta como corrida de ./verify)
ok A1 … ok A6 (progreso en vivo)
progress: 44 casos pasaron
exit 0

$ node --test tests/permissions-contract/hook.test.mjs tests/evals-builder/senal.test.mjs tests/evals-builder/correr.test.mjs   (local)
ℹ tests 37 / ℹ pass 37 / ℹ fail 0
exit 0

$ node --test tests/escalera/paso0.test.mjs tests/escalera/pasos12.test.mjs tests/escalera/pasos34.test.mjs   (local)
ℹ tests 41 / ℹ pass 41 / ℹ fail 0
exit 0

$ node tests/kit-run/run.mjs   (local)
kit-run: 61 casos pasaron
exit 0

$ node scripts/kit-verificado.mjs estado --nivel aceptacion   (antes de ./verify)
Fingerprint: 9928ffa9d61b
verificar: motivo=huella_distinta
exit 1

$ ./verify   (verificación final, corrida 3 de 3, autorizada por la persona)
(sin salida en stdout: el comando pasó a segundo plano a los 180 s; el archivo de salida quedó vacío)
pruebas/.temporales/verify.log llega hasta «== 22. pruebas de compactación por agente …» con sus casos en ok; no hay resumen ni línea «VERIFY FALLO» ni «VERIFY OK»; el proceso ya no existe a las 21:43.
FALLO 1 / «no se descubrió ninguna llamada síncrona» dentro del paso 19 son los casos negativos esperados del escáner (ok 19 después).
exit: no capturado (el proceso terminó sin veredicto)
$ node scripts/kit-verificado.mjs estado --nivel aceptacion   (después de ./verify)
Fingerprint: 9928ffa9d61b
verificar: motivo=sin_resultado
exit 1
Sin Fingerprint de ./verify: no hay resultado registrado. No se lanza otra corrida (límite autorizado: 3).

Actualización posterior (mismo árbol, misma corrida 3): el proceso terminó después con exit 0.
$ ./verify   (corrida 3 de 3, salida final en el archivo de tarea)
verify: 6 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: 9928ffa9d61b
VERIFY OK
verify exit 0
$ node scripts/kit-verificado.mjs estado --nivel aceptacion
Fingerprint: 9928ffa9d61b
fallo previo en este mismo árbol (fase=5, fallo=prueba): no relanzar la verificación; corregir antes. motivo=fallo_previo
exit 3
Conflicto sin resolver: ./verify registra OK con ese Fingerprint, pero el estado conserva un fallo previo en fase 5 del mismo árbol. El planner debe revisar el registro antes de cerrar.

Revisión de simulados (grep excluyendo old/, changes/done, pruebas/.temporales): los únicos veredictos simulados sin `menores` estaban en `tests/progress/run.mjs`, `tests/permissions-contract/hook.test.mjs`, `tests/evals-builder/senal.test.mjs`, `tests/evals-builder/correr.test.mjs` y `tests/luna-reviewer/measure.mjs:315`; todos en Scope ampliable y ya con `menores: []`. No hay ninguno fuera de Scope. `tests/luna-reviewer/resultados.jsonl` son registros de corridas reales, no simulados.

## Notes
- Corrida 3 de `./verify`: sin veredicto (paso 22 de 22+, proceso terminado). Pendiente: relanzar `./verify` una vez más (solo la persona decide si autoriza), o revisar por qué el proceso terminó. No se ha aplicado ningún cambio fuera de Scope.
- Motivo de pausa: `scope`. Los tres archivos de `tests/escalera/` están fuera de *Scope* y de «Scope ampliable». No se han tocado.
- Opciones para el planner: (1) (recommended) ampliar Scope a `tests/escalera/*.test.mjs` con `menores: []` en los revisores simulados, sin debilitar aserciones; (2) hacer `menores` opcional en el validador (default `[]`), lo que contradice A1 («requerido») y exige cambiar el plan; (3) retirar R01 y replantear el umbral.
- Corrida de `./verify` usada: 1 de 2.
- Reanudación (aprobada por la persona): Scope ampliable usado: `tests/escalera/paso0.test.mjs`, `tests/escalera/pasos12.test.mjs`, `tests/escalera/pasos34.test.mjs`. Solo se añadió `menores: []` a los revisores simulados (APPROVED y RETURNED); ninguna aserción cambiada.
- TODO (revisado tras la reanudación): `menores: []` en los simulados de `tests/escalera/` hecho. Pendiente de cierre: el simulado de `tests/progress/run.mjs:686` (y, si `verify` lo exige, los de `tests/permissions-contract/hook.test.mjs`, `tests/evals-builder/senal.test.mjs` y `tests/evals-builder/correr.test.mjs`) necesita `menores: []`. Requiere ampliar Scope (decisión de la persona).
- Motivo de pausa: `verify` (corrida 2 de 2 falla en paso 15; no hay tercer intento). Causa fuera de Scope ampliable: `tests/progress/run.mjs`.
- Opciones para el planner: (1) (recommended) ampliar Scope ampliable a `tests/progress/run.mjs` y a los simulados listados con `menores: []`, sin debilitar aserciones, y relanzar `./verify`; (2) retirar `tests/progress` y los simulados de la comprobación (debilita la prueba, no recomendado); (3) retirar R01 y replantear el umbral.

- Cierre: `./verify` OK, Fingerprint 9928ffa9d61b (corrida de la persona, fuera del sandbox); `kit-verificado estado` exit 0. A1 y A2 cumplidos (D-01, D-02, D-03).
