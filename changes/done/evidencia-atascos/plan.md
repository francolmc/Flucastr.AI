---
status: done
format: 2
cobertura: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/evidencia-atascos
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: b1a30b947de5d950
memoria: 1
---
# Evidencia y causas de intentos repetidos

## Goal
B12.2 — Conservar evidencia relevante del mismo objetivo y distinguir hechos, hipótesis y datos faltantes antes de atribuir una causa, sin alterar el clasificador ni la escalera automática.

## Request
1. Conservar evidencia de intentos, cambios y comprobaciones; distinguir problemas de entorno, pruebas, código o modelo antes de atribuir una causa, conforme a D-01 y D-02.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: resumen con fuentes y contraste de causas | done | segment 1 |

## Exploration
La persona eligió este repositorio, aprobó D-01 y D-02 y aplazó Don Financio. `core/references/planner/atascos.md:3` ya pide conservar eventos y fuentes al detectar señales entre planes, sin describir cómo contrastar causas. `core/references/planner/paused-and-interrupted.md:7` y `tools/run/clasificar.mjs:1` definen clases operativas de la escalera; `tarea` incluye fallos de verificación y no identifica por sí sola código o prueba. `docs/kit-run.md:146` y `:158` describen `progress.jsonl` y `runs.jsonl` por cambio, disponibles según el flujo, no necesariamente entre planes. B12.1 no acredita sesión real. Línea base: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/kit-run/fuera-sandbox.test.mjs` pasó 8/8; no se ejecutó `./verify` al explorar.
Superficie: guía siempre seguida por planner `core/references/planner/atascos.md` y prueba nueva; puede afectar interpretación de evidencia de la escalera y señales B12.1. No cambiar clases, detector, contratos de la escalera, runtime ni pruebas existentes.

## Evaluation
Una guía breve apoyada en registros existentes evita una nueva estructura obligatoria y diferencia una clase operativa de una causa demostrada. Si faltan fuentes, conservar lo conocido y declarar lo desconocido; no consultar secretos ni acceder a otros proyectos. Riesgo alto por instrucciones operativas; prueba estática no acredita una sesión real. Sin interfaz nueva ni evaluación de Don Financio; respuesta al atasco corresponde a B12.3.

## Decisions already taken
- D-01, D-02
- Executor: builder; instrucciones operativas y verificación completa requieren plan y revisión. Las rutas y checks son locales, sin credenciales ni producción.

## Scope
`core/references/planner/atascos.md`, `tests/planner-validation/evidencia-atascos.test.mjs`, `changes/evidencia-atascos/`. No tocar `TODO.md`, `core/agents/planner.md`, `core/references/planner/paused-and-interrupted.md`, runtime, detector, clasificador, pruebas existentes, otros proyectos ni `verify`. No imponer nuevos archivos de registro ni definir intervenciones de B12.3.

## Verification
`node --test tests/planner-validation/evidencia-atascos.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs && ./verify` — regresión focalizada y aceptación completa; exit 0.

## Steps
### Segment 1 — Story: contrastar evidencia y causas
Context: `core/references/planner/atascos.md:3` se sigue durante el flujo de planner; `docs/kit-run.md:158` documenta registros por cambio; las clases de `tools/run/clasificar.mjs:1` no son veredictos de causa raíz. Usar prueba nueva y no alterar pruebas existentes.
Edge cases: evidencia de planes previos ausente o contradictoria; registros no generados por un flujo; misma evidencia en varias fuentes; fallo de verify sin saber si es de prueba o código; límites de contexto o comportamiento de modelo sin prueba causal; datos sensibles que no deben copiarse; entradas confirmadas y otras hipotéticas coexistentes. No contar duplicados ni declarar como confirmado lo no comprobado.
Contracts to keep: no modificar etiquetas ni decisiones del clasificador o escalera; no inventar información ni almacenar secretos; no imponer un archivo nuevo; no leer otros proyectos sin autorización; no cambiar reglas de ejecución ni umbrales B12.1.
Concrete example of the expected result: una prueba falló y un intento anterior quedó como `tarea`: registrar el fallo y su fuente como hechos, dejar posibles causas en código o prueba como hipótesis y causa raíz desconocida si no se comprobó; no atribuirlo al modelo por mera coincidencia.
Do not touch: ver exclusiones en Scope.
Files: `core/references/planner/atascos.md`, `tests/planner-validation/evidencia-atascos.test.mjs`.
WHEN el planner analiza intentos del mismo objetivo THEN reúne evidencia disponible y contrasta causas sin confundir una clasificación operativa con una causa comprobada (A1).
Acceptance:
- A1: la guía indica resumir intentos, cambios y comprobaciones con fuentes disponibles, incluidos antecedentes de otros planes cuando existan; reutilizar registros existentes sin exigir archivos nuevos y declarar ausencias o contradicciones; contrastar entorno, pruebas, código y modelo separando hechos confirmados, hipótesis y datos faltantes; causa desconocida si la evidencia no alcanza; no tratar una clase de escalera como causa demostrada ni copiar secretos. Check with `node --test tests/planner-validation/evidencia-atascos.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs`; expect exit 0. Falla antes: `node --test tests/planner-validation/evidencia-atascos.test.mjs`; esperado exit distinto de 0 tras crear la prueba y antes de editar la guía, por una aserción que comprueba la regla ausente (no por archivo ausente o incompatibilidad de idioma).
TODO:
- [x] 1.1 Crear `tests/planner-validation/evidencia-atascos.test.mjs` y comprobar que falla por regla ausente; Check: `node --test tests/planner-validation/evidencia-atascos.test.mjs`; expect exit distinto de 0 por aserción contra guía anterior.
- [x] 1.2 Incorporar guía en `core/references/planner/atascos.md`; Check: `node --test tests/planner-validation/evidencia-atascos.test.mjs`; expect exit 0.
- [x] 1.3 Comprobar señales y clasificador sin editarlos; Check: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs`; expect exit 0.
Segment verification: `node --test tests/planner-validation/evidencia-atascos.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs` — level 1; exit 0; covers A1.

