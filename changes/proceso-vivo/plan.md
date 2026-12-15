---
status: approved
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 4a8221857dd94f61
memoria: 1
---
# Proceso vivo de exploración y ejecución

## Goal
Hacer utilizables y vigentes la información que recibe el builder y la vista que usa la persona para seguir el trabajo; validar el resultado con una tarea real, sin imponer documentos innecesarios.

## Request
1. «detenerme en lo que respecta al proceso de exploracion, entendimiento y generacion de los documentos para que el builder pueda trabajar»; que «sean instrumentos vivos», claros y eviten atascos.
2. «necesito avanzar y una validacion pequeña no me servira»: mejorar el flujo completo y validarlo con trabajo real representativo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | B15.4: A1, distinguir estado registrado de aceptación verificada en `avance.md` | in segment | segment 1 |
| 1 | B15.1: mapa de artefactos, fuentes y responsables | pending | tramo posterior por definir |
| 1 | B15.2 y B15.5: requisitos vigentes y actualización al cierre | pending | tramo posterior por definir |
| 1 | B15.3: contexto, decisiones y traspaso accionable al builder | pending | tramo posterior por definir |
| 1 | B15.4: línea de estado, actualización, bloqueos y recuperación | pending | tramo posterior por definir |
| 2 | B15.6: evaluación real con B04 y comparación disponible | pending | tramo posterior por definir |

## Exploration
- Proyecto de un repositorio; backlog `TODO.md`, B15 Must. B04 elegido con la persona como tarea posterior de evaluación; no se presupone su resultado. B01, B03, B05, B09 y B12 relacionados.
- `core/references/planner/planning.md` establece exploración; `core/skills/plan-change/` el traspaso; `core/references/planner/progress-report.md` indica que `state.json` no demuestra revisión ni aceptación independiente.
- `observability/progress/avance.mjs` traduce el estado `hecho` de `state.json` a «verificado» sin evidencia independiente; `docs/como-funciona.md` documenta esa etiqueta. `observability/progress/linea.mjs` infiere pasos de comandos exitosos; su corrección queda pendiente, no se modifica en este tramo.
- La auditoría `docs/investigaciones/auditoria-servicios-constructor.md` registra decisiones resueltas preguntadas de nuevo y pruebas que no cubrían el recorrido real; no demuestra una causa documental. `docs/evaluaciones/openspec/reporte.md`: piloto no ejecutado.
- Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/progress/linea.test.mjs tests/progress/avance.test.mjs`: 34/34 pasan; no valida sesiones reales. `./verify` no ejecutado durante planificación.
- `TODO.md` fue modificado en esta sesión y debe conservarse; la persona debe dejar una base limpia antes de lanzar el builder. `core/agents/planner.md` y `core/skills/plan-change/SKILL.md` están cerca de sus límites de tamaño.
- Superficie: Cambia `observability/progress/avance.mjs` (etiqueta), `tests/progress/avance.test.mjs` (contrato), `docs/como-funciona.md` (documentación). Puede cambiar `tests/progress/` si hay consumidores directos comprobados. No tocar `state.json`, su esquema, eventos, puertas, seguridad ni otros archivos de producto en este tramo. `verify` ejecuta `tests/progress/run.mjs`; las pruebas focalizadas de avance se ejecutan explícitamente.

## Evaluation
Reutilizar fuentes y crear especificación persistente solo cuando aporte valor evita burocracia; una vista derivada debe separar declaraciones de evidencia. El piloto OpenSpec no ofrece comparación ejecutada. Se eligió corregir primero una afirmación engañosa observable; los demás elementos permanecen en Coverage, sin considerarlos terminados.

## Decisions already taken
- Resuelto: proyecto de un repositorio; B15 es Must en su propia etapa.
- Resuelto: reutilizar documentación existente; no exigir PRD ni spec por cambio; especificación persistente solo cuando aporte valor.
- Resuelto: presentar estado desde registros existentes distinguiendo declaraciones y verificación; evaluar con B04 como trabajo real posterior.
- Executor: builder, porque hay código y varios objetivos, y el tramo tiene contexto, alcance y comprobaciones ejecutables sin credenciales ni despliegue.

## Scope
Tramo activo: `observability/progress/avance.mjs`, `tests/progress/avance.test.mjs`, `docs/como-funciona.md`; y registros `changes/proceso-vivo/`, incluido `avance.md` generado. Modificar la aserción existente que exige «verificado» solo para sustituir ese contrato por la etiqueta acordada, conservando las demás garantías. No completar B15 a partir de este tramo.

## Verification
`TMPDIR=/tmp ./verify` — aceptación final del plan; no sustituye la evaluación real B15.6. Si falta evidencia válida de sesión real, permanece pendiente y no se declara mejora demostrada.

## Steps
### Segment 1 — Story: estado registrado sin falsa aceptación
Context: `observability/progress/avance.mjs:10` usa `ETIQUETA.hecho`; `tests/progress/avance.test.mjs:83` prueba la regeneración desde `state.json`; `docs/como-funciona.md:32` describe el significado anterior.
Edge cases: sin estado, paso declarado, estado pausado o devuelto y fallo de escritura mantienen su comportamiento; no inventar verificación independiente.
Contracts to keep: origen `state.json`, pasos declarados, formato y generación automáticos; no cambiar registros ni relajar pruebas ajenas a la etiqueta.
Concrete example of the expected result: `state.json` con tramo `hecho` produce «hecho (registrado)», no «verificado»; un paso `[x]` sigue siendo declarado por el builder.
Do not touch: `observability/progress/linea.mjs`, otros esquemas, capturas, puertas y archivos fuera de Scope.
Files: `observability/progress/avance.mjs`, `docs/como-funciona.md`, `tests/progress/avance.test.mjs`.
WHEN el harness registra un tramo como hecho THEN `avance.md` muestra «hecho (registrado)» sin afirmar que la aceptación fue verificada independientemente (A1).
Acceptance:
- A1: etiqueta y documentación distinguen estado registrado de aceptación; check with `node --test tests/progress/avance.test.mjs`; expect exit 0.
TODO:
- [ ] 1.1 Cambia la aserción existente para exigir «hecho (registrado)» y comprueba que falle antes de cambiar producto (A1). Check: `node --test tests/progress/avance.test.mjs`; expect exit distinto de 0 por etiqueta.
- [ ] 1.2 Corrige la etiqueta y su comentario en `observability/progress/avance.mjs` (A1). Check: `node --test tests/progress/avance.test.mjs`; expect exit 0.
- [ ] 1.3 Actualiza `docs/como-funciona.md` para distinguir registro y aceptación independiente (A1). Check: `rg -n 'hecho \(registrado\)' docs/como-funciona.md`; expect exit 0.
Segment verification: `node --test tests/progress/avance.test.mjs` — level 1; exit 0; covers A1.

## Evidence

## Notes
