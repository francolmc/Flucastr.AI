---
status: done
format: 2
cobertura: 1
branch: fix/h00m3-autorizacion-parche
base: main
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
approved_hash: c422cbeb86821df8
---
# h00m3-autorizacion-parche

## Goal
Autorizar permanentemente el parche mínimo del planner para el mismo defecto rechazado dos veces, bajo condiciones estrictas y sin cambiar la escalera.

## Request
1. En atascos regla 1, sustituir `if authorized` por las cinco condiciones, aviso y alternativa solicitados.
2. Ajustar plantilla y referencias contradictorias, moviendo junto a su comprobación cada frase literal afectada.
3. Conservar condiciones, presupuestos y confirmaciones de la escalera; no hacer crecer planner.md.
4. Ejecutar los checks A1–A4, incluyendo `./verify` completo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, regla y escalera | done | segment 1 |
| 2 | A2, planner y plantilla | done | segment 2 |
| 2 | A3, referencias y contratos | done | segment 3 |
| 3 | A1, escalera | done | segment 1 |
| 3 | A2, tamaño | done | segment 2 |
| 4 | A4, suites y verify | done | segment 3 |

## Exploration
Un repositorio, base `main`; árbol limpio. `planner.md` mide 7235 bytes antes del cambio, que es el máximo efectivo, además del límite solicitado de 7283. `grep -c` devuelve salida 0 y exit 1 cuando no hay coincidencias: comprobar ambos correctamente. `templates/plan.md` y `core/skills/plan-change/references/template.md` deben ser idénticos (ver `tools/verify/workspace-contracts.sh` e `install-simulation.sh`). `tools/verify/agent-contracts.sh` comprueba frases literales; las comprobaciones de aceptación existentes no se debilitan. No se encontró la frase exacta inicial en `tests/` ni `tools/verify/`.
Superficie: Cambia: los ocho archivos de producto listados en los tramos. Puede cambiar: comprobaciones que citen las frases afectadas, en `tests/` y `tools/verify/`; `tools/verify/agent-contracts.sh` ya cita dos. No tocar: presupuestos y confirmaciones de la escalera, comportamiento de runtime, otros archivos de producto.

## Decisions already taken
- D-01, D-02.
- Executor: builder, porque el cambio no es pequeño; test de ejecutabilidad: requisitos, contexto, checks y ausencia de secretos/despliegue: sí en los cuatro casos.

## Scope
- `core/references/planner/atascos.md`, `core/references/planner/paused-and-interrupted.md`, `core/references/planner/review-extras.md`.
- `core/agents/planner.md`, `templates/plan.md`, `core/skills/plan-change/references/template.md`, `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/rules.md`.
- Solo comprobaciones en `tests/` y `tools/verify/` que citen frases cambiadas; no debilitar ni eliminar aceptación existente. Registros de este cambio.

## Verification
`./verify --sin-cache` — completo, sin caché, debe terminar en `VERIFY OK` (≈10 min, dependiente del entorno). Además ejecutar exactamente las suites solicitadas en A4.
Revisión: fin de historia.

## Steps
### Segment 1 — Story: autorización acotada
Files: `core/references/planner/atascos.md`, `core/references/planner/paused-and-interrupted.md`, `core/references/planner/review-extras.md`.
WHEN el mismo defecto se rechaza dos veces seguidas THEN se autoriza solo el parche que cumple las condiciones y la escalera.
Acceptance:
- A1: regla 1 sin `if authorized`: dos rechazos consecutivos del mismo defecto; solo archivos Scope; parche mínimo y exacto; no quitar ni debilitar pruebas para pasar, corregir y mostrar la prueba defectuosa para que pueda fallar; ejecutar `./verify` completo después. Informar en una línea con el diff; si falta alguna condición pedir decisión según regla 3. Paso 3a añade solo referencia a regla 1 y conserva todas sus condiciones; review-extras reconoce ambas vías. Check: `grep -c 'if authorized' core/references/planner/atascos.md; test $? -eq 1` y revisión del diff; esperado salida 0, exit 0 y cumplimiento semántico.
TODO:
- [ ] Edita `core/references/planner/atascos.md` (A1). Check: `grep -c 'if authorized' core/references/planner/atascos.md; test $? -eq 1`; esperado 0 y exit 0; revisa las cinco condiciones.
- [ ] Añade solo referencia a regla 1 en paso 3a de `core/references/planner/paused-and-interrupted.md` (A1). Check: `git diff -- core/references/planner/paused-and-interrupted.md`; esperado sin cambios a condiciones o confirmaciones.
- [ ] Armoniza `core/references/planner/review-extras.md` (A1). Check: `git diff -- core/references/planner/review-extras.md`; esperado excepción explícita y sin cambios de escalera.
Segment verification: `git diff --check` — level 1; exit 0; covers A1.

