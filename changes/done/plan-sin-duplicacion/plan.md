---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/plan-sin-duplicacion
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 0af52df6d4bcd884
memoria: 1
---
# Evitar duplicaciones en planes breves

## Goal
B05.3 — Revisar el tamaño y detalle de planes, pasos y tramos: permitir referencias internas claras para no repetir información, sin perder datos ni controles necesarios para ejecutar y verificar.

## Request
1. Reducir duplicaciones del plan mediante referencias a información ya escrita, manteniendo claros alcance, riesgos, aceptación y comprobaciones, sin debilitar controles ni cambiar instrucciones internas del builder.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: referencias internas claras y garantías conservadas | done | segment 1 |

## Exploration
La persona confirmó un repositorio y el alcance; `TODO.md` B05.3 identifica el trabajo. El backlog previo está confirmado en `main` (`95be98b`); no se modifica aquí. `core/skills/plan-change/SKILL.md` pide campos del tramo y `templates/plan.md` y `core/skills/plan-change/references/template.md` son copias idénticas. `scripts/review-plan.mjs` verifica campos no vacíos con `tramo-listo: 1` y exige ruta con línea en Context; no comprueba semánticamente referencias internas. Sus 100 pruebas pasaron: `node --test tests/review-plan/*.test.mjs`. Línea base adicional: `node --test tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs`, 62/62. No se corrió `./verify` al explorar. La skill mide 6140 bytes (límite 6144) y cada plantilla 3067 bytes (límite 3072); cualquier compactación debe preservar información y garantías. Las pruebas no demuestran una sesión real.
Superficie: Cambia la skill, ambas plantillas idénticas y una prueba nueva de regresión. Puede cambiar cómo el planner redacta los planes que recibe el builder; `tests/context-size/sizes.test.mjs`, `tests/kit-scope/alcance.test.mjs` y `tests/review-plan/` protegen límites y consumidores. No tocar el revisor, sus pruebas existentes, el builder, instaladores, backlog ni `verify`.

## Evaluation
La alternativa elegida conserva campos y revisión actuales, usando referencias internas identificables solo si el contenido pertinente ya existe y aplica al tramo. No requiere cambiar el parser, que no valida el significado de las referencias; la revisión humana sigue verificando que sean suficientes y correctas. Se omitió diseño de pantallas: no hay interfaz. Riesgo alto: cambia instrucciones operativas; la revisión de una sesión real queda fuera.

## Decisions already taken
- D-01, D-02, D-03
- Executor: builder, porque cambia instrucciones operativas y necesita pruebas de regresión; archivos y comandos están disponibles sin credenciales ni despliegue.

## Scope
`core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`, `tests/planner-validation/plan-sin-duplicacion.test.mjs` (nuevo) y registros de `changes/plan-sin-duplicacion/`. No tocar `scripts/review-plan.mjs`, pruebas existentes, builder, `TODO.md`, instaladores ni `verify`. No debilitar controles o garantías; preservar simetría de plantillas y límites de tamaño.

## Verification
`node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs && ./verify` — regresiones focalizadas y aceptación completa; exit 0 (duración de `./verify` no medida).

