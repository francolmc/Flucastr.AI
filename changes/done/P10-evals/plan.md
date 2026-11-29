---
status: done
format: 2
branch: feature/P10-evals
base: main
repos: [.]
executor: builder
segment: 1
type: code
---
# P10-evals

## Goal
Preparar un banco offline de lanzamiento que contraste cuatro casos con sus oráculos y permita registrar, sin inventarlas, futuras mediciones por modelo.

## Exploration
- Repositorio y modalidad confirmados: D-01, D-02. P01 y P03 figuran fusionados en el historial (`c62deb8`, `aa41dc0`); su cumplimiento completo no está verificado.
- `core/contracts/termination.md` define retornos; `scripts/kit-await.mjs` observa `runs.jsonl` y `progress.jsonl`: `DONE` sale 0, `INVALIDO` 1, `EN_CURSO` 3 y `PEGADO` 4. Un timeout no prueba interrupción. `tests/kit-await/await.test.mjs` contiene ejemplos reproducibles.
- Las reglas de continuación y relanzamiento están en `core/references/planner/planning.md` y `paused-and-interrupted.md`; un simulador no demuestra que un planner real las siga.

## Evaluation
La simulación usa fixtures y contratos locales: es reproducible y gratuita, pero no mide el comportamiento real de modelos. Invocar modelos reales requeriría acceso y costes y queda fuera por D-02. No hay pantallas ni cambios de interfaz.

## Decisions already taken
- D-01, D-02.
- Executor: builder, porque el cambio no es pequeño y la persona lo pidió; requisitos, fuentes y comprobaciones son accesibles sin credenciales ni despliegue.

## Scope
Solo `evals/lanzamiento/`: `autoprueba.mjs`, `casos.json` y `README.md`. No modificar `old/`, `changes/done/`, contratos, agentes, pruebas existentes ni `verify`; no tocar `pruebas/.temporales/` a mano. `./verify` puede escribir sus artefactos habituales. No llamar red ni modelos; Kelvo, si no existe, se omite como columna real y se declara no verificado. No registrar resultados reales inventados.

## Verification
`node evals/lanzamiento/autoprueba.mjs && ./verify` — salida 0; autoprueba offline seguida de verificación completa (duración no verificada).

## Steps
### Segment 1 — Story: contrastar cuatro escenarios de lanzamiento
Dependencies: P01 y P03 fusionados; no se requiere Kelvo ni credenciales.
Contracts to keep: `core/contracts/termination.md`, comportamiento de `scripts/kit-await.mjs` y reglas del planner; no modificar sus archivos.
Paths likely to change: solo los tres archivos nuevos enumerados en Scope; no mover ni archivar pruebas.
Concrete example: sin registro terminal ni patrón de pegado, `kit-await` devuelve `EN_CURSO` y código 3; no se etiqueta como interrupción.
Files: `evals/lanzamiento/autoprueba.mjs`, `evals/lanzamiento/casos.json`, `evals/lanzamiento/README.md`
WHEN se corren los casos THEN el resultado observado de cada caso coincide con su oráculo (A1).
Acceptance:
- A1: comprobar con `node evals/lanzamiento/autoprueba.mjs`; espera salida 0 solo si coinciden los cuatro casos: retorno válido `DONE`/0; inválido `INVALIDO`/1; sin retorno `EN_CURSO`/3; builder pegado `PEGADO`/4. Detectar oráculos alterados y limpiar temporales incluso ante fallo.
- A2: comprobar con `node evals/lanzamiento/autoprueba.mjs`; espera salida 0 si los casos conservan métricas `continuó solo` (sí/no), `DONE a la primera`, `relanzamientos` y `tokens`, distinguiendo datos simulados de no disponibles; no convertir ausencias en cero ni atribuir simulaciones a modelos reales.
- A3: comprobar con `node evals/lanzamiento/autoprueba.mjs`; espera salida 0 si el README define captura y formato de una corrida real por caso y modelo (Haiku, gpt-luna y Kelvo si existe), procedencia, ausencia como `no verificado` y límite n=1 hasta repetir.
TODO:
- [x] Crear `casos.json` con cuatro entradas y oráculos independientes, más controles negativos (A1). Check: `node evals/lanzamiento/autoprueba.mjs`; esperar cuatro casos y rechazo de controles.
- [x] Implementar en `autoprueba.mjs` fixtures temporales aislados, validar retornos con `tools/run/termination.mjs` y ejecutar el `kit-await` real para cada caso, incluyendo progreso de pegado y limpieza en `finally` (A1). Check: `node evals/lanzamiento/autoprueba.mjs`; esperar salidas y códigos del oráculo.
- [x] Validar esquema de métricas y separación de datos simulados y no disponibles sin ejecutar modelos (A2). Check: `node evals/lanzamiento/autoprueba.mjs`; esperar validación y rechazo de datos inválidos.
- [x] Documentar y comprobar el formato de captura real y límites en `README.md` (A3). Check: `node evals/lanzamiento/autoprueba.mjs`; esperar validación de esquema y advertencias.
Segment verification: `node evals/lanzamiento/autoprueba.mjs` — nivel 1; salida 0; cubre A1, A2, A3.

