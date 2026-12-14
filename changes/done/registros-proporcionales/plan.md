---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/registros-proporcionales
base: main
repos: [.]
executor: planner
segment: 2
continuity: continuous
type: code
approved_hash: e27a5ad77932f2e9
memoria: 1
---
# Registros de decisiones proporcionales

Excepción de tamaño: conservar contexto, segmentos e historial verificable.

## Goal
B05.4 — Reducir documentación obligatoria del planner: permitir registrar decisiones claras y trazables en el plan sin `decisions.md` cuando no se usen IDs, preservando notas y garantías.

## Request
1. Limitar la documentación solicitada al planner sin cambiar las instrucciones internas del builder, conforme a D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: registros opcionales y continuidad | done | segment 1 |
| 1 | A2: plantillas coherentes | done | segment 2 |

## Exploration
Aprobadas D-01 y D-02; Don Financio diferido. `core/skills/plan-change/SKILL.md:59` exige registros; `references/records.md:43` admite `Resuelto:` sin archivo. `runtime/kit-run.mjs:592` entrega registro si existe; `tools/run/escalera.mjs:11` admite decisión en plan. `scripts/review-plan.mjs:42` advierte IDs sin archivo; `tests/review-plan/decisiones.test.mjs` cubre ambos casos. `tools/check/memoria.mjs:65` usa `notes.md`. Plantillas 3066/3072 bytes; skill 6117/6144. Línea base `node --test tests/review-plan/decisiones.test.mjs tests/planner-validation/handoff-documents.test.mjs` pasó 17/17; no corrió `./verify`. Sin sesión real.
Superficie: Cambia skill de planificación, referencia de registros, ambas plantillas idénticas y pruebas nuevas. Puede afectar redacción de planes y revisión, sin cambiar parsers, runtime o protocolo builder. No tocar `core/agents/`, `tools/`, `runtime/`, pruebas existentes, backlog, otros proyectos ni `verify`.

Tramo 1 resuelto; historial en `notes.md`. Tramo 2: `tests/kit-scope/alcance.test.mjs:89` exige placeholder terminal; `scripts/review-plan.mjs:201` exige `Concrete example of the expected result`. Plantillas actuales 3060/3072 bytes incumplen ambos. Persona autorizó revisar tras dos fallos de `verify`; esto no reinicia intentos ni autoriza ejecutar.

## Evaluation
Registro en plan evita archivos vacíos; notas siguen por continuidad y memoria. IDs requieren registro; no borrar históricos. Dos segmentos por límite de archivos. Riesgo alto; sin sesión real. Sin UI.

## Decisions already taken
- D-01, D-02
- Executor: planner por solicitud expresa de la persona (D-04), corrección mínima 3a; historial en `notes.md`.

## Scope
`core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/records.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`, `tests/planner-validation/decisiones-opcionales.test.mjs`, `tests/planner-validation/plantillas-decisiones-opcionales.test.mjs`, `changes/registros-proporcionales/` y su `notes.md`. Solo comprobación, sin modificar: `tests/builder-contract.mjs`. No tocar builder, `core/agents/`, parsers, runtime, pruebas anteriores al cambio, backlog, otros proyectos ni `verify`. No borrar históricos ni alterar contratos de IDs.

## Verification
`node --test tests/planner-validation/decisiones-opcionales.test.mjs tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/review-plan/decisiones.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs && ./verify` — regresión y aceptación completas; exit 0.

