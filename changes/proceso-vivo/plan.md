---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 3
type: code
memoria: 1
approved_hash: 8911c0cffb1bf5f9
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
| 1 | B15.2 y B15.5: A2, fuente vigente y cambios propuestos hasta el cierre | done | tramo-2.md |
| 1 | B15.3: contexto, decisiones y traspaso accionable al builder | pending | tramo posterior por definir |
| 1 | B15.4: A3, línea de estado sin inferir pasos por comandos | in segment | segment 3 |
| 1 | B15.4: actualización, bloqueos y recuperación restantes | pending | tramo posterior por definir |
| 2 | B15.6: evaluación real con B04 y comparación disponible | pending | tramo posterior por definir |

## Exploration
- Proyecto de un repositorio; backlog `TODO.md`, B15 Must. B04 elegido con la persona como tarea posterior de evaluación; no se presupone su resultado. B01, B03, B05, B09 y B12 relacionados.
- `core/references/planner/planning.md` establece exploración; `core/skills/plan-change/` el traspaso; `core/references/planner/progress-report.md` indica que `state.json` no demuestra revisión ni aceptación independiente.
- `observability/progress/avance.mjs` traduce el estado `hecho` de `state.json` a «verificado» sin evidencia independiente; `docs/como-funciona.md` documenta esa etiqueta. `observability/progress/linea.mjs` infiere pasos de comandos exitosos; su corrección queda pendiente, no se modifica en este tramo.
- La auditoría `docs/investigaciones/auditoria-servicios-constructor.md` registra decisiones resueltas preguntadas de nuevo y pruebas que no cubrían el recorrido real; no demuestra una causa documental. `docs/evaluaciones/openspec/reporte.md`: piloto no ejecutado.
- Línea base: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/progress/linea.test.mjs tests/progress/avance.test.mjs`: 34/34 pasan; no valida sesiones reales. `./verify` no ejecutado durante planificación.
- `TODO.md` fue modificado en esta sesión y debe conservarse; la persona debe dejar una base limpia antes de lanzar el builder. `core/agents/planner.md` y `core/skills/plan-change/SKILL.md` están cerca de sus límites de tamaño.
- Superficie: tramos previos y evidencia en `tramo-1.md` y `tramo-2.md`. Tramo 3: Cambia `observability/progress/linea.mjs`, `tests/progress/linea.test.mjs`, `docs/como-funciona.md`; consumidores `scripts/kit-status.mjs`, `scripts/kit.mjs`, `tests/progress/run.mjs`, `core/references/planner/progress-report.md`. No tocar eventos ni esquema, captura, builder, otros comandos o `verify`. Línea base `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs`: 23/23 pasan; cubre fixtures, no sesiones reales.

## Evaluation
Reutilizar fuentes y crear especificación persistente solo cuando aporte valor evita burocracia; una vista derivada debe separar declaraciones de evidencia. El piloto OpenSpec no ofrece comparación ejecutada. Se eligió corregir primero una afirmación engañosa observable; los demás elementos permanecen en Coverage, sin considerarlos terminados.

## Decisions already taken
- Resuelto: proyecto de un repositorio; B15 es Must en su propia etapa.
- Resuelto: reutilizar documentación existente; no exigir PRD ni spec por cambio; especificación persistente solo cuando aporte valor.
- Resuelto: presentar estado desde registros existentes distinguiendo declaraciones y verificación; evaluar con B04 como trabajo real posterior.
- Executor: builder, porque hay código y varios objetivos, y el tramo tiene contexto, alcance y comprobaciones ejecutables sin credenciales ni despliegue.

## Scope
Tramo 3: `observability/progress/linea.mjs`, `tests/progress/linea.test.mjs`, `docs/como-funciona.md` y registros `changes/proceso-vivo/`. Se autoriza adaptar aserciones existentes solo donde dependan de la inferencia sustituida; conservar y comprobar los demás contratos. No tocar esquemas, captura, instrucciones del builder, backlog ni `verify`. Tramos anteriores en `tramo-1.md` y `tramo-2.md`.

## Verification
`TMPDIR=/tmp ./verify` — aceptación final del plan; no sustituye la evaluación real B15.6. Si falta evidencia válida de sesión real, permanece pendiente y no se declara mejora demostrada.

## Steps
Tramo 1 completado: [tramo-1.md](tramo-1.md).

Tramo 2 completado: [tramo-2.md](tramo-2.md).

### Segment 3 — Story: progreso declarado sin inferencias falsas
Context: `observability/progress/linea.mjs:87` infiere pasos por coincidencia de comandos terminados; `scripts/kit-nota.mjs:4` registra `paso_iniciado` y `casilla_marcada` con ID de paso; `core/references/planner/progress-report.md:7` prohíbe inferir aceptación de comandos.
Edge cases: eventos ausentes, ID inexistente o de otro tramo, comandos repetidos, plan sin numeración explícita, paso declarado en curso o terminado, intentos ausentes y verify en curso; nunca inferir paso ni A# de un comando terminado.
Contracts to keep: una línea en español, sin imprimir comandos ni rutas; actividad, intentos, detección de verify, captura Pi/Codex/Claude y escritura limitada de `estado.txt` continúan; un paso declarado no acredita aceptación. `avance.md` no cambia.
Concrete example of the expected result: un comando exitoso sin eventos de paso produce «paso sin dato» y «A# sin dato»; `paso_iniciado` del paso 1.2 muestra paso 2 de 3 y sus A# como declaración, no verificación.
Do not touch: capturas, esquema de eventos, `avance.mjs`, builder y exclusiones en Scope.
Files: `observability/progress/linea.mjs`, `tests/progress/linea.test.mjs`, `docs/como-funciona.md`.
WHEN se consulta `kit estado` THEN el paso y sus A# provienen de eventos explícitos del builder para el tramo activo o se muestran sin dato, sin inferirlos de comandos (A3).
Acceptance:
- A3: eventos de paso explícitos se presentan como declarados; sin eventos válidos paso y A# son desconocidos aunque haya comandos exitosos; comandos y rutas no se imprimen y contratos vecinos se conservan; check with `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs`; expect exit 0.
TODO:
- [ ] 3.1 Añadir pruebas de A3 incluyendo comando exitoso sin eventos, evento válido, ID ajeno y privacidad; Check: `node --test tests/progress/linea.test.mjs`; expect exit distinto de 0 por las nuevas aserciones antes de editar producto.
- [ ] 3.2 Usar eventos de paso explícitos y actualizar solo aserciones que esperaban inferencia previa (A3); Check: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs`; expect exit 0.
- [ ] 3.3 Actualizar `docs/como-funciona.md` con origen, incertidumbre y carácter declarado (A3); Check: `git diff --check`; expect exit 0.
- [ ] 3.4 Comprobar dependientes `node tests/progress/run.mjs` (A3); Check: `node tests/progress/run.mjs`; expect exit 0.
Segment verification: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — level 1; exit 0; covers A3.

