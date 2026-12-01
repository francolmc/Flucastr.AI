---
status: done
format: 2
branch: feature/P15-core-planner-builder
base: main
repos: [.]
executor: builder
segment: 12
continuity: continuous
type: code
---
# P15-core-planner-builder

## Goal
Reducir fallas de contabilidad, huecos del alcance y devoluciones sucesivas; medir los resultados sin cambiar las puertas de aprobación.
Excepción de tamaño: un solo flujo atraviesa planificación, builder, recuperación y medición; sus criterios y dependencias requieren más de tres tramos.

## Exploration
D-01 a D-06. Línea base y límites: [diagnostico.md](diagnostico.md). Hay 27 tramos con eventos, 24 con falla y 8 con paso máximo ≥3; primera señal puerta 10, verify 9, scope 2, access 2 y desconocida 1. No extrapolar a tramos sin eventos. Las metas provisionales son puerta <15%, paso ≥3 <10% y alguna falla <60%.
Permisos: `evaluar` del hook devuelve normal para `node scripts/kit.mjs check|scope|close <plan>`; deny de Claude y Codex no prohíben esos prefijos; Pi convierte Bash a herramienta genérica. No prueba autorización efectiva en una sesión real: políticas externas pueden preguntar o bloquear. `check` ejecuta comandos del plan y puede tener efectos; scope y close leen Git y plan. Las deny no garantizan autorización automática y `kit check` puede ejecutar pruebas con escritura. La configuración temporal de `tools/run/nivel.mjs` existe para kit run; no prueba que el subagente Pi instalado relea esa configuración. Pi real no verificado.
Superficie: ver [superficie.md](superficie.md), con consumidores, pruebas, envoltorios, docs, verify y topes. `templates/plan.md` es la plantilla fuente y debe coincidir con la copia; `tools/verify/agent-contracts.sh` comprueba literalmente el texto de espera que se propone mover. A6 se ajusta según D-05: clasificar eventos observados y consignar los desconocidos, sin inventar causas ni exigir el 20% sobre datos inexistentes.

Revisión: fin de historia. Baseline local (Node, 2026-11-30): context-size 0,4 s; review-plan 3,1 s; kit-scope 0,12 s; escalera 8,9 s, todos exit 0. `tests/kit-evidence/` aún no existe; las demás duraciones no medidas.

## Evaluation
Se elige evidencia sin shell (D-03), categorías explícitas y tramos independientes; reduce ambigüedad a costa de cambios coordinados. Evaluación y validación de dirección completadas por la persona; la aprobación del plan y A# corresponde a Puerta 1.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07
Executor: builder, porque el trabajo es grande, multitramos y el usuario lo pidió; el traspaso debe incluir comandos, límites y errores.

## Scope
Se autorizan las rutas explícitas siguientes: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`, `scripts/review-plan.mjs`, `tools/check/alcance.mjs`, `runtime/kit-scope.mjs`, `core/contracts/scope.md`, `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `core/contracts/return.md`, `core/references/builder/esperas.md`, `runtime/kit-evidence.mjs`, `scripts/kit.mjs`, `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`, `runtime/kit-escalera.mjs`, `runtime/kit-run.mjs`, `tools/run/escalera.mjs`, `tools/run/prompts.mjs`, `observability/runs-report/informe.mjs`.
Se autorizan `tests/` directamente relacionados, `docs/` que citan texto modificado y registros en `changes/P15-core-planner-builder/`. Las comprobaciones de `tools/verify/` cuentan como pruebas; se autorizan explícitamente inventarios de pruebas, `templates/plan.md` y `tools/verify/agent-contracts.sh` donde se indican. No tocar `old/`, `changes/done/`, `models.json`, dependencias, despliegue ni manipular `pruebas/.temporales/`. Nunca editar Acceptance ni ampliar el alcance aprobado. Mantener contratos literales y sus pruebas; no subir topes de bytes.

## Verification
`./verify` (≈4–10 min) al terminar; `wc -c core/agents/planner.md AGENTS.md core/agents/builder.md core/skills/execute-plan/SKILL.md core/skills/plan-change/SKILL.md core/skills/plan-change/references/template.md`; límites 8192, 6144, suma 13500, 6144 y 3072 respectivamente. A11 queda manual hasta tres tramos reales futuros.

## Steps
- Segment 1: planes que identifican superficie — `tramo-1.md`.
- Segment 2: advertencias del plan — `tramo-2.md`.
- Segment 3: alcance ampliable reconocido — `tramo-3.md`.
- Segment 4: contrato de alcance del builder — `tramo-4.md`.
- Segment 5: builder cierra y revisa antes de DONE — `tramo-5.md`.
- Segment 6: evidencia real — `tramo-6.md`.
- Segment 7: diagnóstico antes de escalar — `tramo-7.md`.
- Segment 8: kit run respeta el diagnóstico — `tramo-8.md`.
- Segment 9: revisor enumera todos los defectos — `tramo-9.md`.
- Segment 10: medir resultados observados — `tramo-10.md`.
- Segment 11: medición sin huecos — `tramo-11.md`.
- Segment 12: aceptación final — `tramo-12.md`.