## Evidence

- $ `node evals/lanzamiento/autoprueba.mjs`
  A1–A3 OK: 4 casos; retorno-valido=0, retorno-invalido=1, sin-retorno=3, builder-pegado=4; datos simulados, modelos reales no ejecutados.
  exit 0
- $ `node evals/lanzamiento/autoprueba.mjs`
  A1–A3 OK: 4 casos; retorno-valido=0, retorno-invalido=1, sin-retorno=3, builder-pegado=4; datos simulados, modelos reales no ejecutados.
  exit 0
- $ `node evals/lanzamiento/autoprueba.mjs`
  A1–A3 OK: 4 casos; retorno-valido=0, retorno-invalido=1, sin-retorno=3, builder-pegado=4; datos simulados, modelos reales no ejecutados.
  exit 0
- $ `node evals/lanzamiento/autoprueba.mjs`
  A1–A3 OK: 4 casos; retorno-valido=0, retorno-invalido=1, sin-retorno=3, builder-pegado=4; datos simulados, modelos reales no ejecutados.
  exit 0
- Segment verification — `$ node evals/lanzamiento/autoprueba.mjs`
  A1–A3 OK: 4 casos; retorno-valido=0, retorno-invalido=1, sin-retorno=3, builder-pegado=4; datos simulados, modelos reales no ejecutados.
  exit 0
- Verification — `$ node evals/lanzamiento/autoprueba.mjs && ./verify`
  A1–A3 OK: 4 casos; retorno-valido=0, retorno-invalido=1, sin-retorno=3, builder-pegado=4; datos simulados, modelos reales no ejecutados.
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: fc50496adf1e
  VERIFY OK
  exit 0

## Notes
- Revisión A1: cumple; cuatro salidas y códigos, control alterado y limpieza en `finally` (D-02).
- Revisión A2: cumple; esquema de métricas simuladas y ausencia de tokens explícita (D-02).
- Revisión A3: cumple; formato real, procedencia y límite n=1 documentados (D-02).
- Verificación de aceptación vigente: `node scripts/kit-verificado.mjs estado --nivel aceptacion` salida 0; Fingerprint: fc50496adf1e.
- Observador Pi registró `INVALIDO`: el retorno capturado comienza con línea vacía antes de `DONE`; el aviso del subagente presentó `DONE`. No se modificó el registro; causa exacta de la línea vacía no verificada.
- Mejora menor: `evals/lanzamiento/autoprueba.mjs` usa `spawnSync` sin `stdio` explícito, contrario a la convención del proyecto; `./verify` pasó. Registrar para un cambio posterior.
- Veredicto: APPROVED.
- Checkpoint segmento 1: `evals/lanzamiento/{autoprueba.mjs,casos.json,README.md}`; fixtures aislados, contrastes de los cuatro oráculos y esquema/documentación de mediciones. Segment verification y Verification pasaron (exit 0); pendientes: 0.
