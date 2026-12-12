---
status: done
format: 2
cobertura: 1
branch: feature/relevo-por-tramo
base: main
repos: [.]
executor: builder
segment: 4
type: code
approved_hash: e292c29fc350b99f
---
# Relevo por tramo entre planner y builder

Excepción de tamaño: cuatro tramos detallados; el 2 corrige un defecto hallado al construir el 1.

## Goal
Cada tramo deja un informe fiable, `kit run` puede encadenar tramos con una sesión nueva por tramo y el planner solo entrega tramos completos.

## Request
1. Un tramo por sesión de builder: termina, cierra y otra sesión toma el siguiente.
2. Memoria pequeña por plan para el relevo.
3. El planner explora y profundiza hasta tener claros el alcance, cada tramo y cada tarea.
4. Estándar de respuesta del builder que deje claro el término o estado del tramo.
5. Cuánto dividir depende del nivel del builder.
6. Si un tramo compacta, tratarlo como señal de tramo demasiado grande.
7. Probar un mismo cambio de las dos formas antes de dejarlo por defecto.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 4 | A1, A3 | done | segment 1 |
| 2 | A2 | done | segment 1 |
| 1 | A10, A11 | done | segment 2 |
| 1 | A4, A5, A6, A7 | done | segment 3 |
| 3 | A8, A9 | done | segment 4 |
| 6 | — | dropped | decisión de la persona: compactación, fuera del foco actual |
| 7 | — | dropped | decisión de la persona: comparación de encadenado, fuera del foco actual |
| 5 | — | dropped | decisión de la persona: división según nivel del builder, fuera del foco actual |

## Exploration
Ver `exploracion.md`.

Superficie:
- Cambia: las rutas de *Scope*.
- Puede cambiar: `docs/como-funciona.md`, `core/contracts/termination.md`, `tests/contracts/`, `tools/verify/`.
- No tocar: `core/agents/builder.md`, `core/skills/execute-plan/SKILL.md`, `adapters/`, `guardrails/`, `models.json`, `old/`.

