---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/orden-correcciones
base: main
repos: [.]
executor: planner
segment: 1
type: code
approved_hash: e2b45a46d3b61d8e
memoria: 1
---
# Orden de cierre de correcciones grandes

## Goal
B06.3 — Delimitar correcciones grandes como trabajo separable cuando proceda y acordar dependencias y orden de cierre sin ocultar aceptación pendiente ni prolongar ramas dependientes innecesarias.

## Request
1. Cuando una corrección resulte demasiado grande, delimitarla como nueva tarea del backlog y acordar el orden de cierre; evitar ramas dependientes que mantengan abierta innecesariamente la tarea de origen.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: separar corrección grande y acordar orden seguro | done | segment 1 |

## Exploration
La persona confirmó este repositorio y el alcance. `core/references/planner/planning.md:5` y `:9` conservan bloqueos, permiten proponer hallazgos separables y exigen autorización de backlog. `core/references/planner/planning.md:24` conserva aceptación, alcance y aprobación ante cambios de resultado; `core/references/planner/atascos.md` conserva historial y límites entre planes y ramas. `core/skills/plan-change/references/segments.md:3` ordena historias dependientes, no define cierre entre tareas o ramas. `tests/planner-validation/scope-change.test.mjs`, `derivar-tarea-elegida.test.mjs` y `mejoras-separables.test.mjs` cubren salvaguardas existentes. Línea base: esas tres suites pasaron 10/10; `./verify` no se ejecutó en exploración. `README.md` y `docs/como-funciona.md` consultados; sin nueva documentación ni UI. Sesión real pendiente.
Superficie: Cambia `core/references/planner/planning.md` y prueba nueva. Puede afectar propuestas de tareas, dependencias y orden de cierre; no toca ramas, Git, runtime, backlog ni protocolo builder. Pruebas existentes y `./verify` protegen límites relacionados.

## Evaluation
Completar la guía existente evita un procedimiento duplicado; B10 sigue aparte. Riesgo alto: separar una corrección indispensable y declarar cumplida una aceptación pendiente. Se preservan bloqueos y elección de la persona; no se modifican ramas automáticamente. Sin diseño de pantallas por no haber interfaz.

## Decisions already taken
- Resuelto: 2026-12-14 La persona aprobó distinguir corrección independiente de dependencia necesaria, acordar orden y evitar ramas dependientes innecesarias sin operaciones automáticas ni reinicio de intentos.
- Resuelto: 2026-12-14 autónoma: proponer no requiere permiso; editar backlog sí. Acordar orden en ambos casos preserva A1 y B06.2; corrección de defecto detectado en revisión.
- Resuelto: 2026-12-14 La persona autorizó expresamente una corrección mínima del planner para proponer tareas separadas tanto para correcciones necesarias como independientes, sin quitar bloqueos ni modificar permisos.
- Executor: planner por solicitud expresa para el defecto A1; contexto y checks disponibles, sin credenciales ni despliegue.

## Scope
`core/references/planner/planning.md`, prueba nueva `tests/planner-validation/orden-correcciones.test.mjs`, `changes/orden-correcciones/`. No tocar `core/agents/`, builder, tests existentes, backlog, permisos, Git, runtime, otros proyectos, B10 ni `verify`.

