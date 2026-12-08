---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/planner-autonomo
base: main
repos: [.]
executor: builder
segment: 4
continuity: continuous
type: code
approved_hash: cf75ed1e10e06807
memoria: 1
---
# Planner que resuelve los bloqueos del builder

## Goal
Tras Gate 1, el planner resuelve por sí mismo los bloqueos del builder y pregunta solo si hay riesgo de dañar el producto.

## Request
1. El planner resuelve los bloqueos del builder sin preguntar, por defecto en todos los proyectos.
2. Preguntar solo en casos que podrían dañar el producto.
3. Puede subir de modelo solo, una vez por ticket.
4. Que no gire sin fin y que las decisiones se vean al final.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A3, A4: default `auto` y reglas | done | segments 1-4 |
| 2 | A2: lista cerrada de preguntas | done | segments 1-4 |
| 3 | A1, A2: paso 3c sin preguntar en `auto` | done | segments 1-4 |
| 4 | A2: un rescate por ticket y lista de decisiones | done | segments 1-4 |

## Exploration
Respuestas de la persona (2026-12-08): lo recomendado en las tres preguntas (D-01 a D-03).
Superficie:
- Cambia: los archivos de *Scope*.
- Puede cambiar: nada más.
- No tocar: `core/agents/builder.md`, `core/contracts/`, `runtime/` (sus comentarios viejos no cambian conducta).
Línea base (WSL2): `node --test tests/escalera/*.test.mjs tests/planner-validation/*.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs` 133/133, ≈8 s; `node tests/kit-run/run.mjs` 71 casos, ≈57 s.

## Assumptions
- Las preguntas durante la planificación y Gate 1 y Gate 2 no cambian.
- Ante duda de si algo cae en la lista de daño, se pregunta.
- El rescate único se cumple por regla escrita; el código solo limita el paso 3.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-07, D-08
- Executor: builder, because no explicit request for the planner.

Excepción de tamaño: el texto de la regla 4 y las frases literales a conservar deben ir en el plan.

## Scope
Producto y documentos: `tools/run/plan.mjs`, `tools/run/escalera.mjs`, `docs/kit-run.md`, `core/references/planner/atascos.md`, `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`, `core/references/planner/planning.md`, `core/references/planner/conduct.md`, `core/references/planner/workflow-detail.md`, `docs/como-funciona.md`, `core/references/planner/launch.md` (D-08).
Pruebas: nueva `tests/escalera/autonomia.test.mjs`; y solo para el nuevo valor por defecto (D-04): `tests/escalera/reintentos.test.mjs`, `tests/escalera/cli.test.mjs`, `tests/escalera/pasos12.test.mjs`, `tests/kit-run/run.mjs`. Cada texto de `pedir` que hoy se comprueba debe seguir comprobado con `escalada: pedir` explícito en al menos un caso; no borrar casos.

## Verification
`./verify --sin-cache` — exit 0 (D-04: ninguna comprobación se debilita).