## Assumptions
- El encadenado es opcional (`encadenar: si`) hasta la comparación del punto 7; si se quiere por defecto ya, cambian A4 y las pruebas existentes.
- El encadenado no admite `tickets/` ni `continuity: continuous` en esta entrega.
- La contradicción *Evidence*/*Notes* se corrige en el tramo 4.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07, D-08, D-09, D-10, D-11, D-12, D-13
- Executor: builder, porque no hay pedido de ejecución por el planner.

## Scope
`tools/run/relevo.mjs`, `runtime/kit-run.mjs`, `tools/run/preflight.mjs`, `tools/check/parse.mjs`, `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tools/run/puerta.mjs`, `tools/verify/`, `scripts/review-plan.mjs`, `tests/kit-check/`, `tests/kit-close/`, `tests/kit-run/`, `tests/review-plan/`, `tests/contracts/`, `docs/kit-run.md`, `docs/como-funciona.md`, `core/contracts/termination.md`, `core/skills/plan-change/`, `templates/plan.md`, `relevo.md`, `changes/relevo-por-tramo/`.

## Verification
`./verify` — verde desde cero.

## Steps
### Segment 1 — Story: cada tramo deja un informe y el siguiente lo recibe
Files: `tools/run/relevo.mjs`, `runtime/kit-run.mjs`, `tools/check/parse.mjs`
Hecho y revisado el 2026-12-07; formato en `tools/run/relevo.mjs` y D-09.

Acceptance:
- A1: informe por tramo; check with `node --test tests/kit-run/relevo.test.mjs`; expect exit 0.
- A2: relevo al tramo 2; check with `node --test tests/kit-run/relevo.test.mjs`; expect exit 0.
- A3: parser de A#; check with `node --test tests/kit-check/parse.test.mjs`; expect exit 0.

TODO:
- [x] 1.1 Ajusta `tests/kit-run/retorno-invalido.test.mjs`. Check: `node --test tests/kit-run/retorno-invalido.test.mjs`; expect pass (A1).
- [x] 1.2 Casos en `tests/kit-check/parse.test.mjs`. Check: `node --test tests/kit-check/parse.test.mjs`; expect fallo previo (A3).
- [x] 1.3 Cambia `tools/check/parse.mjs`. Check: `node --test tests/kit-check/parse.test.mjs`; expect pass (A3).
- [x] 1.4 Crea `tests/kit-run/relevo.test.mjs`. Check: `node --test tests/kit-run/relevo.test.mjs`; expect fallo previo (A1, A2).
- [x] 1.5 Crea `tools/run/relevo.mjs`. Check: `node --test tests/kit-run/relevo.test.mjs`; expect casos puros (A1).
- [x] 1.6 Cablea `runtime/kit-run.mjs`. Check: `node --test tests/kit-run/relevo.test.mjs`; expect pass (A1, A2).
Segment verification: `node --test tests/kit-run/*.test.mjs tests/kit-check/*.test.mjs && node tests/kit-run/run.mjs && node tests/kit-check/run.mjs` — level 1; exit 0; covers A1, A2, A3.

### Segment 2 — Story: la puerta evalúa solo hasta el tramo activo
Files: `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tools/run/puerta.mjs`
Hecho y revisado el 2026-12-07; ver D-10 y D-11.

Acceptance:
- A10: la puerta real aprueba un tramo no final y conserva los bloqueos; check with `node tests/kit-close/run.mjs`; expect exit 0.
- A11: sin la opción los casos actuales no cambian; check with `node tests/kit-run/run.mjs`; expect exit 0.

TODO:
- [x] 2.1 Añade los casos en `tests/kit-close/run.mjs`. Check: `node tests/kit-close/run.mjs`; expect fallo previo, anotado en Notes (A10).
- [x] 2.2 En `tools/check/cierre.mjs` y `runtime/kit-close.mjs`, añade el modo del contrato. Check: `node tests/kit-close/run.mjs`; expect pass (A10).
- [x] 2.3 En `tools/run/puerta.mjs`, usa el modo. Check: `node tests/kit-run/run.mjs`; expect pass (A11).
Segment verification: `node tests/kit-close/run.mjs && node tests/kit-run/run.mjs && node --test tests/kit-run/*.test.mjs` — level 1; exit 0; covers A10, A11.

### Segment 3 — Story: `kit run` encadena los tramos
Dependencies: informe del tramo 1 y puerta por tramo del 2.
Files: `runtime/kit-run.mjs`, `tools/run/preflight.mjs`, `tools/verify/usage-and-run.sh`
WHEN un plan con `encadenar: si` pasa el tramo N THEN arranca N+1 en un builder nuevo (A4)
WHEN un tramo no pasa THEN la cadena se detiene en él (A5)
WHEN se relanza tras marcar casillas THEN el sello sigue válido (A6)
WHEN corre `verify` THEN ejecuta las pruebas de `kit run` y del parser (A7)

Hecho y revisado el 2026-12-07; ver D-12, D-13 y `docs/kit-run.md`.

Acceptance:
- A4: la cadena feliz lanza un builder por tramo y un solo revisor, con puerta real; check with `node --test tests/kit-run/encadenar.test.mjs`; expect exit 0.
- A5: requisitos ausentes y fallos detienen sin avanzar; check with `node --test tests/kit-run/encadenar.test.mjs`; expect exit 0.
- A6: marcar casillas no cambia el sello y editar el texto de un paso sí; check with `node --test tests/kit-run/preflight.test.mjs`; expect exit 0.
- A7: los pasos 13 y 16 corren los `*.test.mjs` de esas carpetas; check with `grep -qF 'tests/kit-run/*.test.mjs' tools/verify/usage-and-run.sh`; expect exit 0.

TODO:
- [x] 3.1 Añade en `tests/kit-run/preflight.test.mjs` los casos del sello. Check: `node --test tests/kit-run/preflight.test.mjs`; expect fallo previo, anotado en Notes (A6).
- [x] 3.2 En `tools/run/preflight.mjs`, normaliza las casillas al calcular la huella. Check: `node --test tests/kit-run/preflight.test.mjs`; expect pass (A6).
- [x] 3.3 Crea `tests/kit-run/encadenar.test.mjs` con los bordes. Check: `node --test tests/kit-run/encadenar.test.mjs`; expect fallo previo, anotado en Notes (A4, A5).
- [x] 3.4 En `runtime/kit-run.mjs`, implementa el encadenado del contrato. Check: `node --test tests/kit-run/encadenar.test.mjs`; expect pass (A4, A5).
- [x] 3.5 Documenta `encadenar: si` en `docs/kit-run.md`. Check: `grep -c 'encadenar: si' docs/kit-run.md`; expect 1 o más (A4).
- [x] 3.6 En `tools/verify/usage-and-run.sh`, corre `tests/kit-run/*.test.mjs` en el paso 13 y `tests/kit-check/*.test.mjs` en el 16. Check: `grep -cF '.test.mjs' tools/verify/usage-and-run.sh`; expect incluye las líneas nuevas (A7).
- [x] 3.7 En `tests/kit-run/encadenar.test.mjs`, casos de sello cambiado entre tramos y `paso` por tramo. Check: `node --test tests/kit-run/encadenar.test.mjs`; expect fallo previo, anotado en Notes (A5).
- [x] 3.8 En `runtime/kit-run.mjs`, cumple esas dos líneas del contrato. Check: `node --test tests/kit-run/encadenar.test.mjs`; expect pass (A5).
Segment verification: `node --test tests/kit-run/*.test.mjs && node tests/kit-run/run.mjs` — level 1; exit 0; covers A4, A5, A6, A7.

### Segment 4 — Story: el planner solo entrega tramos completos
Dependencies: `encadenar: si` del tramo 3 (la guía lo nombra).
Files: `scripts/review-plan.mjs`
WHEN falta información en un tramo THEN `review-plan` lo avisa (A8)
WHEN se escribe un plan nuevo THEN la guía pide explorar hasta completarlo (A9)

Contrato: con `tramo-listo: 1`, cada tramo exige líneas no vacías `Context:` (con al menos una ruta `archivo:línea`, o `archivo nuevo`), `Edge cases:`, `Contracts to keep:`, `Concrete example of the expected result:` y `Do not touch:`; y avisa si el plan tiene `Open questions:` con contenido. Sin la marca, nada cambia. Con la marca, cada A# dice `revisión manual` o es ejecutable: `check` o `check with` con un comando entre acentos graves, y `expect` `exit N`, `falla` o `contiene «…»`. Con `encadenar: si` no avisa por faltar `continuity`.
Contracts to keep: planes anteriores sin avisos nuevos; `templates/plan.md` y `references/template.md` idénticos; `plan-change/SKILL.md` ≤ 6144 bytes; plantilla ≤ 3072 (hoy 3068: mueve `## Format 3` a `references/ticket.md`) y conserva la línea `Scope ampliable`. La línea A# de la plantilla termina en `expect exit 0.`; su explicación va aparte.
Concrete example of the expected result: tramo sin `Edge cases:` → un aviso con archivo y línea, exit 1.
Bordes: campo presente y vacío; dos tramos y solo uno incompleto; plan sin la marca.

Acceptance:
- A8: avisos correctos con y sin marca; check with `node --test tests/review-plan/tramo-listo.test.mjs`; expect exit 0.
- A9: la plantilla trae marca, campos y criterios ejecutables, el fallo previo va a *Notes* y la guía recomienda una sesión por tramo para builder `low`; revisión manual.

TODO:
- [x] 4.1 Añade casos en `tests/review-plan/tramo-listo.test.mjs`. Check: `node --test tests/review-plan/*.test.mjs`; expect fallo previo, anotado en Notes (A8).
- [x] 4.2 En `scripts/review-plan.mjs`, implementa el contrato. Check: `node --test tests/review-plan/*.test.mjs`; expect pass (A8).
- [x] 4.3 En `templates/plan.md` y `core/skills/plan-change/references/template.md`, añade marca y campos y cambia *Evidence* por *Notes* en el paso 1.1. Check: `cmp templates/plan.md core/skills/plan-change/references/template.md`; expect exit 0 (A9).
- [x] 4.4 En `core/skills/plan-change/SKILL.md`, exige explorar hasta completar los campos y sin preguntas abiertas. Check: `node --test tests/context-size/*.test.mjs`; expect pass (A9).
- [x] 4.5 En `core/skills/plan-change/references/segments.md`, reemplaza la preferencia por `continuity` para builder `low`. Check: `grep -c 'encadenar: si' core/skills/plan-change/references/segments.md`; expect 1 o más (A9).
- [x] 4.6 En `core/skills/plan-change/references/segments.md`, deja `encadenar: si` como opción pedida por la persona (ver *Notes*). Check: `grep -c 'only when the person asks' core/skills/plan-change/references/segments.md`; expect 1 (A9).
Segment verification: `node --test tests/review-plan/*.test.mjs tests/context-size/*.test.mjs tests/kit-scope/*.test.mjs && cmp templates/plan.md core/skills/plan-change/references/template.md` — level 1; exit 0; covers A8, A9.

## Evidence
1.1: `node --test tests/kit-run/retorno-invalido.test.mjs` → exit 0 (pass 2, fail 0).
1.3: `node --test tests/kit-check/parse.test.mjs` → exit 0 (pass 10, fail 0).
1.6: `node --test tests/kit-run/relevo.test.mjs` → exit 0 (pass 9, fail 0; A1, A2).
Segment 1: `node --test tests/kit-run/*.test.mjs tests/kit-check/*.test.mjs && node tests/kit-run/run.mjs && node tests/kit-check/run.mjs` → exit 0 (pass 123, fail 0; kit-run 71 casos; kit-check run ok; A1, A2, A3).
`./verify --cambios` → VERIFY OK (40 pasos; corrieron 6, reutilizados 1).
2.2: `node tests/kit-close/run.mjs` → exit 0 (pass 100, fail 0; A10).
2.3: `node tests/kit-run/run.mjs` → exit 0 (71 casos pasaron; A11).
Segment 2: `node tests/kit-close/run.mjs && node tests/kit-run/run.mjs && node --test tests/kit-run/*.test.mjs` → exit 0 (kit-close pass 100; kit-run 71; node --test pass 102, fail 0; A10, A11).
`./verify --cambios` (tramo 2) → VERIFY OK (40 pasos; corrieron 7, reutilizados 1).
3.2: `node --test tests/kit-run/preflight.test.mjs` → exit 0 (pass 9, fail 0; A6).
3.4: `node --test tests/kit-run/encadenar.test.mjs` → exit 0 (pass 7, fail 0; A4, A5).
3.5: `grep -c 'encadenar: si' docs/kit-run.md` → 3 (A4).
3.6: `grep -cF '.test.mjs' tools/verify/usage-and-run.sh` → 5; `grep -qF 'tests/kit-run/*.test.mjs' tools/verify/usage-and-run.sh` → exit 0 (A7).
Segment 3: `node --test tests/kit-run/*.test.mjs && node tests/kit-run/run.mjs` → exit 0 (node --test pass 111, fail 0; kit-run 71 casos; A4, A5, A6, A7).
`./verify --cambios` (tramo 3) → VERIFY OK (40 pasos; corrieron 40, reutilizados 0).
3.8: `node --test tests/kit-run/encadenar.test.mjs` → exit 0 (pass 9, fail 0; A5; incluye sello cambiado y paso por tramo).
Segment 3 (revisión): `node --test tests/kit-run/*.test.mjs && node tests/kit-run/run.mjs` → exit 0 (node --test pass 113, fail 0; kit-run 71 casos; A4, A5, A6, A7).
`./verify --cambios` (tramo 3, revisión) → VERIFY OK; Fingerprint: 93a35bbe2a76.
4.2: `node --test tests/review-plan/*.test.mjs` → exit 0 (pass 93, fail 0; A8).
4.3: `cmp templates/plan.md core/skills/plan-change/references/template.md` → exit 0 (plantilla 3067 bytes ≤ 3072; A9 queda para revisión manual).
4.4: `node --test tests/context-size/*.test.mjs` → exit 0 (pass 11, fail 0; SKILL 5932 bytes ≤ 6144; A9 parte).
4.5: `grep -c 'encadenar: si' core/skills/plan-change/references/segments.md` → 1 (A9 parte).
`node --test tests/review-plan/tramo-listo.test.mjs` → exit 0 (pass 11, fail 0; A8).
Segment 4: `node --test tests/review-plan/*.test.mjs tests/context-size/*.test.mjs tests/kit-scope/*.test.mjs && cmp templates/plan.md core/skills/plan-change/references/template.md` → exit 0 (pass 159, fail 0; A8, A9 parte).
Verification final: `./verify` → VERIFY OK (40 pasos; corrieron 23, reutilizados 17). Fingerprint: 7ce39485f2e3
4.6: `grep -c 'only when the person asks' core/skills/plan-change/references/segments.md` → 1 (A9 parte).
Segment 4 (segunda corrida, tras 4.6): `node --test tests/review-plan/*.test.mjs tests/context-size/*.test.mjs tests/kit-scope/*.test.mjs && cmp templates/plan.md core/skills/plan-change/references/template.md` → exit 0 (pass 159, fail 0; A8, A9 parte).
Verification final (segunda corrida): `./verify` → VERIFY OK (40 pasos; corrieron 22, reutilizados 18). Fingerprint: 97a2c9c71fd6

## Notes
- Devuelto: defecto — tramo 4 — core/skills/plan-change/references/segments.md, A9: la guía hace `encadenar: si` obligatorio para builder `low`, contra el punto 7. Reemplaza desde «For builder `low`» hasta «(`docs/kit-run.md`), which limits the context each builder carries.» por: «For builder `low`, run one tramo per session: omit `continuity: continuous` and explain the `review-plan` warning in one line. `encadenar: si` (`kit run` starts one fresh builder per tramo, `docs/kit-run.md`) is opt-in: declare it only when the person asks, until both ways have been compared.»
- Devuelto: omision — tramo 3 — runtime/kit-run.mjs (bloque `tramoNoFinal`), A5: no re-verifica el sello al avanzar; `pasoTres` sigue activo en tramos siguientes; `pasoActual = 1` debe ser 0. Pendientes: 3.7 y 3.8.
- 1.1 fallo previo: el test esperaba tres corridas (dos relanzamientos); el código hace una corrida inicial y un relanzamiento (log `builder-1-2.log`). Ajustado a dos corridas.
- 1.2 fallo previo (antes de cambiar el parser): «check sin with» daba `comando` null y formato `lista` (A2); con `Falla antes:` el `esperado` salía «exit 0. Falla antes: …» (2 fallos en `tests/kit-check/parse.test.mjs`).
- 1.4 fallo previo: `node --test tests/kit-run/relevo.test.mjs` falló antes de crear `tools/run/relevo.mjs` (ERR_MODULE_NOT_FOUND; pass 0, fail 1).
- 1.5: con el módulo, 8 de 9 casos pasan; el de integración (dos tramos) depende del cableado de 1.6 y pasa después.
- 1.6: el fixture de integración tenía que usar `tickets/ticket-N.md` por tramo. Sin `tickets/` la puerta exige todos los A# del plan (A2 en el tramo 1) y el tramo 1 no podía pasar; el criterio de cada tramo es A1. La regla de la puerta no cambió.
- Suite general: el caso R1 de `tests/kit-run/run.mjs` fallaba porque la lista de campos del registro no tenía `nota` ni `archivos`; añadidos a `CAMPOS_REGISTRO`.
- Checkpoint tramo 1: nuevo `tools/run/relevo.mjs` y `tests/kit-run/relevo.test.mjs`; cambiados `runtime/kit-run.mjs` (informe antes del prompt, foto antes y después del builder, `nota`, `archivos`, `relevo.md` tras cada registro), `tests/kit-run/run.mjs`, `tests/kit-run/retorno-invalido.test.mjs`, `tests/kit-check/parse.test.mjs`, `tools/check/parse.mjs`. Sin commit. Decisión nueva: D-09. Pendiente: tramos 2 y 3; la *Verification* completa corre al final, no en este tramo.
- 2.1 fallo previo (A10, A11): `node tests/kit-close/run.mjs` → pass 93, fail 7; los 7 casos nuevos de «modo puerta tramo» fallan (`opción desconocida: --modo-puerta-tramo`); el caso «sin el modo» pasa y fija lo de hoy.
- 2.2: `tools/check/cierre.mjs` (`lineasHasta`, opción `modoPuertaTramo`, casillas pendientes de tramos 1..N bloquean) y `runtime/kit-close.mjs` (`--modo-puerta-tramo`, exige DONE y `--segment`; el marcado de TODO sigue igual). Sin cambios en el modo ticket.
- 3.1 fallo previo (A6): `node --test tests/kit-run/preflight.test.mjs` → 2 fallos antes del cambio (`AssertionError`: al marcar `- [x]` el sello pasaba a `distinto`).
- 3.2: `tools/run/preflight.mjs`, `limpiar` normaliza `- [x]`/`- [X]` a `- [ ]` antes de la huella; sin otros cambios.
- 3.3 fallo previo (A4, A5): `node --test tests/kit-run/encadenar.test.mjs` → 6 de 7 fallan antes de cambiar `runtime/kit-run.mjs` (la cadena no existe: sale `DONE … segment=1`; los requisitos sin `encadenar` no salen con 2); 1 pasa («reanudar desde segment 2», que ya funcionaba).
- 3.4: `runtime/kit-run.mjs` corre `Segment verification` en el tramo no final, avanza a `segment: N+1` con `status: approved` tras la puerta, y el revisor recibe el diff acumulado (`diffParaRevisor`, D-12). `tools/run/preflight.mjs` y `tools/run/relevo.mjs` ganan los helpers de encadenado. Decisión nueva: D-12.
- 2.3: `tools/run/puerta.mjs` pasa `--modo-puerta-tramo` cuando hay tramo y no hay ticket (D-11). Actualizada la aserción de `tests/kit-run/run.mjs` que fijaba los argumentos anteriores (`--segment 2 --json` → `--segment 2 --modo-puerta-tramo --json`); es el contrato nuevo, no un relajamiento.
- Checkpoint tramo 2: cambiados `tools/check/cierre.mjs`, `runtime/kit-close.mjs`, `tools/run/puerta.mjs`, `tests/kit-close/run.mjs` (+7 casos y 1 de conservación), `tests/kit-run/run.mjs`. Check del tramo: pass. Decisión nueva: D-11. Sin commit. Pendiente: tramos 3 y 4 (`encadenar`, planner); la *Verification* completa corre al final.
- 3.7 fallo previo (A5): `node --test tests/kit-run/encadenar.test.mjs` → 2 casos nuevos fallan antes de cambiar `runtime/kit-run.mjs`. Sello: sale `exit 0` con dos builders (`AssertionError` actual 0, expected 1; el tramo 2 arranca con el plan cambiado). Paso: `niveles` = `superior, superior` (expected `superior, normal`); el tramo 2 hereda `--paso 3`. Los demás casos siguen en pass.
- 3.8: `runtime/kit-run.mjs`: al avanzar de tramo se fija `segment: N+1`, se verifica el sello antes del builder siguiente (distinto: `PAUSED motivo=sello`, `partial`, exit 1, sin builder) y se pone `pasoTres = false` y `pasoActual = 0` (antes 1). Pruebas: `node --test tests/kit-run/encadenar.test.mjs` pass 9. Decisión nueva: D-13.
- 4.1 fallo previo (A8): `node --test tests/review-plan/*.test.mjs` → 8 de los 11 casos de `tramo-listo.test.mjs` fallan antes de cambiar `scripts/review-plan.mjs` (suite: pass 85, fail 8). El archivo de pruebas es nuevo (el plan decía «añade casos»). Pasan antes del cambio, como regresión: plan con marca y tramos completos, plan sin marca con campos faltantes, y plan sin marca completo. La carpeta temporal lleva el prefijo `rp-marca-` para no coincidir con el texto de la marca.
- 4.2: `scripts/review-plan.mjs` añade `tramoListoWarnings` (marca `tramo-listo: 1`: campos por tramo, Context con `archivo:línea` o «archivo nuevo», A# ejecutables o «revisión manual», `Open questions:`) y `encadenar: si` anula el aviso de continuity. Decisiones nuevas: D-14 (la marca se lee del plan que la declara), D-15 (encadenar anula continuity con o sin marca), D-16 (`Open questions` vacío con «ninguna»/«none»/«no»/«-»).
- 4.3: `templates/plan.md` y `core/skills/plan-change/references/template.md` idénticas, 3067 bytes; la A# de la plantilla acaba en `expect exit 0.` y su explicación va después del bloque; `## Format 3` pasa a `references/ticket.md` («Plan side»). Decisión nueva: D-17. La plantilla no incluye `encadenar:` (lo nombra `segments.md`).
- 4.4: `core/skills/plan-change/SKILL.md` añade una viñeta: explorar hasta completar los campos de tramo y dejar `Open questions:` vacío; SKILL 5932 bytes ≤ 6144.
- 4.5: `core/skills/plan-change/references/segments.md`: con builder `low`, `encadenar: si` sustituye la preferencia por `continuity`; para otros builders se mantiene `continuity` y el aviso exime `encadenar: si`.
- Checkpoint tramo 4: cambiados `scripts/review-plan.mjs`, `templates/plan.md`, `core/skills/plan-change/references/template.md`, `core/skills/plan-change/references/ticket.md`, `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/segments.md`; nuevo `tests/review-plan/tramo-listo.test.mjs`; `changes/relevo-por-tramo/decisions.md` con D-14 a D-17. Sin commit. Segment verification: exit 0. Pendiente: A9 (revisión manual de la guía) y la *Verification* completa, que corre una vez al final.
- Revisión final (2026-12-07): APPROVED. A1–A8, A10 y A11 pasan en `kit-check`; A9 revisado a mano; `./verify` verde, Fingerprint 97a2c9c71fd6 (`kit-verificado` aceptacion: ya verificado).
- Menores, sin devolver: el relevo de punta a punta sin `tickets/` solo se prueba vía la cadena; `tramo-listo` no revisa `tramo-N.md` (D-14); ningún encadenado se ha corrido con un modelo real.