## Verification
`node --test tests/planner-validation/orden-correcciones.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/mejoras-separables.test.mjs && ./verify` — focalizadas y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: acordar orden de correcciones grandes
Context: `core/references/planner/planning.md:9` exige autorización de backlog; `core/references/planner/planning.md:24` preserva aceptación y cobertura; `tests/planner-validation/mejoras-separables.test.mjs` protege mejoras genuinamente diferibles.
Edge cases: corrección independiente; corrección necesaria para aceptación; dependencia real entre ramas; backlog sin autorización; cambio de alcance o resultado; intentos ya agotados; `verify` rojo.
Contracts to keep: no cerrar aceptación incumplida, no debilitar bloqueos, no editar backlog sin autorización, no crear planes ni operar ramas automáticamente, no reiniciar intentos al separar; no prohibir dependencias verdaderamente necesarias ni alterar B10.
Concrete example of the expected result: un ajuste grande opcional se propone como tarea aparte y el original puede cerrarse si cumple aceptación; si el ajuste corrige un A# roto, se conserva el bloqueo, se deja visible la dependencia y se acuerda orden antes de cerrar.
Do not touch: instrucciones internas del builder, pruebas existentes, herramientas Git, backlog y exclusiones de Scope.
Files: `core/references/planner/planning.md`, `tests/planner-validation/orden-correcciones.test.mjs`.
WHEN una corrección resulta demasiado grande THEN el planner delimita la propuesta, distingue dependencia necesaria y acuerda el orden de cierre (A1).
Acceptance:
- A1: la guía propone delimitar y registrar con autorización correcciones grandes; acuerda dependencia y orden de cierre, evita ramas dependientes innecesarias sin automatizarlas; conserva aceptación y bloqueos cuando la corrección es necesaria y no bloquea por trabajo independiente diferible. Check with `node --test tests/planner-validation/orden-correcciones.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/mejoras-separables.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/orden-correcciones.test.mjs`; esperado exit distinto de 0 después de crear la prueba en inglés y antes de cambiar la guía, por aserción de regla ausente, no por archivo inexistente ni idioma.
TODO:
- [ ] 1.1 Crear prueba inglesa de A1 sin modificar guía; Check: `node --test tests/planner-validation/orden-correcciones.test.mjs`; expect exit distinto de 0 por regla ausente.
- [ ] 1.2 Precisar orden y dependencias en guía; Check: `node --test tests/planner-validation/orden-correcciones.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar regresiones; Check: `node --test tests/planner-validation/scope-change.test.mjs tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/mejoras-separables.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/orden-correcciones.test.mjs tests/planner-validation/scope-change.test.mjs tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/mejoras-separables.test.mjs` — level 1; exit 0; covers A1.

## Evidence
- Corrección 3a y reordenamiento manual de la persona: aserción nueva falló antes por regla ausente y pasó después de editar; tras corrección manual, Verification declarada pasó 14/14 y `./verify` OK (21 pasos ejecutados, 19 reutilizados). Fingerprint: a4ec5fef0c8b; `kit-verificado` confirma aceptación en el mismo árbol.
- 1.1: `node --test tests/planner-validation/orden-correcciones.test.mjs` falló antes del cambio de guía con aserciones por reglas ausentes; tras implementar 4/4 tests pasaron. `./verify --cambios` pasó (Fingerprint: 980e77347030).
- Continuación tras devolución: amplié la prueba nueva sin tocar la guía; el test previo a editarla falló en dos grupos de aserciones (propuesta de tarea indebidamente ligada a autorización y falta de orden explícito para corrección independiente/necesaria), no por archivo ausente ni idioma.
- 1.1/1.2 actualizados: prueba fortalecida conserva las salvaguardas existentes y pasa 4/4 después de corregir `planning.md`; registrar la tarea exige autorización, proponerla no. Se comprueba cierre independiente sin bloqueo y bloqueo mientras una corrección necesaria deja aceptación o seguridad pendiente.
- 1.3 actualizado: regresiones existentes pasaron 10/10; suite focalizada declarada y verificación del segmento pasaron 14/14.
- `./verify --cambios` pasó y corrigió/actualizó huella a `Fingerprint: 145f5543b82d`. Verificación declarada completa (`node --test ... && ./verify`) pasó: tests 14/14 y `VERIFY OK`, misma huella `145f5543b82d`.
- 1.2: `node --test tests/planner-validation/orden-correcciones.test.mjs` pasó, 4/4.
- 1.3: `node --test tests/planner-validation/scope-change.test.mjs tests/planner-validation/derivar-tarea-elegida.test.mjs tests/planner-validation/mejoras-separables.test.mjs` pasó, 10/10.

## Notes
- Revisión: APPROVED. A1 cubre correcciones necesarias e independientes; la persona reordenó una frase tras fallo de test de proximidad. Registro de backlog requiere autorización; no se operan ramas ni se cierran aceptaciones incumplidas. Sesión real pendiente.
- 3a: persona autorizó corrección; se añadió aserción que falló antes por regla ausente, luego se corrigió la guía. El check focalizado falló 13/14: la aserción existente limita a 200 caracteres la distancia entre `independent correction` y `agree`; la inserción la superó. No se ejecutó `./verify` sobre árbol con check rojo. Estado parcial, conservar diff y evidencia.
- Devuelto: defecto — tramo 1 — A1: la guía solo propone tarea separada para correcciones independientes; no instruye proponerla si la corrección necesaria también es demasiado grande. Mantener el bloqueo de aceptación y permiso para editar backlog.
- Devuelto: defecto — tramo 1 — A1: `planning.md` condiciona proponer tarea a autorización, aunque solo editar backlog requiere permiso; contradice B06.2 y el alcance aprobado. Tampoco explicita acordar orden cuando la corrección es independiente. Corregir ambos casos y probar la distinción sin debilitar salvaguardas; no borrar evidencia.
- Prueba previa en inglés: el comando inicial precedió a la creación del archivo y falló por archivo ausente; una vez creada la prueba, antes de editar la guía, falló con aserciones por reglas ausentes como se requería.
- Cierre del tramo 1 tras devolución: guía y prueba nueva actualizadas; se conservó la prueba de falla previa existente y se agregó una falla previa a la guía causada específicamente por las dos contradicciones señaladas. Suite focalizada, regresiones y Verification pasaron; huella actual `145f5543b82d` reemplaza para este árbol la huella previa `980e77347030`. Sin cambios en B10 ni pruebas existentes; no se hizo commit. `kit-verificado estado --nivel 1` se invocó con sintaxis no válida (el script acepta `rapida`, `servicio` o `aceptacion`); no es una comprobación declarada y el Verification posterior pasó.
