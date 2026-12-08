---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/modo-ticket
base: main
repos: [.]
executor: builder
segment: 2
continuity: continuous
type: code
approved_hash: cc8a58ba584aab4d
memoria: 1
---
# Modo ticket utilizable con kit run

## Goal
Un plan `format: 2` con varios tickets corre con `kit run` de principio a fin, y un ticket mal copiado se detecta antes de lanzar.

## Request
1. Arreglar el modo ticket antes de probarlo.
2. Comparar los comandos del plan con los de cada ticket.
3. Soportar tickets con subagentes.
4. Soportar tickets en `format: 3`.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A3 | done | segment 1 |
| 2 | A4, A5, guías | done | segment 2 |
| 3 | — | dropped | piloto con Codex (D-01) |
| 4 | — | dropped | piloto en format 2 (D-03) |

## Exploration
Reproducido con `kit run`, herramientas falsas y 2 tickets: la evidencia del ticket 1 rompe el sello; re-sellado, el ticket 2 para por archivos del 1; en `format: 3` el ticket 1 exige todos los A#. El paso 17 de `./verify` no corre `tests/kit-scope/*.test.mjs` (55 pasan hoy).

Superficie:
- Cambia: sello, alcance por ticket, paso 17, revisor de planes, guías.
- Puede cambiar: `tools/check/cierre.mjs` (solo exportar).
- No tocar: `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `core/agents/`, `AGENTS.md`.

## Assumptions
- Un `kit run` por ticket; entre tickets el planner avanza `segment:`. Encadenarlos cambiaría el alcance.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05
- Executor: builder, porque contexto y comprobaciones están disponibles, sin credenciales ni despliegue.

## Scope
Producto: `tools/run/preflight.mjs`, `runtime/kit-scope.mjs`, `tools/verify/usage-and-run.sh`, `tools/check/cierre.mjs`, `tools/check/tickets.mjs`, `scripts/review-plan.mjs`.
Pruebas (solo añadir casos): `tests/kit-run/preflight.test.mjs`, `tests/kit-run/dos-tickets.test.mjs`, `tests/kit-scope/ticket.test.mjs`, `tests/review-plan/tickets.test.mjs`.
Guías: `core/skills/plan-change/references/ticket.md`, `core/skills/plan-change/SKILL.md`, `core/references/planner/launch.md`, `core/references/planner/planning.md`, `docs/preflight.md`, `docs/kit-run.md`.
Scope ampliable para registros del cambio: `changes/modo-ticket/notes.md`, `changes/modo-ticket/decisions.md`, `changes/modo-ticket/progress.jsonl`, `changes/modo-ticket/runs.jsonl`

## Verification
`./verify` — al final, una vez; exit 0.

Revisión: fin de historia. Línea base: cada prueba dirigida tarda menos de 3 s.

## Stop conditions
Parar si hay que editar o debilitar una prueba existente.

## Steps
### Segment 1 — Story: dos tickets corren seguidos
Context: `tools/run/preflight.mjs:56` (sella todo `.md` de `tickets/`); `runtime/kit-scope.mjs:110` (solo el ticket actual, contra todo lo cambiado); `tools/verify/usage-and-run.sh:39`; arnés modelo: `tests/kit-run/ticket.test.mjs:120`.
Edge cases: editar o añadir un ticket sigue rompiendo el sello; el ticket N rechaza archivos de N+1 y no listados; sin ticket actual o sin su sección, igual que hoy.
Contracts to keep: sin `tickets/`, misma huella y alcance; sellos existentes válidos; JSON de `kit-scope`.
Concrete example of the expected result: sellado una vez, ticket 1 crea `a.txt` y ticket 2 `b.txt`; ambos `DONE`.
Do not touch: `runtime/kit-run.mjs`, `tools/check/`.
Files: `tools/run/preflight.mjs`, `runtime/kit-scope.mjs`, `tools/verify/usage-and-run.sh`
Acceptance:
- A1: la evidencia y las notas del builder no cambian el sello; editar un ticket sí; check with `node --test tests/kit-run/preflight.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-run/preflight.test.mjs`; esperado exit distinto de 0
- A2: dos corridas seguidas con dos tickets y herramientas falsas terminan DONE sin re-sellar; check with `node --test tests/kit-run/dos-tickets.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-run/dos-tickets.test.mjs`; esperado exit distinto de 0
- A3: el ticket 2 acepta archivos de 1 y 2 y rechaza otros; el 1 rechaza los del 2; check with `node --test tests/kit-scope/ticket.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-scope/ticket.test.mjs`; esperado exit distinto de 0
TODO:
- [x] 1.1 Añade los casos de A1–A3 a las pruebas; córrelas antes de tocar producto y pega el fallo en Notes. Check: `node --test tests/kit-run/dos-tickets.test.mjs`; expect exit distinto de 0.
- [x] 1.2 En `tools/run/preflight.mjs`, sella de `tickets/` solo `ticket-*.md` (A1). Check: `node --test tests/kit-run/preflight.test.mjs`; expect exit 0.
- [x] 1.3 En `runtime/kit-scope.mjs`, une las rutas de los tickets 1..N, con exclusiones solo del actual (A3). Check: `node --test tests/kit-scope/ticket.test.mjs`; expect exit 0.
- [x] 1.4 Completa `tests/kit-run/dos-tickets.test.mjs`; borra temporales también al fallar (A2). Check: `node --test tests/kit-run/dos-tickets.test.mjs`; expect exit 0.
- [x] 1.5 En `tools/verify/usage-and-run.sh`, el paso 17 corre también las pruebas `*.test.mjs` de kit-scope (A3). Check: `grep -F "tests/kit-scope/*.test.mjs" tools/verify/usage-and-run.sh`; expect exit 0.
Segment verification: `node --test tests/kit-run/preflight.test.mjs tests/kit-run/dos-tickets.test.mjs tests/kit-scope/ticket.test.mjs` — level 1; exit 0; covers A1, A2, A3.

### Segment 2 — Story: un ticket mal escrito se detecta antes de lanzar
Context: `scripts/review-plan.mjs:466` (flujo principal); `tools/check/cierre.mjs:115`, `:159`, `:171`, `:194` (regla de la puerta).
Edge cases: sin `tickets/` no cambian los avisos; solo al revisar el plan; un tramo sin ticket no avisa.
Contracts to keep: la puerta no cambia (en `cierre.mjs` solo `export`); la frase «Copy each criterion's command literally from the plan into `Acceptance`».
Concrete example of the expected result: el plan pide `node a.mjs` y el ticket 1 dice `node ./a.mjs` → salida 1 nombrando A1 y el ticket.
Do not touch: `runtime/`, `tools/run/`.
Files: `tools/check/cierre.mjs`, `tools/check/tickets.mjs`, `scripts/review-plan.mjs`
Acceptance:
- A4: un comando del tramo ausente del Acceptance de su ticket, o un A# sin `check with`, avisa; la copia literal sale 0; check with `node --test tests/review-plan/tickets.test.mjs`; expect exit 0. Falla antes: `node --test tests/review-plan/tickets.test.mjs`; esperado exit distinto de 0
- A5: `format: 3` con carpeta de tickets avisa que aún no cierra; sin ella, igual que hoy; check with `node --test tests/review-plan/tickets.test.mjs`; expect exit 0. Falla antes: `node --test tests/review-plan/tickets.test.mjs`; esperado exit distinto de 0
TODO:
- [x] 2.1 Añade los casos a `tests/review-plan/tickets.test.mjs`; córrelos antes y pega el fallo en Notes. Check: `node --test tests/review-plan/tickets.test.mjs`; expect exit distinto de 0.
- [x] 2.2 Exporta en `tools/check/cierre.mjs` las funciones citadas y úsalas en `tools/check/tickets.mjs` (A4). Check: `node tests/kit-close/run.mjs`; expect exit 0.
- [x] 2.3 Llámalo desde `scripts/review-plan.mjs` y describe los avisos en su ayuda (A4, A5). Check: `node --test tests/review-plan/tickets.test.mjs`; expect exit 0.
- [x] 2.4 En `core/skills/plan-change/references/ticket.md`: «Tickets run only with `kit run`», `format: 2` con un tramo por ticket, alcance acumulado, `format: 3` aún no cierra (A5). Check: `grep -F "Tickets run only with" core/skills/plan-change/references/ticket.md`; expect exit 0.
- [x] 2.5 En `core/skills/plan-change/SKILL.md` (nombre `tickets/ticket-<n>.md`, quitar «3 = tickets») y `core/references/planner/planning.md` (subagentes sin tickets) (A4). Check: `node tests/builder-contract.mjs`; expect exit 0.
- [x] 2.6 En `core/references/planner/launch.md`, `docs/preflight.md` y `docs/kit-run.md`: el sello cubre `tickets/ticket-*.md`; tickets solo con `kit run` (A4). Check: `grep -F "tickets/ticket-*.md" core/references/planner/launch.md docs/preflight.md docs/kit-run.md`; expect exit 0.
Segment verification: `node --test tests/review-plan/tickets.test.mjs` — level 1; exit 0; covers A4, A5.

## Evidence
A1: 13/13; la evidencia y las notas de tickets/ no cambian el sello, editar ticket-1.md sí.
```
$ node --test tests/kit-run/preflight.test.mjs
exit 0
```
A2: 1/1; dos tickets DONE, sello «ok» tras el ticket 1 y sin re-sellar.
```
$ node --test tests/kit-run/dos-tickets.test.mjs
exit 0
```
A3: 8/8 (incluye el caso del ticket anterior sin alcance legible); el ticket 2 acepta archivos de 1 y 2 y rechaza c.txt; el 1 rechaza b.txt; un ticket anterior sin Files you may edit deja sus archivos fuera de Scope.
```
$ node --test tests/kit-scope/ticket.test.mjs
exit 0
```
A4 y A5: 17/17; comando no copiado literal y A# sin `check with` avisan; la copia literal sale 0; `format: 3` con `tickets/` avisa «aún no cierra»; sin `tickets/` no avisa.
```
$ node --test tests/review-plan/tickets.test.mjs
exit 0
```
Pasos 1.2–1.5 y 2.2–2.6 (checks del TODO):
```
$ node tests/kit-close/run.mjs
exit 0
```
```
$ node tests/builder-contract.mjs
exit 0
```
```
$ grep -F "tests/kit-scope/*.test.mjs" tools/verify/usage-and-run.sh
exit 0
```
```
$ grep -F "Tickets run only with" core/skills/plan-change/references/ticket.md
exit 0
```
```
$ grep -F "tickets/ticket-*.md" core/references/planner/launch.md docs/preflight.md docs/kit-run.md
exit 0
```
Verification:
```
$ ./verify
exit 0
```
«VERIFY OK», 40 pasos; Fingerprint: 977ca959bf2e.

Revisión del planner (`kit-check`, árbol `977ca959bf2e`):

A1: $ node --test tests/kit-run/preflight.test.mjs
exit 0

## Notes
- Paso 1.1 (Falla antes, antes de tocar producto; exit != 0 esperado en los tres):
  - `node --test tests/kit-run/preflight.test.mjs`: exit 1; 12 pasan, 1 falla: «la evidencia y las notas del builder no deben romper el sello» (A1).
  - `node --test tests/kit-run/dos-tickets.test.mjs`: exit 1; «la evidencia del ticket 1 no debe romper el sello» (`'distinto' !== 'ok'`) (A2).
  - `node --test tests/kit-scope/ticket.test.mjs`: exit 1; ticket 2 marca `a.txt` como «fuera de Scope» (archivo del ticket 1) (A3).
- Ajuste de la prueba A2: entre las dos corridas la prueba hace de planner (`segment: 2`, `status: approved`); el sello no se vuelve a sellar.
- Paso 2.1 (Falla antes, `node --test tests/review-plan/tickets.test.mjs`, exit 1; 14 pasan, 3 fallan):
  - A4 comando no copiado literal (`node ./src/a.mjs` frente a `node src/a.mjs`): sin aviso, esperado exit 1.
  - A4 A# sin `check with`: sin aviso, esperado exit 1.
  - A5 format 3 con `tickets/`: sin aviso «aún no cierra», esperado exit 1.
  - Ya pasan (guardas): copia literal sale 0; sin `tickets/` sin avisos; tramo sin ticket no avisa; format 3 sin `tickets/` igual que hoy.
- Paso 1.5: `done` registrado dos veces en progress.jsonl (la segunda llamada fue repetida); sin efecto sobre el código.
- Verify de cambios tras segmento 1: `./verify --cambios` exit 0 (40 pasos, fingerprint `353d918b9200`; no es la verificación final).
- Verificación final: el primer `./verify` con `TMPDIR=/tmp` falló en `mktemp` (`/tmp` de solo lectura en el sandbox); no era código. Se repitió con el TMPDIR del sandbox y pasó. Un `kit-nota start 2.7` sin paso 2.7 salió con 2 y no registró nada.
- Checkpoint segmento 2: archivos `core/skills/plan-change/references/ticket.md`, `core/skills/plan-change/SKILL.md` (6000 bytes, tope 6144), `core/references/planner/planning.md`, `core/references/planner/launch.md`, `docs/preflight.md`, `docs/kit-run.md`, `tools/check/tickets.mjs` (nuevo), `tools/check/cierre.mjs` (solo export), `scripts/review-plan.mjs`, `tests/review-plan/tickets.test.mjs`. Checks: `node --test tests/review-plan/tickets.test.mjs` exit 0 (17/17); `node tests/kit-close/run.mjs` exit 0; `node tests/builder-contract.mjs` exit 0; grep de 2.4 y 2.6 exit 0. Sin D-NN nuevos.
- Devuelto: defecto — tramo 1 — runtime/kit-scope.mjs (`alcanceDelTicket`), A3: un ticket anterior sin alcance legible devuelve «no verificable» y la puerta deja de bloquear archivos ajenos.
- Revisión del planner antes de relanzar: huella `dbc45ab17ade` verificada; A1–A5 pasan con `kit-check`; los 11 pasos quedaron sin marcar y la evidencia sin bloques `$ comando` / `exit N`.
- Relanzamiento (segundo y último automático), defecto de `Devuelto:`:
  - Caso nuevo en `tests/kit-scope/ticket.test.mjs` («un ticket anterior sin Files you may edit no aporta rutas…»), antes del arreglo: `node --test tests/kit-scope/ticket.test.mjs` exit 1; `status` real 3 y expected 1; la tabla devuelve `no_verificable` («Scope: ticket sin Files you may edit») y `a.txt` no sale como fuera de Scope.
  - Arreglo mínimo en `runtime/kit-scope.mjs`, `alcanceDelTicket`: un ticket anterior sin alcance legible se salta (`continue`) y aporta cero rutas; el ticket actual sin sección sigue igual.
  - Tras el arreglo: `node --test tests/kit-scope/ticket.test.mjs` exit 0 (8/8).
  - Casillas de TODO sin marcar: `builder.md` (regla 5) prohíbe tildarlas; queda para el planner.
- Veredicto del planner: APPROVED. No marcar casillas es correcto; pedirlo en el relanzamiento fue error del planner.
- Menor: `review-plan` también compara comandos al revisar un `tramo-N.md` junto a `tickets/`.
- Menor: un plan sin `### Segment` con `ticket-1.md` no recibe la comparación.
- Menor: guías permanentes citan `D-01`/`D-03` sin nombrar este cambio; `planning.md` quedó con «; Tickets».
- Fuera de Scope: `tools/run/termination.mjs:33` no pone tramo en el retorno JSON de un plan; el observador de Claude lo registra `INVALIDO` si hay `segment:`.
- El segundo builder dejó `status: in progress` y no tiene fila de término en `runs.jsonl`; cierre hecho por el planner.