### Segment 2 — Story: autorización acotada
Files: `core/agents/planner.md`, `templates/plan.md`, `core/skills/plan-change/references/template.md`.
Dependencies: segmento 1, que define la excepción referenciada.
WHEN se consulta la regla de executor THEN ambas vías se indican y las plantillas coinciden.
Acceptance:
- A2: planner y plantillas indican petición explícita o excepción de atascos regla 1; planner no crece respecto a 7235 bytes ni supera 7283; plantillas idénticas. Check: `test "$(wc -c < core/agents/planner.md)" -le 7235 && cmp templates/plan.md core/skills/plan-change/references/template.md`; esperado exit 0, más revisión del diff.
TODO:
- [ ] Ajusta solo frases de executor en `core/agents/planner.md` (A2). Check: `test "$(wc -c < core/agents/planner.md)" -le 7235`; esperado exit 0.
- [ ] Ajusta ambas plantillas con la misma frase (A2). Check: `cmp templates/plan.md core/skills/plan-change/references/template.md`; esperado exit 0.
Segment verification: `test "$(wc -c < core/agents/planner.md)" -le 7235 && cmp templates/plan.md core/skills/plan-change/references/template.md` — level 1; exit 0; covers A2.

### Segment 3 — Story: autorización acotada
Files: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/rules.md` y comprobaciones autorizadas que citen frases afectadas.
Dependencies: segmentos 1 y 2, para alinear el contrato con la excepción y las plantillas.
WHEN se planifica y verifica el executor THEN ambas vías se reconocen sin debilitar las comprobaciones.
Acceptance:
- A3: ambas referencias permiten petición explícita o regla 1; cada comprobación de frase modificada se actualiza junto a ella sin debilitarse. Check: `git diff -- core/skills/plan-change tools/verify/agent-contracts.sh tests/` y revisión semántica; esperado coherencia y aceptación preservada.
- A4: suites solicitadas pasan y verify completo termina `VERIFY OK`. Check: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` y `./verify --sin-cache`; esperado exit 0 en ambos y `VERIFY OK`. Suite general sin pruebas nuevas o modificadas: no se exige fallo previo; si se modifican pruebas, documentar cómo detectan la regresión sin debilitar aceptación.
TODO:
- [ ] Armoniza `core/skills/plan-change/SKILL.md` y `core/skills/plan-change/references/rules.md` y sus comprobaciones literales afectadas (A3). Check: `git diff --check`; esperado exit 0; revisa equivalencia de contratos y ausencia de debilitamiento.
- [ ] Comprueba `tests/context-size/sizes.test.mjs` y el resto de las suites con `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` (≈1 min) (A4). Check: exit 0; registra salida.
- [ ] Ejecuta `./verify --sin-cache` (≈10 min) (A4). Check: exit 0 y `VERIFY OK`; registra salida.
Segment verification: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` — level 1; exit 0; covers A3, A4.

## Evidence
- A1 / atascos.md: `grep -c 'if authorized' core/references/planner/atascos.md; test $? -eq 1` — exit 0; 0 matches. Revisión: menciona `executor: planner`; las cinco condiciones prohíben parchear si falta una; reparar y mostrar un test fallido aplica solo si el defecto está en un test; ./verify completo requerido.
- A1 / paused-and-interrupted.md: `git diff -- core/references/planner/paused-and-interrupted.md` — diff solo incorpora referencia a regla 1 en 3a; límites de 20 líneas, 2 archivos, Scope y confirmación DONE intactos.
- A1 / review-extras.md: `git diff -- core/references/planner/review-extras.md` y `git diff --check` — diff declara ambas vías de autorización y conserva el resto; diff check exit 0.
- A2 / planner.md y literal: `test "$(wc -c < core/agents/planner.md)" -le 7235` y `grep -qF '`executor: planner` requires explicit user request for planner execution or `atascos.md` rule 1' core/agents/planner.md` (literal verificado también en `tools/verify/agent-contracts.sh`) — exit 0; planner mide 7223 bytes.
- A2 / plantillas: `cmp templates/plan.md core/skills/plan-change/references/template.md` — exit 0; ambas copias idénticas e indican petición explícita o excepción de regla 1.
- A3: `git diff -- core/skills/plan-change tools/verify/agent-contracts.sh tests/` revisado: referencias reconocen ambas vías; contrato actualizado para exigir ambas vías y conservar detección negativa; `git diff --check` exit 0.
- A4 suites: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` — exit 0, 14 tests passed, 0 failed (≈0.16 s).
- A4 verification final, paso 3a aprobado: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` — 14 pasaron; `./verify --sin-cache` — 40 pasos, 246 s, 0 reutilizados, `VERIFY OK`; Fingerprint: 0581a99038bf. `node scripts/kit-verificado.mjs estado --nivel aceptacion` confirma la huella.

## Notes
- Paso 3a autorizado: `core/agents/planner.md`, `follow` → `load`; 7220 bytes; suites y verify completo pasaron. Estado reconstruido antes de editar: 9 archivos de producto modificados, registro del cambio sin seguimiento.
- Pi: ejecuciones de subagente no verificadas de forma independiente; la verificación final se ejecutó directamente y su huella coincide.
- Devuelto: defecto — tramo 1 — `core/references/planner/atascos.md`, A1: no menciona `executor: planner` y exige mostrar fallando una prueba defectuosa incluso cuando el defecto no está en una prueba; la corrección y muestra de la prueba deben ser condicionales.
- Devuelto: defecto — tramo 2 — `core/agents/planner.md`, A2: la excepción `request` no precisa petición explícita de `executor: planner` y amplía ambiguamente los permisos; ajustar sin crecer sobre 7235 bytes y actualizar la comprobación literal correspondiente.
- Checkpoint segmento 1: `atascos.md`, `paused-and-interrupted.md` y `review-extras.md`; autorización delimitada por cinco condiciones y vinculada en escalera/delegación, sin alterar límites/confirmaciones. `git diff --check` pasó (exit 0). Continuidad: avanzo a segmento 2 dentro de la misma historia aprobada.
- Segmento 2: la primera comprobación de tamaño falló a 7246 bytes; acorté la redacción sin perder las dos vías, y la comprobación repetida pasó (≤7235 bytes). `cmp templates/plan.md core/skills/plan-change/references/template.md` y verificación de segmento combinada pasaron (exit 0).
- Checkpoint segmento 2: `planner.md` y ambas plantillas actualizadas; las dos vías reconocidas, planner ≤7235 bytes y plantillas idénticas. Pruebas declaradas pasaron.
- Checkpoint segmento 3 / cierre de historia: `SKILL.md`, `references/rules.md` y `tools/verify/agent-contracts.sh` armonizados; suites y `./verify --sin-cache` pasaron. Cambios en el alcance aprobado; queda para revisión fresca del planificador.
- Resultado anterior devuelto por revisión: `revision-retorno.txt` indicó que A1 omitía `executor: planner` y hacía incondicional reparar/mostrar el test; A2 decía ambiguamente `request`.
- Reintento: A1 ahora nombra `executor: planner` y condiciona reparar/mostrar el test al caso en que el defecto esté en él. A2 exige solicitud explícita de ejecución por planner o regla 1; se actualizó el literal de `agent-contracts.sh`. Primer chequeo de tamaño excedió el máximo; redacción compactada a 7228 bytes y límite volvió a pasar.
- Segundo intento bloqueado tras dos fallos de `./verify --sin-cache`: el primero falló en 8k porque la compresión quitó el literal `You may create or edit only files`; restaurado el literal y verificado su presencia, el segundo falló en 8g porque planner.md ya no contiene `load `execute-plan`` (dice `follow`). El contrato 8g no se modificó. Según procedimiento, no hice un tercer intento; A4 pendiente y plan parcial, retomar ajustando redacción/límite y literal 8g, luego verificar de nuevo.