## Steps
### Segment 1 — Story: referir información existente sin repetirla
Context: `core/skills/plan-change/SKILL.md:73` y `core/skills/plan-change/references/template.md:50`; las plantillas son idénticas y `tramo-listo: 1` comprueba cinco campos.
Edge cases: referencia genérica o inexistente, información que no aplica al tramo, contexto sin ruta y línea, documentos de tramo separados; no sustituir información necesaria por enlaces ambiguos o inaccesibles.
Contracts to keep: los cinco campos y aceptación ejecutable de `tramo-listo: 1`, ruta y línea en Context, alcance y verificación claros, revisión humana de suficiencia, plantillas idénticas, límites 6144/3072 bytes, garantías y frases probadas.
Concrete example of the expected result: `Do not touch: ver Scope` si Scope enumera exclusiones concretas aplicables al tramo; Context conserva una ruta y línea. Si Scope no contiene esas exclusiones, se especifican en el tramo.
Do not touch: revisor, pruebas existentes, builder, backlog, instaladores y `verify`.
Dependencies: External — ninguna.
Paths likely to change: plantillas y skill permanecen en sus rutas; no mover ni archivar.
Files: `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/template.md`, `templates/plan.md`, `tests/planner-validation/plan-sin-duplicacion.test.mjs`.
WHEN una sección del mismo plan ya contiene información aplicable al tramo THEN el planner puede referirla con precisión sin repetirla, conservando campos y garantías (A1).
Acceptance:
- A1: skill y plantillas idénticas orientan referencias internas precisas y suficientes solo cuando aplica; conservan campos y controles existentes, Context con ruta y línea, revisión humana y límites; check with `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de modificar las instrucciones.
TODO:
- [x] 1.1 Crear regresión para A1 y simetría de plantillas; Check: `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs`; expect exit distinto de 0 antes de editar instrucciones.
- [x] 1.2 Ajustar skill y ambas plantillas sin perder información ni garantías, incluidas denominación del plan, marcas opt-in, base por defecto, restricciones de executor y una línea por clase de Scope ampliable; Check: `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/context-size/sizes.test.mjs`; expect exit 0.
- [x] 1.3 Comprobar consumidores y revisor existentes; Check: `node --test tests/planner-validation/handoff-documents.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs` — level 1; exit 0; covers A1.

## Evidence
A1:
$ node --test tests/planner-validation/plan-sin-duplicacion.test.mjs
exit 0

Paso 1.2:
$ node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/context-size/sizes.test.mjs
exit 0

Paso 1.3:
$ node --test tests/planner-validation/handoff-documents.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs
exit 0

- 1.1 `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs` exit 0; 3/3 regresiones pasan. Contra las instrucciones originales en `HEAD`, la prueba nueva falló con exit 1 en la aserción de revisión humana de suficiencia.
- 1.2 `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/context-size/sizes.test.mjs` exit 0; 13/13 pasan, límites conservados; plantillas idénticas (3066 bytes cada una), `SKILL.md` 6117 bytes.
- 1.3 `node --test tests/planner-validation/handoff-documents.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs` exit 0; 153/153 pasan, incluidos consumidores y parser de Scope ampliable.
- 1.3 `node --test tests/planner-validation/handoff-documents.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs` exit 0; 153/153 consumidores y pruebas del revisor pasan, incluidas las frases contractuales de handoff y dependencias.
- Segment verification: `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs` exit 0; nivel 1, 166/166.
- `./verify --cambios` exit 0; `VERIFY OK`, fingerprint `0e68cfcc9668`.
- Verification: `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs tests/planner-validation/handoff-documents.test.mjs tests/context-size/sizes.test.mjs tests/kit-scope/alcance.test.mjs tests/review-plan/*.test.mjs && ./verify` exit 0; 166/166 y `VERIFY OK`; `Fingerprint: 0e68cfcc9668`.

## Notes
- Revisión final: APPROVED. A1 satisface D-01–D-03; archivos en alcance, referencias revisadas y garantías recuperadas. Aceptación válida: Fingerprint `0e68cfcc9668`; sesión real no evaluada.
- Las plantillas ya no indican explícitamente «optional» en Scope ampliable, pero la skill conserva esa indicación; hallazgo menor, sin pérdida de la garantía operativa.
- Devuelto: defecto — tramo 1 — ambas plantillas eliminan información previa (base por defecto, restricciones del executor, una línea por clase de Scope ampliable y otras indicaciones); incumple A1 y Scope. D-03 precisa la reparación del mismo criterio; dos intentos automáticos consumidos.
- Pausa reconstruida: tres archivos de instrucciones modificados, prueba nueva sin seguimiento; pruebas focalizadas pasaron, `./verify --cambios` falló dos veces; Verification completa pendiente. Error exacto del log: `AssertionError [ERR_ASSERTION]: A5: falta en revisión previa "external dependencies and their reason"` (`tests/builder-contract.mjs:193`). Se restauró la frase exigida y los límites.
- 1.1 Falla antes real: se guardaron temporalmente los tres archivos instruccionales actuales, se sustituyeron por `git show HEAD:<ruta>` y se ejecutó `node --test tests/planner-validation/plan-sin-duplicacion.test.mjs`; exit 1, falla en revisión humana de suficiencia (regresión contra original). Los archivos actuales se restauraron inmediatamente.
- En el rescate, el primer 1.2 falló al compactar `ambiguous` en A1 y el primer 1.3 al cambiar el formato parseable de Scope ampliable; se restauraron ambos contratos y las repeticiones pasaron. `kit-verificado estado` inicialmente recibió `--nivel 1` inválido; válido: `rapida`.
- La evidencia previa de 1.1 fue incorrecta: el archivo ausente no es la prueba roja requerida. Queda corregida arriba con una ejecución real de la prueba creada contra las instrucciones originales.
- El primer intento de 1.3 reveló dos frases contractuales faltantes en el handoff; se restauraron literalmente. La repetición pasó 153/153. `SKILL.md` está por debajo de 6144 bytes.
- Checkpoint final de rescate: se compararon skill y plantillas con `git show HEAD`; restituidas las instrucciones/garantías previas omitidas, manteniendo A1. Cambiados skill, ambas plantillas idénticas (3066 B, bajo 3072), test de regresión y registros del plan. Verificación focalizada y completa pasan. D-03 aplicado; no se ejecutó `./verify --cambios` hasta el final, y pasó.