## Evidence
- 1.1: Tras cambiar la aserción a `hecho (registrado)`, `node --test tests/progress/avance.test.mjs` falló solo en la etiqueta esperada («verificado»); prueba de regresión previa al cambio de producto.
- 1.2: `node --test tests/progress/avance.test.mjs` — 10/10 pasan con la etiqueta corregida.
- 1.3: `rg -n 'hecho \(registrado\)' docs/como-funciona.md` — encuentra la descripción que separa registro y verificación independiente.
- Verificación del tramo: `node --test tests/progress/avance.test.mjs` — 10/10 pasan.
- Tramo 2, 2.1: `node --test tests/planner-validation/requisitos-vigentes.test.mjs` — falla inicialmente por aserciones A2 ausentes en ambas referencias; regresión previa al cambio.
- Tramo 2, 2.2: `node --test tests/planner-validation/requisitos-vigentes.test.mjs` — aún falla en la aserción de traspaso al builder, como se esperaba antes de completar las reglas A2.
- Tramo 2, 2.3: `node --test tests/planner-validation/requisitos-vigentes.test.mjs` — 3/3 pasan después de completar ambas referencias y ajustar las aserciones al texto explícito.
- Tramo 2, 2.4: `node --test tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/contexto-minimo-builder.test.mjs` — 13/13 pasan.
- 3.1: `node --test tests/progress/linea.test.mjs` — regresión de flujo real nueva: antes de corregir, `kit-nota start 3.1` registraba el evento desde `tramo-3.md`, pero `kit estado` decía `paso sin dato`; el comando falló por la aserción A3, como se esperaba. Tras corregir, 17/17 pasan.
- 3.2: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — 27/27 pasan; el flujo real de `kit-nota start 3.1` y `kit estado` con `tramo-3.md` muestra `paso 1 de 1 · A3 · declarado`; contratos vecinos conservados.
- 3.3: `git diff --check` — pasa sin errores de whitespace; documentación aclara que `tramo-N.md` reemplaza la sección del mismo tramo para `kit-nota` y `kit estado`.
- 3.4: `node tests/progress/run.mjs` — 45 casos pasan; dependientes y captura Claude/Codex/Pi conservados.
- Verificación de segmento: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — 26/26 pasan.
- `./verify --cambios` — VERIFY OK; Fingerprint: a909bbf7aa11.
- Verificación del plan: `TMPDIR=/tmp ./verify` — VERIFY OK; Fingerprint: a909bbf7aa11.
- Verificación del tramo: `node --test tests/planner-validation/requisitos-vigentes.test.mjs tests/planner-validation/exploration.test.mjs tests/planner-validation/project-purpose.test.mjs tests/planner-validation/documentacion-cierre-backlog.test.mjs tests/planner-validation/contexto-minimo-builder.test.mjs` — 16/16 pasan.
- `./verify --cambios` — VERIFY OK; Fingerprint: ed70c8573b3f.
- `git diff --check` — pasa sin errores de whitespace.
- Verificación histórica del tramo 1: `TMPDIR=/tmp ./verify` — VERIFY OK; fingerprint 43d2cb4b589c. No es evidencia del árbol del tramo 2.
- Relanzamiento tramo 3: `node --test tests/progress/linea.test.mjs tests/progress/avance.test.mjs` — 27/27 pasan, incluido flujo con plan+`tramo-3.md`, `kit-nota start 3.1` y `kit estado` mostrando paso/A3 declarados.
- Relanzamiento tramo 3: `node tests/progress/run.mjs` — 45 casos pasan.
- Relanzamiento tramo 3: `git diff --check` — pasa.
- Relanzamiento: `./verify --cambios` — VERIFY OK, Fingerprint: 9ec7a3358d10.
- Verificación final: `TMPDIR=/tmp ./verify` — VERIFY OK, Fingerprint: 9ec7a3358d10.