## Evidence
A1 — comentario de plantilla
$ node --test tests/review-plan/*.test.mjs
✔ tests/review-plan/decisiones.test.mjs (1657.313534ms)
✔ tests/review-plan/review-plan.test.mjs (4554.592511ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
ℹ duration_ms 4567.113058
exit 0
Fingerprint: no emitido por node --test
Revisión tramo 1: `node scripts/kit-verificado.mjs estado --nivel aceptacion` — exit 0; Fingerprint: 1c01a466c9fb. A2 cumplido; D-01, D-06.

A2
$ ! rg -n 'Explore for 10 minutes at most' core/skills/plan-change/SKILL.md
exit 0
Fingerprint: no emitido por rg
$ rg -n 'Superficie:' core/skills/plan-change/SKILL.md
42:For code plans, `## Exploration` inventories `Superficie:` as `Cambia`, `Puede cambiar`, and `No tocar`. Trace product paths to importers, tests, wrappers, docs, verification scripts, and byte caps. Classify evidenced paths; state exclusions, not time limits. In `## Scope`, optional `Scope ampliable:` lists paths and conditions.
exit 0
Fingerprint: no emitido por rg
$ node --test tests/builder-contract.mjs
✔ tests/builder-contract.mjs
ℹ tests 1
ℹ pass 1
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test
$ node --test tests/context-size/*.test.mjs
✔ tests/context-size/frontmatter.test.mjs
✔ tests/context-size/sizes.test.mjs
ℹ tests 2
ℹ pass 2
ℹ fail 0
exit 0
Fingerprint: no emitido por node --test

$ rg 'Superficie:' core/skills/plan-change/SKILL.md
For code plans, `## Exploration` inventories `Superficie:` as `Cambia`, `Puede cambiar`, and `No tocar`. Trace product paths to importers, tests, wrappers, docs, verification scripts, and byte caps. Classify evidenced paths; state exclusions, not time limits. In `## Scope`, optional `Scope ampliable:` lists paths and conditions.
exit 0
Fingerprint: no emitido por rg
$ cmp templates/plan.md core/skills/plan-change/references/template.md
exit 0
Fingerprint: no emitido por cmp
$ node --test tests/context-size/*.test.mjs
✔ tests/context-size/frontmatter.test.mjs (182.199894ms)
✔ tests/context-size/sizes.test.mjs (43.693935ms)
ℹ tests 2
ℹ suites 0
ℹ pass 2
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 189.291512
exit 0
Fingerprint: no emitido por node --test

## Notes
- Punto de control segmento 9: archivos `tools/run/prompts.mjs` (prompt del revisor: todos los defectos con archivo, línea, A# y comando dentro de `descripcion`; cuatro controles por A#, D-18) y pruebas `tests/kit-run/run.mjs` (caso de tres defectos y comprobación de los controles), `tests/luna-reviewer/measure.mjs` (copia del prompt, D-20). Esquema sin cambios. `node --test tests/kit-run/run.mjs`: exit 0 (58 casos); `node --test 'tests/escalera/*.test.mjs'`: 99 pruebas, exit 0; `node tests/luna-reviewer/measure.mjs --autoprueba`: exit 0. Verificación del segmento A8: pasa. Decisiones D-19 y D-20. Antes de DONE: check (A8 no automatizable, verificado a mano), scope (sin errores; plan nuevo sin versión previa en la base) y close DONE (exit 0) registrados en `tramo-9.md`. Segmento 10 queda para otra ejecución.
- Evidencia A3 corregida en `tramo-3.md`: pruebas unitarias e integración exit 0; contador canónico del índice y tramo: 0. Sin cambios de producto; D-07. Siguiente: revisión del segmento 3.
- Punto de control segmento 3 (reanudación): se restauró en `runtime/kit-scope.mjs` la excepción para registros fuera de Scope bajo `changes/<nombre-del-plan>/`; las rutas prohibidas o excluidas siguen pasando por el clasificador y los registros de otros cambios se rechazan. `tests/kit-scope/run.mjs` agrega regresión para `runs.jsonl`, `.env` y ruta ajena. Diferencia: excepción limitada a registros ordinarios, con pruebas positivas y negativas. `node --test tests/kit-scope/*.test.mjs`: exit 0; `node tests/kit-scope/run.mjs`: 25 casos, exit 0; `node --test tests/escalera/*.test.mjs`: 6 pruebas, incluida `pasos12.test.mjs`, exit 0. Verificación del segmento A3: pasa. Pendientes canónicos: 0. Siguiente: segmento 4.
- Punto de control segmento 3: `tools/check/alcance.mjs` interpreta patrones `Scope ampliable para <clase>:` solo para las clases aprobadas; `runtime/kit-scope.mjs` avisa de coincidencias, rechaza rutas ajenas y ya no exceptúa automáticamente registros del cambio. Pruebas A3 unitarias e integración (25 casos) pasan. Recuperación relacionada: `tests/kit-run/run.mjs` autoriza en su plan sintético los registros que genera; kit run pasa sus 52 casos, incluidos D5 y A6. `node scripts/kit-verificado.mjs estado --nivel aceptacion` informa `motivo=huella_distinta` (exit 1) tras el cambio; no se relanzó `./verify`. D-07 aplicado. Contador canónico del índice: 0. Siguiente: segmento 4.
- Punto de control segmento 2: `scripts/review-plan.mjs` reconoce `type: code` con comentario; `tests/review-plan/review-plan.test.mjs` cubre ambas advertencias en plan y tramo. Verificación del segmento: exit 0, 4,49 s. Contador canónico: 0 pendientes en índice y tramo. `node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE --json`: exit 0, 4 ok, status coherente. Siguiente: segmento 3.
Punto de control segmento 1: `core/skills/plan-change/SKILL.md` agrega inventario de superficie, revisión de dependencias y campos de historia exigidos por A5; ambas plantillas incluyen `Scope ampliable:` y siguen idénticas. El verify previo falló en `tests/builder-contract.mjs` por frases faltantes en la revisión; corregido dentro del skill. Checks: builder-contract y context-size exit 0; el skill queda en 6121 bytes (≤6144). La primera medición de tamaño excedió el tope y se compactó antes de pasar. Pendientes: 17. La ejecución termina en el segmento solicitado; siguiente historia: segmento 2.
- kit run: PAUSED (scope): paso 2: escribe «Consejo (tramo 1): …» y vuelve a lanzar. Fallo: la puerta mecánica no pasó tras 2 corridas del builder: fuera de alcance: core/skills/plan-change/SKILL.md; fuera de alcance: core/skills/plan-change/references/template.md; casillas: 17 casillas pendientes (contador canónico); A2: A2 sin corrida en Evidence; A1: A1 sin corrida en Evidence; A3: A3 sin corrida en Evidence; A4: A4 sin corrida en Evidence; A5: A5 sin corrida en Evidence; A7: A7 sin corrida en Evidence; A8: A8 sin corrida en Evidence; A6: A6 sin corrida en Evidence; A9: A9 sin corrida en Evidence; A11: A11 sin corrid; revisor=gpt-6.1-terra:low.

- Diagnóstico: clase=plan; los archivos de producto figuraban solo en Files del índice, no en Scope legible; kit-close cuenta todos los TODO y A# del índice. Se externalizan tramos sin cambiar sus criterios y se enumeran las rutas ya aprobadas. Git: tres archivos del tramo 1 modificados; checks focalizados pasaron; pendiente revisión.

- Consejo (tramo 1): El alcance explícito y los archivos tramo-N separan los pendientes futuros; conserva los cambios del tramo 1, revisa A2 y registra en Evidence un bloque real con encabezado A2, comando sin acentos graves y exit 0. Ejecuta sus comprobaciones y finaliza solo el tramo 1; kit-scope puede informar plan sin versión previa como no verificable.
- kit run: revisión APPROVED tras 3 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.

- Devuelto: defecto — tramo 1 — core/skills/plan-change/SKILL.md:84, A2: conserva «Explore for 10 minutes at most» en contradicción con la sustitución por la regla de superficie aprobada; clase tarea.

- Punto de control segmento 1 (reanudación): sin cambios nuevos de producto; se mantienen `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md` y `templates/plan.md` (inventario `Superficie:`, campo opcional `Scope ampliable:`, plantillas idénticas). `rg 'Superficie:' core/skills/plan-change/SKILL.md`, `cmp templates/plan.md core/skills/plan-change/references/template.md` y `node --test tests/context-size/*.test.mjs`: exit 0; duración total 0,6 s; el último es la verificación del segmento. Contador canónico: 0 pendientes en plan.md. Próximo: segmento 2.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 1): …» y vuelve a lanzar. Fallo: la puerta mecánica no pasó tras 2 corridas del builder: status: status: in progress; el builder devolvió DONE (se espera done); revisor=gpt-6.1-terra:low.

- Consejo (tramo 1): Corrige ambos defectos: elimina de `core/skills/plan-change/SKILL.md` la línea «Explore for 10 minutes at most» y comprueba con `rg` que no aparece; conserva la regla de superficie. Tras pasar las pruebas, fija `status: done` antes de devolver DONE; registra evidencia real del cambio y de A2.
- Reanudación: línea temporal eliminada; `Superficie:` permanece, `tests/builder-contract.mjs` y la verificación del segmento pasan. Contador canónico: 0 pendientes. `status: done` tras registrar evidencia de A2 en `tramo-1.md`.
- kit run: revisión APPROVED tras 3 corrida(s) del builder; verify pasó; revisor=gpt-6.1-terra:low.

- APPROVED — tramo 1 — A2 cumplido: inventario de superficie y plantillas iguales; límites 5998 y 2003 bytes, `./verify` vigente con Fingerprint: 1c01a466c9fb; D-01, D-06.

- Punto de control segmento 2: `scripts/review-plan.mjs` exige `Superficie:` en `Exploration` para planes de código y avisa si rutas junto a A# quedan fuera de `Files`/`Scope`/`Scope ampliable:`; las pruebas cubren positivos, negativos, planes no código y herencia desde `plan.md` a un tramo. `node --test tests/review-plan/*.test.mjs`: exit 0; Fingerprint no emitido por `node --test`. Contador canónico sobre `plan.md`: 0 pendientes. Siguiente: segmento 3.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 2): …» y vuelve a lanzar. Fallo: la puerta mecánica no pasó tras 2 corridas del builder: status: status: in progress; el builder devolvió DONE (se espera done); revisor=gpt-6.1-terra:low.

- Consejo (tramo 2): Conserva las correcciones de A1 y sus pruebas; después de verificar el tramo y registrar evidencia, cambia el frontmatter del plan índice a `status: done` antes de devolver DONE. Comprueba que `kit close` no marque estado incoherente.
- kit run: PAUSED (design): escalera agotada: revisión devuelta tras 3 corridas: [{"archivo":"scripts/review-plan.mjs","linea":55,"criterio":"A1","descripcion":"La detección exige que el valor de `type` sea exactamente `code`, pero la plantilla genera `type: code   # docs if the change only touches documents`. Por ello, los planes de código creados desde la plantilla omiten ambas advertencias de A1; lo mismo ocurre con sus tramos."}]. Para otro relanzamiento la persona aprueba --paso 3; revisor=gpt-6.1-terra:low.

- Devuelto: defecto — tramo 2 — scripts/review-plan.mjs:55, A1: `type: code` con comentario de la plantilla no se reconoce y se omiten ambas advertencias; clase tarea.
- kit run: PAUSED (design): escalera agotada: revisión devuelta tras 4 corridas: [{"archivo":"scripts/review-plan.mjs","linea":37,"criterio":"A1","descripcion":"El extractor solo reconoce rutas que contienen una barra. Un A# que mencione un archivo de raíz fuera de alcance, como `models.json`, no genera la advertencia requerida."},{"archivo":"scripts/review-plan.mjs","linea":129,"criterio":"A1","descripcion":"La comprobación solo examina líneas que contienen el identificador A#. Si el criterio continúa en líneas posteriores y allí nombra un archivo fuera de alcance, no se advierte, aunque el archivo forme parte explícita; revisor=gpt-6.1-terra:low.
- kit run: paso 4: el paso 3 (nivel medium, modelo gpt-6.1-terra) no terminó: escalera agotada: revisión devuelta tras 4 corridas: [{"archivo":"scripts/review-plan.mjs","linea":37,"criterio":"A1","descripcion":"El extractor solo reconoce rutas que contienen una barra. Un A# que. Créditos del paso 3: «sin tokens medidos» (estimación). Relevo al planner (modelo gpt-6.1-terra): «sin tokens medidos» (estimación). Pregunta de relevo: ¿lo quieres? La persona responde; kit run no lo ejecuta ni corre nada más.

- Devuelto: defecto — tramo 2 — scripts/review-plan.mjs:37, A1: no detecta archivos de raíz fuera de alcance; scripts/review-plan.mjs:129, A1: omite rutas en líneas de continuación del criterio. Clase tarea.

- Relevo tramo 2: corregidas rutas raíz y continuaciones de A1; 48 pruebas y `./verify` exit 0, Fingerprint: bf369a00591c. D-01, D-06.

- APPROVED — tramo 2 — A1: avisos de superficie y alcance, incluidos archivo raíz y continuaciones; 48 pruebas y verify exit 0, Fingerprint: bf369a00591c; D-01, D-06. Paso 4 registrado.
- Pausa tramo 3: sin cambios de producto; A3 no especifica evidencia/reglas para vincular cambios con pruebas relacionadas, inventarios, envoltorios o documentación que cita texto. `decisions.md` no contiene una resolución activa para esto (D-02 no aplica). Pendiente: 1/1; siguiente: definir una regla verificable de pertenencia por clase y luego implementar en `tools/check/alcance.mjs` y `runtime/kit-scope.mjs`, cubriendo positivos y negativos con `node --test tests/kit-scope/*.test.mjs`.
- kit run: PAUSED (ambiguous): PAUSED: plan=changes/P15-core-planner-builder/plan.md; segment=3; motivo=ambiguous; hecho=0/1; siguiente=definir una regla verificable de pertenencia para pruebas, inventarios, envoltorios y documentación; no_intentado=la pertenencia no puede determinarse sin adivinar; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=decision; señal=motivo=ambiguous; qué hacer=tomar la decisión que pide el builder o el revisor, dejarla como fila en decisions.md (sin ese archivo, en el plan con decisión registrada:) y volver a correr kit run

- Diagnóstico: clase=decision; A3 necesita una regla determinista de pertenencia para clases. Propuesta concreta en `tramo-3.md`: rutas/globs explícitos aprobados por clase, aviso al coincidir, prohibiciones y exclusiones prevalecen; sin rutas no hay autorización inferida.
- kit run: PAUSED (verify): paso 2: escribe «Consejo (tramo 3): …» y vuelve a lanzar. Fallo: verify no pasó tras 2 corridas del builder: …scalera/pasos12.test.mjs:322:3 ✖ dos reintentos por infra y ninguna falla de tarea: corre una vez y no relanza (559.399743ms)   AssertionError [ERR_ASSERTION]: PAUSED: plan=changes/prueba/plan.md; segment=1; motivo=scope; hecho=1/1; siguiente=revisar la nota de kit run en el plan; no_intentado=escalera agotada: la puerta mecánica no pasó tras 3 corridas del builder: fuera de alcance: changes/prueba/runs.jsonl. Para otro relanzamiento la persona aprueba --paso 3   kit-run: builder (corr; revisor=gpt-6.1-terra:low.

- Consejo (tramo 3): `runtime/kit-scope.mjs` eliminó la excepción preexistente de `changes/<nombre>/`, por eso `tests/escalera/pasos12.test.mjs` falla al clasificar `runs.jsonl`. Restaura esa excepción para los registros del plan sin relajar exclusiones ni secretos de rutas de producto; agrega regresión y comprueba `node --test tests/escalera/*.test.mjs` y `node --test tests/kit-scope/*.test.mjs`. No repitas verify en la misma huella fallida.
- kit run: PAUSED (verify): escalera agotada: la puerta mecánica no pasó tras 3 corridas del builder: A3: A3 sin corrida en Evidence. Para otro relanzamiento la persona aprueba --paso 3; revisor=gpt-6.1-terra:low.

- La persona autorizó el paso 3 del tramo 3. Estado reconstruido antes de relanzar: `git diff --stat` con 11 archivos modificados (+218/−15) y `changes/P15-core-planner-builder/` sin seguimiento. `kit close --resultado DONE`: solo fallan A3 sin corrida en Evidence y `status`.
- Consejo (tramo 3): conserva el código y las pruebas del tramo. En `## Evidence` de `tramo-3.md`, ejecuta de nuevo `node --test tests/kit-scope/*.test.mjs` y `node tests/kit-scope/run.mjs` y registra la salida real, con una línea de encabezado `A3 — alcance ampliable` inmediatamente antes de cada `$ comando` (sin acentos graves) y su `exit N`. Antes de devolver DONE, fija `status: done` en este plan índice y comprueba con `node scripts/kit.mjs close changes/P15-core-planner-builder/plan.md --resultado DONE` que no queden errores.
- kit run: PAUSED (design): escalera agotada: revisión devuelta tras 4 corridas: [{"archivo":"core/skills/plan-change/references/template.md","linea":30,"criterio":"A3 (D-07)","descripcion":"La plantilla indica `Scope ampliable: <optional paths and the approved condition for changing them>`, pero el parser solo reconoce `Scope ampliable para <clase>:` con una clase de la lista admitida. Un plan redactado según la plantilla no autoriza esas rutas y kit-scope las rechaza. La misma instrucción aparece en templates/plan.md y en core/skills/plan-change/SKILL.md."}]; revisor=gpt-6.1-terra:low.
- kit run: paso 4: el paso 3 (nivel medium, modelo gpt-6.1-terra) no terminó: escalera agotada: revisión devuelta tras 4 corridas: [{"archivo":"core/skills/plan-change/references/template.md","linea":30,"criterio":"A3 (D-07)","descripcion":"La plantilla indica `Scope ampliable:. Créditos del paso 3: «sin tokens medidos» (estimación). Relevo al planner (modelo gpt-6.1-terra): «sin tokens medidos» (estimación). Pregunta de relevo: ¿lo quieres? La persona responde; kit run no lo ejecuta ni corre nada más.

- Devuelto: defecto — tramo 3 — core/skills/plan-change/references/template.md:29, A3: la plantilla (igual en templates/plan.md:29 y descrita en core/skills/plan-change/SKILL.md:42) indica `Scope ampliable:` sin clase, pero tools/check/alcance.mjs:19 solo reconoce `Scope ampliable para <clase>:` e ignora la otra forma (D-07); clase tarea. RETURNED; paso 3 fallido, paso 4 elegible, pendiente del sí de la persona.

- Relevo tramo 3 (paso 4, D-08): `templates/plan.md`, `core/skills/plan-change/references/template.md` y `core/skills/plan-change/SKILL.md` usan `Scope ampliable para <clase>:`; el parser no cambia. Regresión en `tests/kit-scope/alcance.test.mjs` (roja antes, verde después). Verificación del tramo y pruebas relacionadas: exit 0; skill 6127 ≤ 6144 y plantilla 2102 ≤ 3072 bytes. `./verify` cae en el paso 5 por el sandbox (`EACCES` en `.bash_profile`): pendiente fuera. Pendientes: revisión en contexto fresco y cierre del paso 4. D-07, D-08.

- `./verify` ejecutado por la persona fuera del sandbox: «verify: 38 pasos», `VERIFY OK`, Fingerprint: 544a007a5957. Desde el sandbox, `kit-verificado.mjs estado --nivel aceptacion` informa `huella_distinta` (555ad2a1746a); causa probable, no comprobada: archivos enmascarados por el sandbox. Sigue pendiente la revisión en contexto fresco.

- Devuelto: defecto — tramo 3 — tools/check/alcance.mjs:136-141, A3 (D-07): la línea `Scope ampliable ...` se consume entera, así que una exclusión escrita en ella se pierde y la ruta excluida queda autorizada. Reproducido: con «Scope ampliable para pruebas: `tests/**`. Fuera: `tests/secretas/`», `tests/secretas/x.mjs` da `ampliable` y `excluidas` queda vacío (igual con «ninguna; No tocar ...»); en la base se excluía. Clase tarea.
- Hallazgos menores (tramo 3): con viñeta (`- Scope ampliable ...`) las rutas quedan `dentro`, sin aviso; una ruta ampliable sin tocar genera «posible omisión».
- RETURNED — tramo 3 — A3: no cumplido; D-07, D-08. `./verify` externo OK (544a007a5957) no cubre este caso. Falló la revisión del relevo (paso 4): escalera agotada, estado `partial`. `git diff` revisado: sin cambios fuera de Scope salvo la excepción D-08; no se editó producto en la revisión.

- La persona pidió que el planner corrija el defecto devuelto (D-09), fuera de la escalera; los hallazgos menores no se tocan.

- Corrección tramo 3 (D-09): `tools/check/alcance.mjs` conserva las exclusiones escritas en líneas `Scope ampliable`; regresión en `tests/kit-scope/alcance.test.mjs` (roja antes, verde después). kit-scope 21 y 25, escalera 97, kit-run 52, review-plan 48: exit 0. El `./verify` externo (544a007a5957) es anterior a este cambio. Pendientes: revisión en contexto fresco y `./verify` fuera del sandbox.

- APPROVED — tramo 3 — A3: cumplido (ruta autorizada con aviso, ruta ajena rechazada, exclusiones conservadas); D-07, D-08, D-09. Revisión en contexto fresco: `node --test tests/kit-scope/*.test.mjs` 21/21; kit-scope sobre este cambio solo marca error en 11 archivos del sandbox; `git diff --check` exit 0. `./verify` ejecutado por la persona fuera del sandbox tras D-09: «verify: 38 pasos», `VERIFY OK`, Fingerprint: 0ef9c951a2ef. En el sandbox `kit-verificado.mjs estado --nivel aceptacion` da `huella_distinta` (39d9fb8dc4dd), sin archivos de producto ni del cambio posteriores a ese resultado; no se relanzó. Hallazgos menores sin corregir. Paso 4 registrado (`accion=resuelto; resuelto_por=4`). Siguiente: tramo 4.
- Punto de control segmento 4: `core/agents/builder.md` agrega la regla «Scope ampliable: edit only listed paths, noting each in *Notes*; others pause (`motivo=scope`).» y acorta su introducción para no superar el tope; `core/contracts/scope.md` la cita y `tests/contracts/coherence.test.mjs` añade su correspondencia. Diff: 3 archivos, +8/−1. Tamaño combinado builder.md + execute-plan/SKILL.md: 13500 bytes (tope ≤ 13500). `node --test tests/contracts/*.test.mjs`: exit 0. Pendientes: 0. Siguiente: segmento 5.

- Revisión tramo 4 (veredicto pendiente de `./verify`): A3 cumple en la revisión (D-07, D-09); `node --test tests/contracts/*.test.mjs` exit 0; builder-contract exit 0; context-size, compaction, permissions-contract y continuity 176/176; `git diff --check` exit 0; `kit close` 6 ok; sin errores de alcance salvo artefactos del sandbox. `kit-verificado.mjs estado --nivel rapida`: `huella_distinta` (95d0f0b06b2e); `./verify` no puede completarse en el sandbox. Menores: la regla de `builder.md` dice `Scope ampliable:` sin `para <clase>`; builder.md más execute-plan quedan en 13500 de 13500 bytes. Fuera de Scope: `kit-await` devolvió `PEGADO` (sin_avance, 39 min) en un lanzamiento que terminó en unos 2 min, y `runs.jsonl` no registró el término del subagente.

- APPROVED — tramo 4 — A3: cumplido; D-07, D-09. `./verify` ejecutado por la persona fuera del sandbox: «verify: 38 pasos», `VERIFY OK`, Fingerprint: d3123f3b8110, sin archivos de producto ni del cambio posteriores a ese resultado. Menores anotados arriba, sin corregir. Tramo 5: `review-plan` avisa por `tests/acceptance/builder-contract.test.mjs` y `tools/verify/agent-contracts.sh`; ambos están autorizados en *Scope* y el aviso es falso porque `scripts/review-plan.mjs` descarta entera la línea que contiene «No tocar» (menor del tramo 2). Siguiente: tramo 5.

- Revisión de la pausa del tramo 5: diagnóstico clase=entorno (paso 0, sin gastar corrida). Los 11 elementos que marca `kit scope` son archivos de dispositivo de 0 bytes montados por el sandbox (`stat`), no cambios. Estado reconstruido: `git diff --stat` 18 archivos (+293/−30), nuevos `core/references/builder/` y `tests/contracts/antes-de-done.test.mjs`; `git diff --check` exit 0. Además, `core/contracts/return.md` (A4) tiene tres defectos a corregir antes de aprobar: exige exit 0 aunque A4 pide «sin fallas» y `kit check` da exit 3 con criterios manuales como A11 (`:23`); manda correr desde la carpeta del plan, donde `node scripts/kit.mjs` no existe, y sin `<kit-root>` para proyectos instalados (`:16-21`); llama de solo lectura a `check`, que ejecuta comandos del plan (`:16`). Pendiente: decisión de la persona.

- La persona eligió la opción B (D-10) y relanzar el tramo 5.

- Consejo (tramo 5): conserva lo hecho. (1) D-10: en `runtime/kit-scope.mjs` omite solo entradas sin seguimiento cuyo `lstat` sea dispositivo de carácter o de bloque; un enlace a `/dev/null`, un archivo regular o un archivo seguido modificado siguen informándose. Sin root no se pueden crear dispositivos: deja que la prueba entregue el resultado de `lstat` a la función real, sin reemplazar la lógica probada. (2) En `core/contracts/return.md`: falla es exit 1 o 2, o una fila de error o `falla`; exit 3 sin esas filas no es falla y lo no verificable se anota en *Notes* con su comprobación manual por A#. Los comandos corren desde la raíz del proyecto como `node "<kit-root>/scripts/kit.mjs" …` (`<kit-root>` en `~/.flucastr-ai/raiz`). `check` usa `--segment <n>` si el plan declara `segment:`. Solo `scope` y `close` son de solo lectura; `check` ejecuta comandos del plan y puede tener efectos.
- Punto de control tramo 5 (relanzamiento, PAUSED motivo=design; status: partial): TODO 3 (D-10) y TODO 4 (return.md) hechos; `node tests/kit-scope/run.mjs` 29/29 exit 0; `node --test tests/acceptance/builder-contract.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs` 14/14 exit 0. Gate antes de DONE: check exit 3 (0 fallas), scope exit 1 (11 errores), close exit 1 (status partial). No se devuelve DONE. Causa: en este sandbox las 11 entradas raíz son archivos regulares de 0 bytes de solo lectura, no dispositivos (lstat: isFile true, isCharacterDevice false), así que D-10 no las omite. Detalle y opciones en `tramo-5.md`, *Notes*.

- Revisión de la segunda pausa del tramo 5 (clase=decision, paso 0). D-10 funciona en la sesión del planner: ahí las 11 entradas son dispositivos (`stat`: character special file; montajes de `/null`) y `kit scope` da 0 errores, exit 3 solo por «plan sin versión previa en la base». El builder informa que en su sandbox son archivos regulares de 0 bytes de solo lectura (no comprobado desde el planner); la recomendación anterior se basó solo en lo visto en esta sesión. Pruebas repetidas: contratos, builder-contract, context-size y kit-scope 35/35; `tests/kit-scope/run.mjs` 29/29; `git diff --check` exit 0; 18 archivos, +367/−34. Revisión final del tramo pendiente de la decisión. Fuera de este cambio: otros builders de Claude Code en sandbox pueden toparse con lo mismo.

- La persona eligió la opción A (D-11). Revisión tramo 5 sin relanzar (veredicto pendiente de `./verify`): en la sesión del planner, `kit check --segment 5` exit 3 (solo A4 no automatizable; comprobación manual: la verificación del segmento pasa), `kit scope` exit 3 con 0 errores (plan sin versión previa en la base), `kit close --resultado DONE` exit 0 (10 ok) con `status: done`. Pruebas: contratos, builder-contract, context-size y kit-scope 35/35; kit-scope CLI 29/29; continuity, compaction, permissions-contract, escalera, review-plan y acceptance 315/315; kit-run 52. builder.md + SKILL = 13257 ≤ 13500. 8p sigue exigiendo las cadenas, ahora en `esperas.md`, con copias negativas. D-07, D-10, D-11. Menores sin corregir: `core/contracts/return.md` dice «outside the project» donde corresponde «fuera del repo del kit» y sus comandos numerados no llevan `<kit-root>`; el plan no enumera los «cuatro defectos frecuentes solicitados», así que los eligió el builder (A# sin evidencia, estado distinto de `done`, cambios fuera de Scope, huella vieja): por confirmar con la persona.

- APPROVED — tramo 5 — A4: cumplido; D-07, D-10, D-11. `./verify` ejecutado por la persona fuera del sandbox: «verify: 38 pasos», `VERIFY OK`, Fingerprint: a57f2695312b, sin archivos de producto ni del cambio posteriores a ese resultado. Cierre registrado (`accion=resuelto`). La persona no ha confirmado la lista de «cuatro defectos frecuentes»: queda la elegida por el builder, revisable antes de la Puerta 2. Menores anotados, sin corregir. Siguiente: tramo 6.

- Devuelto: defecto — tramo 6 — runtime/kit-evidence.mjs (línea `const bloque`), A5 (seguridad): la salida se redacta (D-12) pero la línea `$ <comando>` se escribe tal cual; probado con credenciales ficticias en un plan temporal: `Authorization: Bearer …` y `token=ghp_…` pasadas como argumento quedan completas en Evidence, aunque `redactar` las reconoce. Si el shell exterior expande una variable, el secreto llega al plan que se confirma en Git. Clase tarea; RETURNED; paso 1.

- Estado antes de relanzar: árbol con los cambios de los tramos 1–6 (ver `git status`); README.md igual que HEAD; pruebas relacionadas 89/89. Menores del tramo 6, no se devuelven: `tests/kit-evidence/` no está en `./verify`; el corte de 600 s (D-13) puede quedar corto para `./verify`; `scripts/kit evidence` no lleva `<kit-root>`.
- Devuelto corregido — tramo 6 (A5): redacción de la cabecera, la línea «$», el error y el uso en `runtime/kit-evidence.mjs`, con regresión en `tests/kit-evidence/evidencia.test.mjs`. Sin cambios fuera de Scope. Siguiente: revisión del planner del tramo 6.

- Revisión del relanzamiento del tramo 6 (veredicto pendiente de `./verify`): el defecto devuelto está corregido; sonda con credenciales ficticias en cabecera, argumentos, salida y error de arranque: 0 apariciones en el plan temporal, comando ordinario literal. A5 cumple en la revisión (D-03, D-12, D-13). Pruebas relacionadas 256/256; en la sesión del planner `kit check --segment 6` sin fallas, `kit scope` 0 errores (D-10, D-11), `kit close` 12 ok; `git diff --check` exit 0; builder.md + SKILL = 13379 ≤ 13500. Pendiente de la persona: añadir `tests/kit-evidence/` a `./verify`.

- APPROVED — tramo 6 — A5: cumplido; D-03, D-11, D-12, D-13. `./verify` ejecutado por la persona fuera del sandbox: «verify: 38 pasos», `VERIFY OK`, Fingerprint: 471c8d85dd7f, sin archivos de producto ni del cambio posteriores a ese resultado. Cierre registrado (`accion=resuelto; resuelto_por=1`). La persona corrió `./verify` sin pedir sumar `tests/kit-evidence/`: sigue fuera, revisable en el tramo 11 o antes. Menores anotados, sin corregir. Siguiente: tramo 7.

- Revisión de la pausa del tramo 7. Clase registrada por la herramienta: tarea, paso 1; causa real: dos defectos que no se arreglan repitiendo el encargo. (1) Plan: el Check del TODO 3 usa `rg`, que aquí es una función del shell y no un binario (`spawnSync` da ENOENT). (2) Tramo 6, A5, no detectado en mi revisión: `runtime/kit-evidence.mjs` (`citar`) solo pone comillas si hay espacios, así que `'Pi|verific'` queda sin comillas; probado en un plan temporal: `grep` sale 0 y `kit close` responde «paso marcado sin evidencia». Por eso las opciones 1 y 2 del builder tampoco cerrarían. Además, en `core/references/planner/paused-and-interrupted.md` (sección Pi) el texto permanente habla de «this change» y de un binario instalado en el sandbox. D-14: las cinco preguntas las fijó el builder; por confirmar. Pendiente: decisión de la persona.

- La persona aprobó la corrección (D-15) y relanzar el tramo 7.

- Consejo (tramo 7): conserva lo hecho. Registra la evidencia con `kit evidence`; la línea `$` debe quedar reejecutable y coincidir con el Check del plan cuando este entrecomilla metacaracteres (`'Pi|verific'`), sin romper los checks con globs sin comillas ni la redacción de secretos. Prueba el cierre real, no solo el texto. La sección Pi debe leerse bien dentro de cualquier proyecto.

- La pausa `motivo=scope` del relanzamiento la resuelve D-11: en la sesión del planner `kit scope` da error 0 (aviso 4, archivos del tramo 8). Pruebas repetidas: escalera 99/99, kit-evidence 13/13, contracts, context-size, kit y builder-contract en exit 0.
- Devuelto: defecto — tramo 7 — `runtime/kit-evidence.mjs:104`, A5/A7: se redacta después de poner comillas; el valor separado de `--password` o `--token` queda literal en el plan si lleva metacaracteres o espacios (con `;` o `$`, probado con valores falsos; sin comillas `redactar` sí lo oculta). Con espacios ya ocurría desde el tramo 6 y no lo detecté.
- Consejo (tramo 7): redacta antes de citar, de modo que `redactar` vea cada par opción-valor sin comillas, y cita después; un valor oculto nunca vuelve a aparecer. Los comandos sin secretos siguen literales y `kit close` los acepta. Prueba por el comando real `--password` y `--token` con valores falsos que lleven espacio, `;`, `$` y comillas. D-11: las 11 filas de la raíz no son motivo de pausa; anótalas y termina `DONE` si no hay otro error.

- Revisión del tramo 7 tras el relanzamiento 2: la devolución quedó corregida (57 formas con valores falsos; 53 ocultas). Las 4 restantes (`--client-secret`, `--access-token`, contraseña en JSON, `Authorization: token x`) son límites de `redactar`, que también las deja sin comillas: no los introduce este tramo; quedan para la Puerta 2. Escalera 99/99, kit-evidence 14/14, contracts, context-size, kit y builder-contract exit 0; scope error 0; close DONE exit 0. Falta `./verify` externo.

- Tramo 7 APPROVED (A7; D-15, D-16): `./verify` externo OK, Fingerprint: 52540c2e5612, sin archivos posteriores al registro; escalera cerrada con `resuelto_por=2`.

- Devuelto: verify — tramo 8 — `tests/escalera/pasos12.test.mjs:242` y `tests/escalera/pasos34.test.mjs:235-349`, A7: `node --test tests/escalera/*.test.mjs` sale 1 (90 pasan, 9 fallan) porque sus planes de prueba no traen el diagnóstico; el paso 13 de `./verify` caería. El builder corrió solo `cli` y `reglas`. Menor, para el tramo 11: `docs/kit-run.md:74` no menciona el diagnóstico.

- Tramo 8 relanzado tras la devolución: fixtures de `pasos12` y `pasos34` con la línea de diagnóstico (sin aserciones tocadas). `node --test 'tests/escalera/*.test.mjs'` 99/99; `tests/kit-run/run.mjs` 57 casos; gate A4 (check, scope, close DONE) sin errores. Detalle y Fingerprint `1620ef5ff7ad` en `tramo-8.md`. Pendiente: revisión del planner (`docs/kit-run.md:74` sigue sin el diagnóstico, menor del tramo 11).

- Revisión del tramo 8 tras el relanzamiento: solo se agregó la línea de diagnóstico en los planes de prueba de `pasos12` y `pasos34`, sin tocar aserciones. Escalera 99/99, kit-run 57 casos y las demás suites repetidas en exit 0; scope error 0; close DONE exit 0. Falta `./verify` externo.

- Tramo 8 APPROVED (A7; D-17): `./verify` externo OK, Fingerprint: 9f2322ef2ead, sin archivos posteriores al registro; escalera cerrada con `resuelto_por=1`.

- Revisión del tramo 9 sin devolución (A8; D-18, D-19, D-20): el prompt pide todos los defectos y los cuatro controles sin cambiar el esquema. Repetidas: kit-run 58, escalera 99/99, autoprueba de luna y suites focalizadas en exit 0; scope error 0; close DONE exit 0. Falta `./verify` externo.

- Tramo 9 APPROVED (A8; D-18 a D-20): `./verify` externo OK, Fingerprint: 79051c5e104c, sin archivos posteriores al registro; cerrado con `resuelto_por=0`.

- Revisión del tramo 10: runs-report, kit-run, escalera y suites focalizadas en exit 0; `kit report` muestra «Primera señal»; cifras de `contar.mjs` iguales a la Exploration. `kit scope` da 1 error: `changes/kit-run/runs.jsonl`, sin seguimiento, escrito al terminar el builder (04:54:28Z) con un registro `INVALIDO` atribuido a otro plan; no es edición del builder. Menores para la Puerta 2: (a) `kit-escalera` escribe `motivo_relanzamiento="motivo=verify"` (ya en HEAD) y el informe rechaza esas líneas, así que el seguimiento A11 omitiría fallas del flujo por subagente; (b) `contar.mjs` calcula la raíz por posición y dejará de correr al mover el cambio a `changes/done/`. Falta resolver el archivo y `./verify` externo.

- La persona aprobó borrar `changes/kit-run/runs.jsonl` (sin seguimiento, una línea); `kit scope` quedó con error 0. Falta `./verify` externo.

- Tramo 10 APPROVED (A6, A9; A11 documentado, su comparación queda para tres tramos futuros): `./verify` corrido por la persona, VERIFY OK, Fingerprint: e890648abe3f, sin archivos posteriores al registro. El resumen dijo 36 pasos y `pruebas/.temporales/verify.log` tiene los 38 encabezados y `VERIFY OK`; causa de la diferencia no determinada.

- Tramo 11 preparado (D-22), pendiente de aprobación. Avisos de `review-plan` explicados: las rutas de pruebas y de `changes/` las autoriza el Scope global; A9 y A6 van juntos como una historia de medición, aunque toquen archivos distintos.

- La persona aprobó el tramo 11.

- Revisión del tramo 11 sin devolución (A9, A6; D-22, D-23): escalera 101/101, runs-report, kit-run, observability y suites focalizadas en exit 0; `kit report` ya no rechaza líneas por `motivo_relanzamiento` (quedan 26 de terminaciones, fuera de alcance); `contar.mjs` mantiene las cifras. Volvió a aparecer `changes/kit-run/runs.jsonl` (registro `INVALIDO` escrito al terminar el builder, 05:15:07Z), único error de `kit scope`. Falta `./verify` externo.

- Tramo 11 APPROVED (A9, A6; D-22, D-23): la persona borró `changes/kit-run/runs.jsonl` y corrió `./verify`: 38 pasos, VERIFY OK, Fingerprint: ec1e344fb652, sin archivos posteriores al registro; scope error 0. Topes medidos: planner 8106/8192, AGENTS 6105/6144, builder+execute-plan 13379/13500, plan-change 6127/6144, plantilla 2102/3072. Pendiente: la persona confirma que el planner haga el tramo 12 y el cierre.
- Tramo 12 hecho por el planner («cierra» de la persona). `./verify` externo OK (ec1e344fb652); dentro del sandbox la huella sale distinta y no hay archivos posteriores al registro fuera de `changes/`. Cambio aprobado y archivado en `changes/done/`; `AGENTS.md` no necesitaba cambios. Tras archivar se corrige una ruta en `docs/como-funciona.md` (cambio pequeño, posterior a ese `./verify`). A11 sigue pendiente.