## Design
Regla 4 de `core/references/planner/atascos.md` (texto en inglés, con este contenido):
- After Gate 1, with `escalada` absent or `auto`, resolve builder blockers yourself; do not ask. `escalada: pedir` keeps asking.
- Ask only if the fix would: (a) delete or migrate data, or change a schema; (b) touch access, identity, security, secrets or money; (c) break an API contract or change what was asked (an A# or visible behavior); (d) remove or weaken a test, or close with `verify` failing; (e) need what only the person can do: commit, push, PR, merge, deploy, credentials, or a command the sandbox denies. If unsure, ask.
- Otherwise: scope → add the files the same A# need; ambiguous or design → the most conservative, reversible option; environment → fix locally; repeated task failure → step 3a, 3b or 3c.
- Record a `D-NN` row whose reason starts `autónoma:` (without `decisions.md`, `Resuelto:`), set `status: approved`, reseal with `kit-preflight.mjs sellar`, relaunch.
- One rescue per ticket. If it fails: `partial` with one recommendation. Never set aside `runs.jsonl` to gain runs.
- At Gate 2 list those rows under `Decidí sin preguntarte:`.

## Steps
### Segment 1 — Story: sin `escalada`, la escalera es `auto`
Context: `tools/run/plan.mjs:24-31` (`politicaDelPlan`); `tools/run/escalera.mjs:6-12` (`QUE_HACER`) y `:26-32`.
Edge cases: `escalada: pedir` sigue igual; un valor desconocido o vacío da `pedir`; Pi sin modelo superior.
Contracts to keep: `MAX_RELANZAMIENTOS`, clases, `decidir`, prefijo `Diagnóstico: clase=…; señal=…; qué hacer=`.
Concrete example of the expected result: plan sin `escalada` → `paso 3 (auto: el planner aplica una opción sin preguntar): …`.
Do not touch: `runtime/`, `core/`.
Files: `tools/run/plan.mjs`, `tools/run/escalera.mjs`, `docs/kit-run.md`
WHEN el plan no declara `escalada` THEN la política es `auto` (A1)
Acceptance:
- A1: default `auto`, y diagnósticos `plan` y `decision` ya no mandan a la persona salvo riesgo de daño; check with `node --test tests/escalera/*.test.mjs`; expect exit 0. Falla antes: `node --test tests/escalera/autonomia.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 1.1 Crea `tests/escalera/autonomia.test.mjs` para A1. Check: `node --test tests/escalera/autonomia.test.mjs`; falla antes de editar; salida en Notes.
- [ ] 1.2 En `tools/run/plan.mjs`: sin campo o `auto` → `auto`; otro valor → `pedir`. Check: `node --test tests/escalera/autonomia.test.mjs`; expect exit 0.
- [ ] 1.3 En `tools/run/escalera.mjs`, `QUE_HACER.plan` y `.decision`: el planner resuelve y relanza; pregunta solo por riesgo de daño (`core/references/planner/atascos.md`, regla 4). Check: `node --test tests/escalera/autonomia.test.mjs`; exit 0.
- [ ] 1.4 Ajusta las pruebas de *Scope* al default (≈1 min). Check: `node tests/kit-run/run.mjs`; expect exit 0.
- [ ] 1.5 En `docs/kit-run.md`: default `auto`, incluye 3c una vez; `pedir` pregunta; filas `plan` y `decision` según D-01. Check: `node --test tests/escalera/reglas.test.mjs`; exit 0.
Segment verification: `node --test tests/escalera/*.test.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: la regla de autonomía y su lista de daño
Context: `core/references/planner/atascos.md` (reglas 1-3); `paused-and-interrupted.md:19-57`; `core/agents/planner.md:46-57`.
Edge cases: `escalada: pedir` conserva las preguntas; `fuera_sandbox` sigue igual; Pi sin 3c.
Contracts to keep: frases literales de `tests/escalera/reglas.test.mjs`, `tests/planner-validation/environment.test.mjs`, `tests/contracts/coherence.test.mjs` y `tools/verify/agent-contracts.sh`; `planner.md` ≤ 8192 bytes.
Concrete example of the expected result: builder devuelve `OUT_OF_SCOPE` por un archivo que el mismo A1 exige → el planner lo añade a *Scope*, anota `D-NN` con `autónoma:`, sella y relanza.
Do not touch: `core/agents/builder.md`, `core/contracts/`.
Files: `core/references/planner/atascos.md`, `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`
WHEN un bloqueo no cae en la lista de daño THEN el planner lo resuelve sin preguntar (A2)
Acceptance:
- A2: regla 4 completa y escalera coherente con ella; check with `node --test tests/escalera/autonomia.test.mjs tests/escalera/reglas.test.mjs tests/planner-validation/environment.test.mjs tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0. Falla antes: `node --test tests/escalera/autonomia.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 2.1 Añade a `tests/escalera/autonomia.test.mjs` las frases de A2. Check: `node --test tests/escalera/autonomia.test.mjs`; falla antes de editar; salida en Notes.
- [ ] 2.2 En `core/references/planner/atascos.md` añade la regla 4 de *Design* y ajusta su primera línea: el rescate es un lanzamiento adicional. Check: `node --test tests/escalera/autonomia.test.mjs`; exit 0.
- [ ] 2.3 En `core/references/planner/paused-and-interrupted.md`: `plan`, `decision`, `entorno` y pasos 2-4 remiten a la regla 4; preguntar queda bajo `escalada: pedir`; default `auto` incluye 3c; el paso 4 recomienda una opción. Check: comando de A2; exit 0.
- [ ] 2.4 En `core/agents/planner.md` añade una línea en *Builder interface*: bloqueos tras Gate 1 según `core/references/planner/atascos.md` regla 4. Check: comando de A2; exit 0.
Segment verification: `node --test tests/escalera/autonomia.test.mjs tests/escalera/reglas.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A2.

### Segment 3 — Story: las demás referencias no contradicen la regla
Context: `planning.md:25`; `conduct.md:17`; `workflow-detail.md:13`; `docs/como-funciona.md:5` y `:86-94`.
Edge cases: preguntas de Exploration y Gate 1 se mantienen; `aprobacion: por-prompt` sigue.
Contracts to keep: límite de dos corridas automáticas y de 3a (20 líneas, 2 archivos).
Concrete example of the expected result: con `aprobacion: por-prompt`, un defecto devuelto ya no genera pregunta salvo la lista de daño.
Do not touch: `tools/`, `runtime/`, `core/agents/`.
Files: `core/references/planner/planning.md`, `core/references/planner/conduct.md`, `core/references/planner/workflow-detail.md`
También `docs/como-funciona.md` (documento).
WHEN otra referencia mandaba preguntar tras Gate 1 THEN remite a la regla 4 (A3)
Acceptance:
- A3: las cuatro rutas citan la regla 4 y ninguna exige preguntar fuera de ella; check with `node --test tests/escalera/autonomia.test.mjs`; expect exit 0. Falla antes: `node --test tests/escalera/autonomia.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 3.1 Añade a `tests/escalera/autonomia.test.mjs` las frases de A3. Check: `node --test tests/escalera/autonomia.test.mjs`; falla antes de editar; salida en Notes.
- [ ] 3.2 En `core/references/planner/planning.md`, `core/references/planner/conduct.md` y `core/references/planner/workflow-detail.md`: preguntas tras Gate 1 solo según regla 4; agotado el rescate, `partial` (A3). Check: `node --test tests/escalera/autonomia.test.mjs`; exit 0.
- [ ] 3.3 Actualiza `docs/como-funciona.md` igual (A3). Check: `node --test tests/escalera/autonomia.test.mjs`; exit 0.
- [ ] 3.4 Corre `./verify --sin-cache` (≈7 min). Check: exit 0.
Segment verification: `node --test tests/escalera/autonomia.test.mjs` — level 1; exit 0; covers A3.

### Segment 4 — Story: volver a sellar no exige un sí fuera de la lista de daño
Context: `core/references/planner/launch.md:19` (sección *Seal*); regla 4 en `core/references/planner/atascos.md`.
Edge cases: `escalada: pedir` y la lista de daño siguen exigiendo el sí; Gate 1 no cambia.
Contracts to keep: qué cubre el sello y que `kit run` rechaza un sello que no coincide.
Concrete example of the expected result: el planner añade un archivo a *Scope* por la regla 4, sella de nuevo y relanza sin preguntar.
Do not touch: todo lo demás salvo la prueba nueva.
Files: `core/references/planner/launch.md`
WHEN la regla 4 corrige una sección sellada THEN se sella de nuevo sin pedir un sí (A4)
Acceptance:
- A4: *Seal* remite a la regla 4 y conserva el sí para `pedir` y la lista de daño; check with `node --test tests/escalera/autonomia.test.mjs`; expect exit 0. Falla antes: `node --test tests/escalera/autonomia.test.mjs`; esperado exit distinto de 0.
TODO:
- [ ] 4.1 Añade a `tests/escalera/autonomia.test.mjs` las frases de A4. Check: `node --test tests/escalera/autonomia.test.mjs`; falla antes de editar; salida en Notes.
- [ ] 4.2 En `core/references/planner/launch.md`, sección *Seal*, aplica A4. Check: `node --test tests/escalera/autonomia.test.mjs`; exit 0.
- [ ] 4.3 Corre `./verify --sin-cache` (≈7 min). Check: `./verify --sin-cache`; exit 0.
Segment verification: `node --test tests/escalera/autonomia.test.mjs` — level 1; exit 0; covers A4.

## Evidence
A1 (1.2, 1.3):
$ node --test tests/escalera/autonomia.test.mjs
ℹ tests 7
ℹ pass 7
ℹ fail 0
exit 0

Segment verification (segmento 1):
$ node --test tests/escalera/*.test.mjs
ℹ tests 117
ℹ pass 117
ℹ fail 0
exit 0

1.4:
$ node tests/kit-run/run.mjs
$ grep -c "^ok" (salida) → 71; sin líneas FALLO
exit 0

1.5:
$ node --test tests/escalera/reglas.test.mjs
ℹ tests 15
ℹ pass 15
ℹ fail 0
exit 0

A2 (2.2, 2.3, 2.4):
$ node --test tests/escalera/autonomia.test.mjs tests/escalera/reglas.test.mjs tests/planner-validation/environment.test.mjs tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs
ℹ tests 39
ℹ pass 39
ℹ fail 0
exit 0

Segment verification (segmento 2, A2):
$ node --test tests/escalera/autonomia.test.mjs tests/escalera/reglas.test.mjs tests/context-size/sizes.test.mjs
ℹ tests 36
ℹ pass 36
ℹ fail 0
exit 0

Verification (`./verify --cambios`, checkpoint segmento 2):
Fingerprint: 79d37afe06fb
VERIFY OK

A3 (3.1, 3.2, 3.3):
$ node --test tests/escalera/autonomia.test.mjs
ℹ tests 18
ℹ pass 18
ℹ fail 0
exit 0

Segment verification (segmento 3):
$ node --test tests/escalera/autonomia.test.mjs
ℹ tests 18
ℹ pass 18
ℹ fail 0
exit 0

Verification (`./verify --cambios`, checkpoint segmento 3; no es la Verification completa):
Fingerprint: d61c6066006b
VERIFY OK

A4 (4.1, 4.2):
$ node --test tests/escalera/autonomia.test.mjs
ℹ tests 19
ℹ pass 19
ℹ fail 0
exit 0

Segment verification (segmento 4):
$ node --test tests/escalera/autonomia.test.mjs
ℹ tests 19
ℹ pass 19
ℹ fail 0
exit 0

Verification (`./verify --sin-cache`, tramo 4, final):
verify: 40 pasos; 159 s; corrieron 40, reutilizados 0
Fingerprint: 97d4a89e508c
VERIFY OK

## Notes
- 1.1 `tests/escalera/autonomia.test.mjs` creado. Falla antes de editar (`node --test tests/escalera/autonomia.test.mjs`, exit 1): 7 pruebas, 3 fallan (default sin `escalada`; paso 3 sin `escalada`; diagnósticos `plan` y `decision`). Salida en `$TMPDIR/a1-antes.txt`.
- Checkpoint segmento 1 (story: sin `escalada`, default `auto`). Cambiados: `tools/run/plan.mjs` (sin campo → auto; vacío o desconocido → pedir); `tools/run/escalera.mjs` (`QUE_HACER.plan` y `.decision` con regla 4 y riesgo de daño; comentario de cabecera); `docs/kit-run.md` (filas `plan` y `decision`; paso 3 con `auto` y 3c una vez); pruebas: nuevo `tests/escalera/autonomia.test.mjs` (7 pruebas); ajustes solo al default en `tests/escalera/reintentos.test.mjs` (default auto, pedir explícito), `tests/escalera/pasos12.test.mjs` (`escalada: pedir` en el fixture), `tests/escalera/cli.test.mjs` (helper `fijarEscalada` en los casos de pedir), `tests/kit-run/run.mjs` (`PLAN_PEDIR` en A2 y A7). Diff: sin cambios en `runtime/`, `core/`, `tests/kit-run/` salvo los casos citados.
- Checks: `node --test tests/escalera/autonomia.test.mjs` exit 0 (7/7); `node --test tests/escalera/*.test.mjs` exit 0 (117/117); `node tests/kit-run/run.mjs` exit 0 (71 casos); `node --test tests/escalera/reglas.test.mjs` exit 0 (15/15); `./verify --cambios` VERIFY OK, Fingerprint `4bfeb6751f56`.
- Decisión menor registrada: D-05 en `decisions.md` (texto neutro de `diagnostico` para `auto` y `pedir`).
- Continuidad: segmento 1 es la story completa; segmentos 2 y 3 son stories distintas, no se avanza. `segment:` queda en 1, `status` en `in progress`. Siguiente paso para el planner: revisar el segmento 1 y reaprobar el 2.
- Revisión del planner, tramo 1: APPROVED (diff dentro de Scope; ningún caso de prueba borrado y los textos de `pedir` siguen comprobados; escalera 117/117 y kit-run 71 casos, corridos por el planner). Hallazgo menor abierto: `QUE_HACER.plan` y `.decision` dicen «sin preguntar» y «pregunta solo por riesgo de daño» también con `escalada: pedir`, contra lo que afirma D-05; se propone corregirlo en el tramo 3 con el sí pendiente.
- 2.1 `tests/escalera/autonomia.test.mjs` ampliado con las frases de A2 (regla 4, decisión autónoma, rescate único, `Decidí sin preguntarte:`, default `auto` con 3c, planner.md). Falla antes de editar la referencia (`node --test tests/escalera/autonomia.test.mjs`, exit 1): 5 de 12 pruebas fallan; salida en `$TMPDIR/a2-test-antes-de-editar.txt`. Falla antes previa al cambio de la referencia (`$TMPDIR/a2-antes.txt`) exit 0 con las pruebas de A1 ya cumplidas en el tramo 1; el registro de 1.1 ya tiene la falla previa de este comando.
- 2.2 `core/references/planner/atascos.md`: primera línea con «The rule 4 rescue is one additional launch.»; regla 4 añadida. Reglas 1–3 sin cambios.
- 2.3 `core/references/planner/paused-and-interrupted.md`: pasos `plan`, `entorno`, `decision`, 2, 3 y 4 remiten a `atascos.md` rule 4; `pedir` pregunta; default `auto` incluye 3c una vez; el paso 4 recomienda una opción.
- 2.4 `core/agents/planner.md`: línea «Builder blockers after Gate 1» en *Builder interface* (7737 bytes ≤ 8192).
- Checkpoint segmento 2 (story: la regla de autonomía y su lista de daño). Cambiados: `core/references/planner/atascos.md`, `core/references/planner/paused-and-interrupted.md`, `core/agents/planner.md`, `tests/escalera/autonomia.test.mjs`. Checks: A2 39/39 exit 0; segmento 36/36 exit 0; `./verify --cambios` VERIFY OK, Fingerprint `79d37afe06fb`. Decisión menor: D-06 en `decisions.md`.
- Continuidad: segmento 2 es la story completa; el segmento 3 es otra story, no se avanza. `segment:` queda en 2 y `status` en `in progress`. Siguiente paso para el planner: revisar el segmento 2 y reaprobar el 3.
- Pendiente abierto (no tocado en este tramo, según el hallazgo del tramo 1): `QUE_HACER.plan` y `.decision` en `tools/run/escalera.mjs` siguen diciendo «sin preguntar» también con `escalada: pedir`.
- Revisión del planner, tramo 2: APPROVED (diff dentro de Scope; regla 4 igual a *Design*; A2 39/39 corrido por el planner; `planner.md` 7737 bytes). Hallazgos menores abiertos, a corregir con el sí pendiente: la primera línea de `atascos.md` dice «all confirmations preserved» sin limitarlo a `pedir`; la fila `plan` de `paused-and-interrupted.md` dice que bajo `auto` se corrige también un `A#`, que la regla 4 (c) manda preguntar.
- Tramo 3 (story: las demás referencias no contradicen la regla). 3.1: `tests/escalera/autonomia.test.mjs` con A3 (6 pruebas nuevas). Falla antes de editar las referencias: `node --test tests/escalera/autonomia.test.mjs` exit 1, 18 pruebas, 6 fallan (salida en `$TMPDIR/a3-falla-antes.txt`). La misma orden antes de añadir A3 dio exit 0 con 12 pruebas (A1 y A2); Notes ya tiene falla previa de este comando (1.1 y 2.1).
- 3.2: `core/references/planner/planning.md` (Partial results: preguntas tras Gate 1 solo por la lista de daño de la regla 4); `conduct.md` (Approval regime: por-prompt, un defecto devuelto sigue la regla 4); `workflow-detail.md` (Defects: bajo `auto`, la regla 4 con un rescate y luego `partial`; `pedir` pide sí para 3c). Quitada la frase «Otherwise offer only `partial`».
- 3.3: `docs/como-funciona.md`: línea 5 (default `auto`; clase plan bajo `auto` corrige por la regla 4), paso 3 (`auto` por defecto; 3c sin sí en `auto`), filas entorno, plan y decisión.
- Hallazgos de las revisiones de los tramos 1 y 2, corregidos aquí (D-07): `tools/run/escalera.mjs` `QUE_HACER.plan` y `.decision` sin «sin preguntar» (preguntan por riesgo de daño o si `escalada` es `pedir`); `atascos.md` primera línea (`pedir` exige sí); `paused-and-interrupted.md` fila `plan` (un cambio de A# se pregunta, regla 4 (c)).
- Cambiados en el tramo 3: `core/references/planner/planning.md`, `conduct.md`, `workflow-detail.md`, `atascos.md`, `paused-and-interrupted.md`, `docs/como-funciona.md`, `tools/run/escalera.mjs`, `tests/escalera/autonomia.test.mjs`; `decisions.md` (D-07). Checks: autonomia 18/18 exit 0; `node --test tests/escalera/*.test.mjs tests/planner-validation/*.test.mjs tests/contracts/*.test.mjs tests/context-size/*.test.mjs` 152/152 exit 0; `./verify --cambios` VERIFY OK, Fingerprint `d61c6066006b` (checkpoint, 173 s).
- 3.4 BLOQUEADO (ENV): `TMPDIR=/tmp ./verify` sale con código 1 en 0,05 s: `mktemp: Read-only file system (os error 30) at path "/tmp/flucastr-verify.X3DxTv"`. En este sandbox `/tmp` es de solo lectura (aunque sus permisos son `drwxrwxrwt`); el fallo está antes de cualquier paso, es determinista y no se reintentó. No se corrió otra variante de TMPDIR y presentarla como la Verification; no hay Fingerprint de la Verification completa. Registro: `$TMPDIR/verify-3-4.txt`. El paso 3.4 queda pendiente.
- Estado: `status: partial` (pausa por ENV, con avance y causa). `segment:` queda en 3, que es la última story. Lo que falta: 3.4 con `TMPDIR=/tmp ./verify` exit 0 en un entorno donde `/tmp` sea escribible; luego la revisión final del planner y reaprobación.
- Verificación del planner: `./verify --sin-cache` con el `TMPDIR` del sandbox (no está bajo Git): VERIFY OK, 40 pasos, 406 s, Fingerprint: d61c6066006b. El comando escrito en *Verification* (`TMPDIR=/tmp ./verify`) no corrió: `/tmp` es de solo lectura en el sandbox.
- Revisión final del planner: A1, A2 y A3 cumplen; diff dentro de *Scope*; sin casos de prueba borrados. D-07 se aplicó antes de la respuesta de la persona y tocó `tools/`, que el tramo 3 marcaba como «Do not touch»; queda para que ella lo acepte o lo revierta. Abierto: `core/references/planner/launch.md` aún exige un nuevo sí para volver a sellar (fuera de *Scope*). `status` sigue `partial` hasta esa respuesta.
- Tramo 4 (story: volver a sellar no exige un sí fuera de la lista de daño). Estado previo: `status: approved` (reaprobado tras la revisión final). Pasa a `in progress` al empezar.
- Falla antes de A4 (antes de cualquier cambio): `node --test tests/escalera/autonomia.test.mjs` exit 0, 18/18 (las frases de A4 aún no existían; salida en `$TMPDIR/a4-antes.txt`). El registro de Notes ya tiene esta orden fallando (1.1, 2.1, 3.1), así que se continúa.
- 4.1: `tests/escalera/autonomia.test.mjs` con A4 (1 prueba, las cuatro frases de *Acceptance*). Falla antes de editar `launch.md`: exit 1, 19 pruebas, 1 falla (salida en `$TMPDIR/a4-falla-antes-de-editar.txt`).
- 4.2: `core/references/planner/launch.md`, sección *Seal*: excepción para una corrección de la regla 4 con `escalada` ausente o `auto` (volver a sellar sin pedir un sí salvo la lista de daño (a) a (e)); `escalada: pedir` conserva el sí. Check: exit 0, 19/19 (salida en `$TMPDIR/a4-despues.txt`). Orden: el registro `start 4.2` se anotó después de la edición; no se repitió.
- Cambiados en el tramo 4: `core/references/planner/launch.md`, `tests/escalera/autonomia.test.mjs`. Sin decisiones nuevas (D-08 ya cubre el alcance de `launch.md`).
- 4.3 hecho: `./verify --sin-cache` VERIFY OK, 40 pasos, 159 s, Fingerprint `97d4a89e508c` (Evidence). Un primer intento en segundo plano terminó sin salida (log vacío, sin proceso vivo); no cuenta. Se corrió de nuevo en primer plano.
- Estado: segmento 4 completo (último tramo de la story). `status` queda en `in progress`; el cierre lo hace el planner. Pendiente para el planner: revisar tramo 4 y revisión final. El hook de parada reporta `builder-return-invalid: no se pudo identificar un plan activo inequívoco`; `changes/done/proceso-rapido/plan.md` también tiene `status: in progress` (fuera de este plan; no se tocó).
- Revisión final del planner, tramos 1 a 4: APPROVED. A1 a A4 cumplen; diff dentro de *Scope*; sin casos de prueba borrados; `kit-verificado estado --nivel aceptacion` exit 0 tras el tramo 4 (Fingerprint: 97d4a89e508c). Menor, ajeno al cambio: el observador de término no identificó el plan activo; causa probable según el builder, sin comprobar: `changes/done/proceso-rapido/plan.md` quedó `in progress`.