## Notes
Tramo 1 ejecutado y verificado; no se avanzó a los tramos pendientes. `./verify --cambios` también pasó (fingerprint 43d2cb4b589c).
Revisión: APPROVED — A1 cumple y diff dentro de Scope; comprobación del tramo 10/10, aceptación registrada fingerprint 43d2cb4b589c. Los cinco temas pendientes requieren definir el siguiente tramo; B15 no está terminado.
Tramo 2 intento 1: bloqueo ENV por cambios del tramo 1 sin commit; no se inició A2. La persona confirmó esos cambios; `git status` muestra solo registros bajo `changes/proceso-vivo/`; comprobaciones A2 aún no ejecutadas. Causa resuelta, sin borrar historial.
Tramo 2, 2.1: la prueba nueva falló por aserciones, verificando ausencia de requisitos A2 antes de editar referencias. En 2.2, falló aún la aserción del traspaso al builder; esperado hasta completar rules.md. La primera pasada de 2.3 reveló términos de prueba más estrictos que el texto equivalente; se alinearon aserciones con el requisito, y la comprobación pasó.
Checkpoint tramo 2 completado: se modificaron `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md` y se añadió `tests/planner-validation/requisitos-vigentes.test.mjs`; A2 diferencia estado vigente de propuesta y actualización con evidencia/permisos. Pruebas del tramo 16/16 y `./verify --cambios` pasan (ed70c8573b3f). `TMPDIR=/tmp ./verify` no se ejecutó porque corresponde a aceptación final; B15.6 permanece pendiente.
Tramo 3, 3.1: añadidas pruebas A3 para comandos sin eventos de paso, paso explícito válido, IDs inexistentes/ajenos y privacidad; la prueba falló en las 3 nuevas aserciones (13/16), demostrando el defecto antes de editar producto.
Checkpoint tramo 3 completado: `observability/progress/linea.mjs` usa solo eventos explícitos del builder, `tests/progress/linea.test.mjs` cubre declaraciones, desconocidos, IDs fuera de tramo y privacidad, y `docs/como-funciona.md` aclara origen/limitaciones. Pruebas del tramo 26/26, dependientes 45 casos, `./verify --cambios` y `TMPDIR=/tmp ./verify` pasan (a909bbf7aa11). No se probó una sesión real; B15.6 y el resto de Coverage pendientes siguen sin demostración ni cambios en este tramo.
Revisión: APPROVED tramo 2 — A2 cumple en las referencias; comprobación independiente 16/16, nivel rápida con fingerprint ed70c8573b3f. Pruebas estáticas: no demuestran aplicación real; evaluación y verify final siguen pendientes.
Devuelto: defecto — tramo 3 — A3: con pasos en `tramo-3.md`, `kit-nota` puede registrar 3.1 pero `linea.mjs` solo lee `plan.md`; reproduce `tramo 3 de 1 · paso sin dato` pese a evento válido. El flujo segmentado real no cumple A3; conservar contratos y cobertura existentes.
Punto de control f150d2a confirmado por la persona; historial previo preservado. Relanzamiento tramo 3: prueba integrada falla antes de la corrección con `paso sin dato` pese a `kit-nota start 3.1`; `kit estado` ahora comparte la lectura de `tramo-N.md` con `kit-nota`. Checkpoint: cambios en `observability/progress/linea.mjs`, `tests/progress/linea.test.mjs`, `docs/como-funciona.md` y registros del cambio; 27/27 pruebas de segmento, 45 dependientes, `./verify --cambios` y verificación final pasan (9ec7a3358d10). No se probó una sesión real; B15.6 y elementos restantes de Coverage siguen pendientes.
Revisión: APPROVED tramo 3 — A3 y alcance cumplen; revisión independiente 27/27 y fingerprint de aceptación 9ec7a3358d10. Hallazgo menor para seguimiento de B15.4: un fixture con solo tramo 3 muestra «tramo 3 de 1»; no equivale a aceptación ni se corrigió aquí.