## Evidence

$ node --test tests/planner-validation/evidencia-atascos.test.mjs
exit 1 (antes del cambio, aserción de regla ausente)

$ node --test tests/planner-validation/evidencia-atascos.test.mjs
exit 0

$ node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs
exit 0

$ node --test tests/planner-validation/evidencia-atascos.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs
exit 0
A1: 29/29; D-01, D-02.

- 1.2: `node --test tests/planner-validation/evidencia-atascos.test.mjs` — pasó (1/1).
- 1.3: `node --test tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs` — pasó (28/28); sin cambios a esas pruebas o al clasificador.
- Verificación final: `node --test tests/planner-validation/evidencia-atascos.test.mjs tests/planner-validation/senales-enfrascamiento.test.mjs tests/escalera/clasificar.test.mjs && ./verify` — pasó; tests 29/29, `VERIFY OK`. Fingerprint: 2e753808955a.

## Notes
- Revisión APPROVED: guía y alcance comprobados; `kit-verificado` confirma aceptación 2e753808955a. Nota menor: el test textual enumera categorías con una alternativa regex, aunque la guía contiene las cuatro; no acredita comportamiento en sesión real.

- 1.1 Falla antes: `node --test tests/planner-validation/evidencia-atascos.test.mjs` salió 1 por la aserción inicial de resumen de intentos/cambios/comprobaciones ausente en la guía existente (no por archivo ausente ni idioma); caso probado antes de editar `atascos.md`.
- Cierre segmento 1: actualizados `core/references/planner/atascos.md` y prueba nueva `tests/planner-validation/evidencia-atascos.test.mjs`; diff limitado a estos archivos más evidencia del plan. Guía: resumir eventos con fuentes existentes, distinguir contradicciones/hechos/hipótesis/ausencias, no atribuir clase operativa como causa ni copiar secretos. Checks declarados pasaron; no se accedió a Don Financio.
