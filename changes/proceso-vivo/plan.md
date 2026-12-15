---
status: approved
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 2
type: code
memoria: 1
approved_hash: 5f624fc32a3e24b0
---
# Proceso vivo de exploración y ejecución

Excepción de tamaño: preservar solicitud, Coverage, evidencia y contexto del tramo anterior junto al siguiente tramo ejecutable.

## Goal
Hacer utilizables y vigentes la información que recibe el builder y la vista que usa la persona para seguir el trabajo; validar el resultado con una tarea real, sin imponer documentos innecesarios.

## Request
1. «detenerme en lo que respecta al proceso de exploracion, entendimiento y generacion de los documentos para que el builder pueda trabajar»; que «sean instrumentos vivos», claros y eviten atascos.
2. «necesito avanzar y una validacion pequeña no me servira»: mejorar el flujo completo y validarlo con trabajo real representativo.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | B15.4: A1, distinguir estado registrado de aceptación verificada en `avance.md` | done | tramo-1.md |
| 1 | B15.1: mapa de artefactos, fuentes y responsables | pending | tramo posterior por definir |
| 1 | B15.2 y B15.5: A2, fuente vigente y cambios propuestos hasta el cierre | in segment | segment 2 |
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
- Superficie: tramo 1 y evidencia conservadas en `tramo-1.md`. Tramo 2: Cambia `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md` y una prueba nueva. Consumidores: skill de planificación y pruebas `tests/planner-validation/`; `tools/verify/operating-contract.sh` comprueba frases de `planning.md`. No tocar plantillas, builder, instaladores ni `verify`. Línea base focalizada del tramo 2: pruebas de exploración, propósito, documentación y contexto mínimo 13/13; evidencia estática, no sesión real.

## Evaluation
Reutilizar fuentes y crear especificación persistente solo cuando aporte valor evita burocracia; una vista derivada debe separar declaraciones de evidencia. El piloto OpenSpec no ofrece comparación ejecutada. Se eligió corregir primero una afirmación engañosa observable; los demás elementos permanecen en Coverage, sin considerarlos terminados.

## Decisions already taken
- Resuelto: proyecto de un repositorio; B15 es Must en su propia etapa.
- Resuelto: reutilizar documentación existente; no exigir PRD ni spec por cambio; especificación persistente solo cuando aporte valor.
- Resuelto: presentar estado desde registros existentes distinguiendo declaraciones y verificación; evaluar con B04 como trabajo real posterior.
- Executor: builder, porque hay código y varios objetivos, y el tramo tiene contexto, alcance y comprobaciones ejecutables sin credenciales ni despliegue.

## Scope
Tramo 2: `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md`, prueba nueva `tests/planner-validation/requisitos-vigentes.test.mjs` y registros `changes/proceso-vivo/`. No modificar pruebas existentes, plantillas, instrucciones internas del builder, fuentes de proyectos reales, backlog ni verificación. Conservar los cambios del tramo 1 documentados en `tramo-1.md`; no completar B15 a partir de este tramo.

## Verification
`TMPDIR=/tmp ./verify` — aceptación final del plan; no sustituye la evaluación real B15.6. Si falta evidencia válida de sesión real, permanece pendiente y no se declara mejora demostrada.

## Steps
Tramo 1 completado: [tramo-1.md](tramo-1.md).

### Segment 2 — Story: requisitos vigentes y cambios claros
Context: `core/references/planner/planning.md:7` exige contrastar fuentes existentes y `:24` conserva solicitud y cobertura al cambiar resultados; `core/skills/plan-change/references/rules.md:34` define contexto mínimo para builder.
Edge cases: fuente vigente inexistente o contradictoria; cambio propuesto no aprobado; implementación parcial; cambio aprobado pero no verificado; documentación ya suficiente; autorización para crear documentación nueva.
Contracts to keep: no exigir PRD o spec por cambio; reutilizar fuentes suficientes; no inventar estado, sobrescribir decisiones o actualizar como vigente lo no verificado; conservar alcance, puertas, permisos y aceptación.
Concrete example of the expected result: README dice A y se propone B; el plan identifica fuente y A confirmado, describe B como propuesto y su aceptación; tras implementación y revisión la fuente se actualiza conforme a permisos, o se deja pendiente explícito, sin presentar B antes como vigente.
Do not touch: fuentes reales de proyectos, plantillas, instrucciones internas del builder, pruebas existentes y archivos fuera de Scope.
Files: `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/requisitos-vigentes.test.mjs`.
WHEN el planner explora, prepara el traspaso y cierra un cambio THEN distingue la fuente vigente contrastada de los cambios propuestos y conserva una actualización trazable y autorizada (A2).
Acceptance:
- A2: las referencias indican localizar y contrastar la fuente existente, registrar estado conocido y dudas, enlazar fuente y cambio propuesto con aceptación en el traspaso, y actualizar solo tras evidencia y permisos o dejar pendiente; no imponer archivos, duplicación ni debilitar garantías; check with `node --test tests/planner-validation/requisitos-vigentes.test.mjs`; expect exit 0.
TODO:
- [ ] 2.1 Crear regresión que falle por ausencia de A2 antes de cambiar referencias. Check: `node --test tests/planner-validation/requisitos-vigentes.test.mjs`; expect exit distinto de 0 por aserción.
- [ ] 2.2 Precisar exploración y cierre en `core/references/planner/planning.md` (A2). Check: `node --test tests/planner-validation/requisitos-vigentes.test.mjs`; expect exit distinto de 0 mientras falte traspaso.
- [ ] 2.3 Precisar vínculo accesible al builder en `core/skills/plan-change/references/rules.md` (A2). Check: `node --test tests/planner-validation/requisitos-vigentes.test.mjs`; expect exit 0.
- [ ] 2.4 Comprobar regresiones vecinas (A2). Check: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/contexto-minimo-builder.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/requisitos-vigentes.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/contexto-minimo-builder.test.mjs` — level 1; exit 0; covers A2.

## Evidence
- 1.1: Tras cambiar la aserción a `hecho (registrado)`, `node --test tests/progress/avance.test.mjs` falló solo en la etiqueta esperada («verificado»); prueba de regresión previa al cambio de producto.
- 1.2: `node --test tests/progress/avance.test.mjs` — 10/10 pasan con la etiqueta corregida.
- 1.3: `rg -n 'hecho \(registrado\)' docs/como-funciona.md` — encuentra la descripción que separa registro y verificación independiente.
- Verificación del tramo: `node --test tests/progress/avance.test.mjs` — 10/10 pasan.
- Verificación final declarada: `TMPDIR=/tmp ./verify` — VERIFY OK; fingerprint 43d2cb4b589c.

## Notes
Tramo 1 ejecutado y verificado; no se avanzó a los tramos pendientes. `./verify --cambios` también pasó (fingerprint 43d2cb4b589c).
Revisión: APPROVED — A1 cumple y diff dentro de Scope; comprobación del tramo 10/10, aceptación registrada fingerprint 43d2cb4b589c. Los cinco temas pendientes requieren definir el siguiente tramo; B15 no está terminado.
