---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 4
type: code
memoria: 1
approved_hash: 801aa136f7a650ed
---
# Proceso vivo de exploración y ejecución

Excepción de tamaño: cuatro tramos históricos del mismo cambio, revisados individualmente; se conserva contexto y Coverage. Las historias son independientes y se revisan por tramo, sin continuity.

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
| 1 | B15.2 y B15.5: A2, fuente vigente y cambios propuestos hasta el cierre | done | tramo-2.md |
| 1 | B15.3: contexto, decisiones y traspaso accionable al builder | pending | tramo posterior por definir |
| 1 | B15.4: A3, línea de estado sin inferir pasos por comandos | done | tramo-3.md |
| 1 | B15.4: A4, total de tramos conocido o explícitamente desconocido | done | tramo-4.md |
| 1 | B15.4: actualización, bloqueos y recuperación restantes | pending | tramo posterior por definir |
| 2 | B15.6: evaluación real con B04 y comparación disponible | pending | tramo posterior por definir |

## Exploration
- Proyecto de un repositorio; backlog `TODO.md`, B15 Must. B04 elegido con la persona como tarea posterior de evaluación; no se presupone su resultado. B01, B03, B05, B09 y B12 relacionados.
- `core/references/planner/planning.md` establece exploración; `core/skills/plan-change/` el traspaso; `core/references/planner/progress-report.md` indica que `state.json` no demuestra revisión ni aceptación independiente.
- `observability/progress/avance.mjs` traduce el estado `hecho` de `state.json` a «verificado» sin evidencia independiente; `docs/como-funciona.md` documenta esa etiqueta. `observability/progress/linea.mjs` infiere pasos de comandos exitosos; su corrección queda pendiente, no se modifica en este tramo.
- La auditoría `docs/investigaciones/auditoria-servicios-constructor.md` registra decisiones resueltas preguntadas de nuevo y pruebas que no cubrían el recorrido real; no demuestra una causa documental. `docs/evaluaciones/openspec/reporte.md`: piloto no ejecutado.
- Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/progress/linea.test.mjs tests/progress/avance.test.mjs`: 34/34 pasan; no valida sesiones reales. `./verify` no ejecutado durante planificación.
- `TODO.md` fue modificado en esta sesión y debe conservarse; la persona debe dejar una base limpia antes de lanzar el builder. `core/agents/planner.md` y `core/skills/plan-change/SKILL.md` están cerca de sus límites de tamaño.
- Superficie: historial en `tramo-1.md`, `tramo-2.md`, `tramo-3.md`; inventario observado en `mapa.md`, aún no validado en sesión real. El flujo de traspaso existente se documenta en `core/skills/plan-change/references/{records,segments,ticket}.md`; 19 pruebas relacionadas pasan, pero son estáticas y no prueban entrega real de contexto. No se atribuye una causa sin evidencia.
- Tramo 4: `tramosDelPlan` en `observability/progress/avance.mjs` devuelve secciones numeradas; tanto `avance.mjs` como `linea.mjs` usan su cantidad como total. Con solo Segment 3, el fixture integrado de `tests/progress/linea.test.mjs` exige por error «tramo 3 de 1». Consumidores: `kit estado`, `avance.md`, `tests/progress/run.mjs`. Línea base de progreso: 27/27 pasan; incluye la expectativa incorrecta. No cambiar eventos, esquema ni captura.

## Evaluation
Reutilizar fuentes y crear especificación persistente solo cuando aporte valor evita burocracia; una vista derivada debe separar declaraciones de evidencia. El piloto OpenSpec no ofrece comparación ejecutada. Se eligió corregir primero una afirmación engañosa observable; los demás elementos permanecen en Coverage, sin considerarlos terminados.

## Decisions already taken
- Resuelto: proyecto de un repositorio; B15 es Must en su propia etapa.
- Resuelto: reutilizar documentación existente; no exigir PRD ni spec por cambio; especificación persistente solo cuando aporte valor.
- Resuelto: presentar estado desde registros existentes distinguiendo declaraciones y verificación; evaluar con B04 como trabajo real posterior.
- Executor: builder, porque hay código y varios objetivos, y el tramo tiene contexto, alcance y comprobaciones ejecutables sin credenciales ni despliegue.

## Scope
Tramo 4: `observability/progress/avance.mjs`, `observability/progress/linea.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/linea.test.mjs` y registros `changes/proceso-vivo/`. Se autoriza cambiar la aserción existente que exige «tramo 3 de 1» y solo las demás afectadas por A4; conservar contratos vecinos. No tocar esquemas, captura, instrucciones del builder, backlog ni `verify`. Tramos anteriores en `tramo-1.md`, `tramo-2.md` y `tramo-3.md`.

## Verification
`TMPDIR=/tmp ./verify` — aceptación final del plan; no sustituye la evaluación real B15.6. Si falta evidencia válida de sesión real, permanece pendiente y no se declara mejora demostrada.

## Steps
Tramo 1 completado: [tramo-1.md](tramo-1.md).

Tramo 2 completado: [tramo-2.md](tramo-2.md).

Tramo 3 completado: [tramo-3.md](tramo-3.md).

### Segment 4 — Story: total de tramos sin información falsa
Context: `observability/progress/avance.mjs:37` combina el plan y archivos de tramo; un conjunto incompleto puede contener solo el tramo 3. `linea.mjs` y `avance.mjs` imprimen el número de secciones como si fuera un total completo.
Edge cases: tramos consecutivos desde 1, solo 3, hueco entre 1 y 3, activo ausente, plan no segmentado, duplicado reemplazado por archivo. Nunca asumir que los faltantes no existen.
Contracts to keep: declaraciones A3 y privacidad, estado y actividad, capturas y esquema, pasos, y renderizado de tramos completos.
Do not touch: eventos, capturas, instrucciones del builder, backlog y `verify`.
Concrete example of the expected result: solo Segment 3 muestra «tramo 3 · total sin dato», nunca «tramo 3 de 1»; tramos 1 y 2 muestran «tramo 1 de 2».
Files: `observability/progress/avance.mjs`, `observability/progress/linea.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/linea.test.mjs`.
WHEN se consultan las vistas de un plan THEN muestran un total solo si las secciones identificadas son consecutivas desde 1 e incluyen el tramo activo; de otro modo indican total sin dato (A4).
Acceptance:
- A4: ambas vistas evitan total falso ante secciones incompletas y conservan el total en secciones consecutivas, incluido el flujo `kit-nota` y `kit estado`; check with `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs`; expect exit 0.
TODO:
- [ ] 4.1 Añadir regresiones para ambas vistas, conjunto con hueco y tramo activo ausente; actualizar la aserción que exige «3 de 1» (A4); Check: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs`; expect exit distinto de 0 por las nuevas aserciones antes de editar producto.
- [ ] 4.2 Calcular total conocido solo con secciones consecutivas desde 1 que incluyan el activo; en otro caso mostrar total sin dato en ambas vistas (A4); Check: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs`; expect exit 0.
- [ ] 4.3 Comprobar dependientes sin cambiar captura ni contratos vecinos (A4); Check: `node tests/progress/run.mjs`; expect exit 0.
Segment verification: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — level 1; exit 0; covers A4.

## Evidence
Evidencia histórica completa en `historial.md` y `tramo-1.md` a `tramo-3.md`; tramo 3 revisado APPROVED, huella 9ec7a3358d10.
- 4.1: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — la nueva regresión de `avance.md` con activo 3 ausente y secciones 1 y 2 falló antes de corregir producto (mostraba «Tramo 1 de 2»); tras la corrección, prueba y suite pasan.
- 4.2 y verificación del tramo: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — 30/30 pasan; ambas vistas expresan «total sin dato» si faltan secciones o el activo y mantienen el total en tramos consecutivos, incluido `kit-nota` y `kit estado`.
- 4.3: `node tests/progress/run.mjs` — 45 casos pasan; dependientes, captura y contratos vecinos conservados.
- `git diff --check` — pasa.
- `./verify --cambios` — VERIFY OK; Fingerprint: 7e02e1d3a13b.
- `TMPDIR=/tmp ./verify` — VERIFY OK; Fingerprint: 7e02e1d3a13b.

## Notes
Los tramos 1–3 fueron revisados APPROVED; su historial íntegro se conserva en `historial.md`. Evaluación real B15.6 pendiente.
Checkpoint tramo 4: cambios en `observability/progress/avance.mjs`, `observability/progress/linea.mjs`, `tests/progress/avance.test.mjs` y `tests/progress/linea.test.mjs`; regresión A4 constatada antes del cambio. Pruebas de tramo 29/29, dependientes 45 casos, `git diff --check` y `./verify --cambios` pasan (b670f869dc82). No se tocaron captura, esquema ni contratos vecinos; la validación real B15.6 sigue pendiente.
Devuelto: defecto — tramo 4 — A4: `avanceTexto` usa escapes dobles en el literal regex y no extrae `segment:`; con activo 3 y secciones 1 y 2 muestra incorrectamente «Tramo 1 de 2» y «Tramo 2 de 2» en vez de «total sin dato». Reproducido independientemente; las pruebas verdes no cubren el activo ausente con secciones consecutivas en `avance.md`.
La primera invocación de escalera registró erróneamente `clase=plan` por omitir `motivo=verify` en el retorno del revisor; se corrigió el retorno y la clasificación posterior es `clase=tarea`, paso 1. No fue un intento adicional del builder. Base de producto con cuatro archivos modificados; se conserva el diff para el relanzamiento. Punto de control f757345 confirmado por la persona; árbol limpio antes de reanudar.
Checkpoint relanzamiento: corregido el extractor `segment:` de `avanceTexto` y añadida regresión para activo ausente con secciones 1 y 2; se conserva el arreglo previo de cuatro archivos. La regresión falló antes de arreglarse y luego pasaron 30/30 pruebas del tramo, 45 casos dependientes, `git diff --check`, `./verify --cambios` y `TMPDIR=/tmp ./verify` (7e02e1d3a13b). Riesgo residual: la validación real B15.6 sigue pendiente.
Devuelto segundo intento — A4: el extractor de `avanceTexto` busca `segment:` también después del frontmatter. Reproducido con frontmatter sin `segment:`, ejemplo de código `segment: 3` y secciones consecutivas 1 y 2: muestra «total sin dato» en vez de «de 2»; `kit estado` usa el frontmatter real. Las pruebas 30/30 no cubren este caso.
Rescate 3a: dos rechazos del mismo extractor de `segment:`; corrección mínima por planner dentro de Scope, usando el parser compartido y una regresión sin debilitar pruebas. La nueva regresión falló antes de corregir. Tras la corrección: 31/31, `git diff --check` y `TMPDIR=/tmp ./verify` (17 pasos ejecutados y 23 reutilizados) pasan; huella f28f84a973d7, nivel aceptación. Las causas últimas de las omisiones de prueba no están demostradas.
Revisión: APPROVED tramo 4 — A4, alcance y contratos revisados; no demuestra uso en sesión real. B15.1, B15.3, B15.4 restante y B15.6 siguen pendientes.
