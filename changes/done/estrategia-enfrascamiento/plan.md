---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/estrategia-enfrascamiento
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 2871e949539c677a
memoria: 1
---
# Respuesta a señales de enfrascamiento

## Goal
B12.3 — Elegir y comunicar un cambio de estrategia, división o pausa ante señales de enfrascamiento, sin ocultar aceptación pendiente ni ampliar límites existentes.

## Request
1. Definir cuándo cambiar de estrategia, dividir o pausar, y cómo informar a la persona un siguiente paso concreto sin ocultar aceptación pendiente, conforme a D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: respuesta a señales y comunicación de aceptación pendiente | done | segment 1 |

## Exploration
La persona eligió este repositorio, aprobó D-01 y D-02 y dejó Don Financio para después. `core/references/planner/atascos.md:3` pide contrastar evidencia y `:9` señala repetición de un objetivo entre planes; no prescribe una respuesta transversal. `core/references/planner/paused-and-interrupted.md:17` contiene límites, escalera por ticket, un rescate y opciones 3a/3b/3c; `tools/run/escalera.mjs` se identifica con sus importadores mediante búsqueda del builder y no se modifica. `core/references/planner/workflow-detail.md:15` aplica la escalera tras defectos. `tests/planner-validation/senales-enfrascamiento.test.mjs`, `tests/planner-validation/evidencia-atascos.test.mjs` y `tests/escalera/reintentos.test.mjs` son dependencias directas. Línea base: esas tres suites pasaron 16/16; `./verify` no corrió al explorar. B12.1 y B12.2 no acreditan sesión real. No se consulta Don Financio.
Superficie: Cambia `core/references/planner/atascos.md` y prueba nueva. Puede cambiar la interpretación de señales, clasificación y escalera del planner. No tocar `core/agents/planner.md`, `paused-and-interrupted.md`, runtime, herramientas, pruebas existentes, backlog, otros proyectos o `verify`.

## Evaluation
Una guía transversal usa señales y fuentes existentes sin crear una escalera paralela. La intervención se elige dentro de la escalera y permisos actuales; no se corta un proceso en marcha ni se reinician cupos cambiando de plan o rama. Riesgo alto por instrucciones operativas; pruebas textuales no prueban sesión real. Sin UI ni evaluación de Don Financio.

## Decisions already taken
- D-01, D-02
- Executor: builder; instrucciones operativas necesitan regresión y revisión. Rutas y comprobaciones locales; sin acceso externo, credenciales ni producción.

## Scope
`core/references/planner/atascos.md`, `tests/planner-validation/estrategia-enfrascamiento.test.mjs`, `changes/estrategia-enfrascamiento/`. No tocar `TODO.md`, `core/agents/planner.md`, `core/references/planner/paused-and-interrupted.md`, runtime, herramientas, pruebas existentes, otros proyectos ni `verify`. No alterar los umbrales de B12.1, los registros de B12.2 o el contrato de escalera.

## Verification
`node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs && ./verify` — regresión focalizada y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: responder a señales sin ocultar aceptación
Context: `core/references/planner/atascos.md:3` reúne evidencia y señales; `core/references/planner/paused-and-interrupted.md:17` gobierna reintentos, rescate y pausa. Una prueba nueva comprueba guía; las existentes no se editan.
Edge cases: señal entre planes de un mismo objetivo; falta de causa demostrada; operación larga aún activa; alternativa no comprobable o insegura; decisión que exige a la persona; rescate agotado; división que preserva aceptación; `escalada: auto` frente a `pedir`. No convertir hipótesis en causa ni omitir aceptación pendiente.
Contracts to keep: respetar escalera vigente, límites por ticket y rescate, condiciones de permiso y `escalada`; no cortar procesos automáticamente ni cambiar umbrales; no usar nuevo plan o rama para recuperar cupos agotados; no eliminar aceptación o solicitudes sin permiso. No restringir el relanzamiento expresamente permitido por escalera ni crear un cupo alternativo.
Concrete example of the expected result: tres fallos relacionados en dos planes para el mismo objetivo: contrastar fuentes y evitar seguir el mismo ciclo sin cambio; si hay división comprobable y autorizada, conservar historial y aceptación; si no existe próximo paso seguro y comprobable, pausar con recomendación y pendiente visible. No atribuir causa común sin evidencia.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/atascos.md`, `tests/planner-validation/estrategia-enfrascamiento.test.mjs`.
WHEN hay señales de enfrascamiento THEN el planner elige una respuesta verificable o pausa y comunica evidencias y aceptación pendiente sin saltar la escalera (A1).
Acceptance:
- A1: la guía exige ante una señal contrastar evidencia y evitar repetir el mismo ciclo sin cambios; cambiar estrategia o dividir solo con alternativa segura y comprobable manteniendo objetivo, historial y aceptación; pausar si no hay paso seguro y comprobable, se agotó el rescate aplicable o hace falta decisión de la persona; informar intentos, aceptación pendiente, conocido y desconocido y siguiente paso recomendado; no cortar procesos automáticamente ni recuperar cupos agotados cambiando plan o rama; respetar escalera, permisos y relanzamiento expresamente permitido. Check with `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de editar la guía, por aserción sobre regla ausente (no por archivo inexistente o idioma).
TODO:
- [x] 1.1 Crear `tests/planner-validation/estrategia-enfrascamiento.test.mjs`; Check: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs`; expect exit distinto de 0 por aserción contra guía anterior.
- [x] 1.2 Incorporar respuesta a señales en `core/references/planner/atascos.md`; Check: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs`; expect exit 0.
- [x] 1.3 Verificar señales, evidencia y escalera sin editarlas; Check: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs` — level 1; exit 0; covers A1.

## Evidence

$ node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs
exit 1 (antes del cambio, aserción sobre regla ausente)

$ node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs
exit 0

$ node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs
exit 0

$ node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs
exit 0
A1: 17/17; D-01, D-02.

- 1.1 / A1 prerequisite: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs` — exit 1, falla por aserción de la regla de guía ausente (archivo presente); expected red antes de modificar la guía.
- 1.2: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs` — exit 0, 1/1.
- 1.3: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs` — exit 0, 16/16.
- A1 / Segment verification: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs` — exit 0, 17/17.
- `./verify --cambios` — exit 0; Fingerprint: 85e6b0e8b167.
- Verification: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/planner-validation/evidencia-atascos.test.mjs tests/escalera/reintentos.test.mjs && ./verify` — exit 0; 17/17, VERIFY OK; Fingerprint: 85e6b0e8b167.

## Notes
- Revisión APPROVED: guía y alcance comprobados; `kit-verificado` confirma aceptación 85e6b0e8b167. Las pruebas textuales no acreditan aplicación en sesión real.
- Falla antes registrada: `node --test tests/planner-validation/estrategia-enfrascamiento.test.mjs` — exit 1; assertion on missing guide rule (not missing file or language), como exige 1.1.
- Checkpoint tramo 1: `core/references/planner/atascos.md` y `tests/planner-validation/estrategia-enfrascamiento.test.mjs`; guía transversal de respuesta segura y verificable, prueba nueva; comprobaciones focalizadas 17/17 y `./verify` OK. No se consultó Don Financio ni se hizo commit.
