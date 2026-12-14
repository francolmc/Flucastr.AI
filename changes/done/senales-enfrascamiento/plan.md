---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/senales-enfrascamiento
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: bf4d799860f9ad7c
memoria: 1
---
# Señales de enfrascamiento entre intentos

## Goal
B12.1 — Hacer visibles las señales de repetición y falta de progreso para un mismo objetivo, incluso al cambiar planes o ramas, sin inventar datos ni activar cortes automáticos nuevos.

## Request
1. Identificar señales de repetición o falta de progreso, tiempo y recursos consumidos y límites proporcionales sin reiniciarlos artificialmente al cambiar de plan; aplicar umbrales y límites acordados en D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: señales, continuidad del historial y datos inciertos | done | segment 1 |

## Exploration
La persona eligió este repositorio, aprobó D-01 y D-02 y aplazó la evaluación del caso real de Don Financio. `core/references/planner/atascos.md:1` y `paused-and-interrupted.md:17` limitan intentos y tiempo por ticket; `tools/run/pegado.mjs:8` detecta patrones por eventos de una ejecución, por defecto observa y declara ausencia de señal. Ninguno establece continuidad del recuento de un objetivo a través de planes o ramas; el caso B14 mostró varias correcciones e intentos relacionados, sin demostrar una causa única. La línea base `node --test tests/kit-run/pegado.test.mjs` pasó 10/10; no se corrió `./verify` en exploración. Son reglas para planner; no modifican detector, umbrales mecánicos ni capacidad de cortar procesos.
Superficie: Cambia `core/references/planner/atascos.md` y una prueba nueva. Puede afectar interpretación de planes, pausas y escalera (`core/references/planner/paused-and-interrupted.md`), observación (`tools/run/pegado.mjs`) y validaciones del planner. No tocar `core/agents/planner.md`, runtime, detector, pruebas existentes, backlog, otros proyectos ni `verify`.

## Evaluation
Agregar detección a la referencia que el planner sigue siempre evita duplicar un detector local y mantiene los límites existentes. Los umbrales son señales, no prueba de causa ni autorización para terminar procesos. Sin UI; no se evalúa ni modifica el workspace real. Riesgo alto por instrucciones operativas; prueba estática no acredita una sesión real.

## Decisions already taken
- D-01, D-02
- Executor: builder, porque cambia instrucciones operativas y requiere regresión y aceptación; contexto, pruebas y rutas locales disponibles sin credenciales ni producción.

## Scope
`core/references/planner/atascos.md` (señales para un objetivo), `tests/planner-validation/senales-enfrascamiento.test.mjs` (prueba nueva) y `changes/senales-enfrascamiento/`. No tocar `TODO.md`, `core/agents/planner.md`, `core/references/planner/paused-and-interrupted.md`, runtime, detector, pruebas existentes, otros proyectos ni `verify`. No introducir intervención automática ni redefinir respuestas de B12.3.

## Verification
`node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/kit-run/pegado.test.mjs && ./verify` — regresión focalizada y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: reconocer señales entre planes
Context: `core/references/planner/atascos.md:1` se sigue durante el flujo de planner; `tools/run/pegado.mjs:8` es detector local existente, no se modifica. La prueba nueva usa un archivo distinto a las pruebas existentes y no modifica ni mueve estas.
Edge cases: dos causas iguales; tres fallos relacionados sin demostrar causa común; cambios de rama o plan para el mismo objetivo; causas diferentes sin relación conocida; historial incompleto; tiempo o recursos no disponibles; comando largo legítimo; actividad sin aceptación comprobada. No contar dos veces el mismo evento ni inferir una causa o un costo.
Contracts to keep: no reiniciar límites de la escalera por esta guía ni ampliar intentos; no cortar procesos automáticamente; decisiones y respuestas específicas de B12.3 quedan fuera; no crear archivos adicionales por defecto; conservar permisos, verificación y pruebas actuales.
Concrete example of the expected result: dos fallos de límite de contexto y otro fallo relacionado en otro plan para el mismo objetivo: señalar posible enfrascamiento y conservar evidencia y tiempo conocido; no afirmar que las causas son idénticas ni sumar recursos desconocidos.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/atascos.md`, `tests/planner-validation/senales-enfrascamiento.test.mjs`.
WHEN se repiten fallos de un objetivo THEN el planner identifica señales y conserva el contexto aun entre planes, sin inventar datos ni cortar procesos por la señal (A1).
Acceptance:
- A1: la guía indica identificar dos fallos de una misma causa o tres relacionados con el mismo objetivo; mantener antecedentes al cambiar planes o ramas, distinguir actividad de avance hacia aceptación, registrar tiempo y recursos solo si disponibles, declarar no verificable si falta evidencia, no atribuir causa común sin pruebas y no cortar automáticamente procesos largos por la señal. Check with `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/kit-run/pegado.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de editar la guía.
TODO:
- [ ] 1.1 Crear regresión nueva de A1 en `tests/planner-validation/senales-enfrascamiento.test.mjs`; Check: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs`; expect exit distinto de 0 antes de editar la guía.
- [ ] 1.2 Incorporar señales y límites en `core/references/planner/atascos.md`; Check: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs`; expect exit 0.
- [ ] 1.3 Comprobar detector existente en `tests/kit-run/pegado.test.mjs` sin editarlo; Check: `node --test tests/kit-run/pegado.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/kit-run/pegado.test.mjs` — level 1; exit 0; covers A1.

## Evidence

- 1.1: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs` — pasó (1/1). Prueba añadida y falla antes de incorporar la guía.
- 1.2: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs` — pasó (1/1) tras incorporar la guía.
- 1.3: `node --test tests/kit-run/pegado.test.mjs` — pasó (10/10); detector existente comprobado sin editar.
- Segment verification y Verification: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/kit-run/pegado.test.mjs && ./verify` — pasó (11/11); `./verify` OK, Fingerprint: e5b970172b3a.
- `git diff --check` — pasó.

## Notes
- Revisión APPROVED: A1 y salvaguardas presentes; `kit-verificado` confirma aceptación e5b970172b3a. Prueba estática, sin sesión real. La falla previa original usó una expresión en español contra guía inglesa; comprobación independiente de sensibilidad tras implementar: prueba actual contra versión HEAD previa falla por ausencia de la señal, exit 1.

- Falla antes: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs` falló antes de editar la guía porque el archivo de prueba aún no existía (exit 1).
- Checkpoint del segmento 1: `core/references/planner/atascos.md` y la nueva prueba; señales históricas entre planes/ramas, límites e incertidumbre; pruebas focalizadas 11/11 y `./verify` completo aprobados. No se accedió a Don Financio.