## Steps
### Segment 1 — Story: elegir registro proporcional
Context: `core/skills/plan-change/SKILL.md:59` exige registros; `core/skills/plan-change/references/records.md:43` ya admite decisiones en el plan. `tests/review-plan/decisiones.test.mjs` comprueba ambos formatos. Prueba nueva en inglés, sin editar existentes.
Edge cases: plan sin decisiones o sin IDs; IDs con archivo; decisiones activas, sustituidas o revocadas; continuidad, memoria, aprobaciones y tickets. No borrar históricos.
Contracts to keep: `notes.md` se mantiene; decisión sin archivo queda en plan bajo `Resuelto:` con razón y trazabilidad suficiente, sin IDs que requieran archivo; si se citan IDs existe registro correspondiente y controles actuales; no alterar reglas del builder, parser ni aprobación.
Concrete example of the expected result: un cambio sencillo registra decisión y razón en `Resuelto:` del plan y mantiene `notes.md`, sin archivo `decisions.md` ni cita de ID; otro con `D-01` conserva su registro y controles.
Do not touch: ver exclusiones en Scope y plantillas reservadas para segmento 2.
Files: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/records.md`, `tests/planner-validation/decisiones-opcionales.test.mjs`, `tests/builder-contract.mjs` (solo comprobación, no editar).
WHEN el planner prepara un plan sin IDs THEN puede registrar decisiones trazables en el plan sin crear un archivo separado (A1). Restablecer las frases literales exigidas por `tests/builder-contract.mjs` en la sección de revisión y por `tests/planner-validation/decisiones-opcionales.test.mjs`, y compensar bytes mediante redacción equivalente sin suprimir controles; comprobar ambas suites juntas antes de `./verify`. No modificar pruebas.
Acceptance:
- A1: skill y referencia permiten decisiones en plan sin IDs ni archivo, preservan razón, historial y notas de continuidad; IDs requieren registro y controles existentes. Check with `node --test tests/planner-validation/decisiones-opcionales.test.mjs tests/review-plan/decisiones.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/decisiones-opcionales.test.mjs`; esperado exit distinto de 0 tras crear prueba en inglés y antes de editar la guía, por aserción de regla ausente (no archivo inexistente o idioma).
TODO:
- [ ] 1.1 Crear regresión en inglés `tests/planner-validation/decisiones-opcionales.test.mjs`; Check: `node --test tests/planner-validation/decisiones-opcionales.test.mjs`; expect exit distinto de 0 por aserción de regla ausente.
- [ ] 1.2 Ajustar skill y referencia de registros; Check: `node --test tests/planner-validation/decisiones-opcionales.test.mjs`; expect exit 0.
- [ ] 1.3 Restaurar frases y mantener límite sin debilitar controles; Check: `node tests/builder-contract.mjs && node --test tests/planner-validation/decisiones-opcionales.test.mjs tests/review-plan/decisiones.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
Segment verification: `node tests/builder-contract.mjs && node --test tests/planner-validation/decisiones-opcionales.test.mjs tests/review-plan/decisiones.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: mantener plantillas coherentes
Context: `core/skills/plan-change/references/template.md:67` y `templates/plan.md:67` son idénticas y exigen citar IDs en archivo. A1 permite decisiones en plan sin IDs; prueba nueva separada.
Edge cases: IDs, sin IDs, plantillas divergentes o mayores de 3072 bytes, alcance ampliable y nombres de campos exigidos por revisor; conservar las demás instrucciones.
Contracts to keep: plantillas idénticas y ≤3072 bytes; línea `Scope ampliable` termina en `<...>` con rutas aprobadas y nombra cinco clases; campo literal `Concrete example of the expected result:`; IDs, notas, alcance y builder sin cambios. No debilitar pruebas.
Concrete example of the expected result: ambas plantillas permiten decisión trazable en plan sin registro, o cita de ID con registro, sin instrucciones contradictorias.
Do not touch: skill, referencia de registros y exclusiones de Scope.
Files: `core/skills/plan-change/references/template.md`, `templates/plan.md`, `tests/planner-validation/plantillas-decisiones-opcionales.test.mjs`; solo ejecutar, sin modificar: `tests/kit-scope/alcance.test.mjs`, `tests/review-plan/tramo-listo.test.mjs`.
WHEN se usa la plantilla THEN describe las dos formas de conservar decisiones sin exigir un archivo innecesario (A2).
Acceptance:
- A2: plantillas idénticas y dentro del límite distinguen decisiones en plan sin IDs de citas con registro, sin perder contenido ni garantías. Check with `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs`; esperado exit distinto de 0 tras crear prueba en inglés y antes de editar plantillas, por aserción de regla ausente (no archivo inexistente o idioma).
TODO:
- [ ] 2.1 Crear regresión en inglés `tests/planner-validation/plantillas-decisiones-opcionales.test.mjs`; Check: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs`; expect exit distinto de 0 por aserción de regla ausente.
- [ ] 2.2 Ajustar ambas plantillas idénticas sin superar topes; Check: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- [ ] 2.3 Agregar aserción del campo literal en ambas plantillas; Check: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs`; expect exit 1 por campo faltante.
- [ ] 2.4 Restaurar campo y placeholder sin pérdida; Check: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/tramo-listo.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/tramo-listo.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A2.

## Evidence
- D-04: 3a en dos plantillas; 3069 bytes idénticas. Checks focalizados 76/76 y contrato builder: exit 0; Verification declarada: 33/33 y `./verify` OK, 23 pasos ejecutados, 17 reutilizados; Fingerprint: a5458f183ea7. `kit-verificado` confirma aceptación en la misma huella.
- Corrección manual de la persona: `SKILL.md` 6142/6144 bytes. `node tests/builder-contract.mjs && node --test tests/planner-validation/decisiones-opcionales.test.mjs tests/review-plan/decisiones.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs`: exit 0; 31/31 pruebas y contrato aprobados. `TMPDIR=/tmp ./verify`: exit 0; 24 pasos ejecutados, 16 reutilizados; Fingerprint: e0c4be0f5154. A2 sin implementar.
- 1.1 — `node --test tests/planner-validation/decisiones-opcionales.test.mjs` — exit 0 (5 tests passed).
- 1.2 — `node --test tests/planner-validation/decisiones-opcionales.test.mjs` — exit 0 (5 tests passed).
- 2.1 — `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs` antes de editar plantillas — exit 1; ambas aserciones fallaron porque faltaban reglas para decisiones sin IDs y registro para IDs.
- 2.2 — `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/context-size/sizes.test.mjs` — exit 0 (11/11). Plantillas iguales, 3055 bytes cada una.
- 2.4 — `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/tramo-listo.test.mjs tests/context-size/sizes.test.mjs` — exit 0 (72/72); ambas plantillas idénticas, 3064 bytes.

## Notes
- Revisión del diff: A1 y A2 cubiertos, plantillas iguales y contratos conservados; sin cambios a pruebas anteriores. Sesión real pendiente. 3a aplicado a solicitud expresa (D-04).
- Historial completo del tramo 1 en `changes/registros-proporcionales/notes.md`; A1 revisado y resuelto tras corrección manual; pruebas estáticas, sesión real pendiente.
- Falla antes 2.1: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs` — exit 1; failed with assertion errors for the missing no-ID `Resuelto:` guidance and ID registry rule (not missing files/language).
- Segmento 2 checkpoint: añadida prueba inglesa y ajustadas solo ambas plantillas, conservando paridad (3060 bytes cada una) y controles de ID/historial. Comprobación de tramo pasó 11/11; Verification no completó.
- Historial de ambos intentos y verificaciones del tramo 2 en `changes/registros-proporcionales/notes.md`; la persona autorizó corrección 3a del planner (D-04).
- Diferencias del tramo 1 y salida del segundo bloqueo conservadas en `changes/registros-proporcionales/notes.md`.
