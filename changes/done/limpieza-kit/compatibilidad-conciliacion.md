# Compatibilidad y conciliación — 2026-12-06

Revisión estática; no demuestra ausencia de consumidores externos. No se retiran rutas ni se reescriben registros históricos. Evidencia adicional y decisiones están en `inventario.md` y `kit-run-investigacion.md`.

## Interfaces y consumidores observados

| Interfaz | Consumidores internos identificados | Riesgo y recomendación |
|---|---|---|
| `scripts/kit-run.mjs` | `tools/install/kit-run-launcher.sh`, `docs/kit-run.md`, `tests/kit/kit.test.mjs`, `tests/kit/instalacion.test.mjs` y pruebas de escalera | Ruta pública instalada y documentada; conservar. |
| `scripts/kit-check.mjs` | `README.md`, `tests/kit/kit.test.mjs`, `tests/kit/instalacion.test.mjs`, `tests/kit-check/run.mjs` y evaluaciones | Conservar; redirigir o retirar solo con migración y pruebas. |
| `scripts/kit` / `scripts/kit.mjs` | Entrada única documentada en `README.md`; equivalencia de rutas en `tests/kit/kit.test.mjs` | Conservar propagación de argumentos, salida y código. |
| `changes/kit-run/runs.jsonl` | `tools/verify/pasos.mjs:223–230` cuenta sus líneas por ruta literal | No mover: el informe informaría cero. Antes de archivar, preservar las cuatro líneas y probar el consumidor adaptado. |
| `scripts/kit-status.mjs` | Selecciona estados activos y reconstruye avance desde `runs.jsonl` cuando falta `state.json` | `changes/kit-run/plan.md` en `approved` puede aparecer activo; no cambiar su estado solo para ocultarlo. |

Política recomendada: tratar rutas documentadas o instaladas como interfaces soportadas, mantener envoltorios hasta inventariar consumidores externos y acordar transición; para cualquier retiro, probar instalación, argumentos, salida y código y comunicar la migración. No confundir las 11 rutas `scripts/kit-*.mjs` versionadas con 11 envoltorios: algunas implementan lógica. No se ha acordado plazo de retirada ni se ha buscado fuera del repo.

## Clasificación de documentos

| Fuente | Evidencia | Tratamiento propuesto |
|---|---|---|
| `changes/verificacion-general/plan.md` | Borrador con contrato y rutas de otra etapa | Conservar; reexplorar antes de ejecutar, no aprobar por antigüedad. |
| `changes/cola-docker/plan.md` | Borrador sustentado en una hipótesis de loopback no reproducida; `friction.md` lo reconoce | Conservar; reproducir antes de cualquier candado. |
| `docs/decisions/estructura-objetivo.md` | La tabla dice que faltan `guardrails/`, `observability/`, `memory/` y `templates/`, pero la estructura actual declarada en `AGENTS.md` las incluye | Foto histórica desactualizada, no mapa operativo vigente. Recomendar fecharla y enlazar el estado actual sin reescribir la decisión histórica. |
| `TODO.md` | Declara explícitamente fecha 2026-11-23 y contiene condiciones de adopción, afirmaciones y preguntas pendientes | Conservar; clasificar entrada por entrada con pruebas y consulta a la persona. Uso real en varios proyectos no demuestra cada puerta ni autoriza borrar `old/`. |
| `friction.md` | Registro de incidencias antiguas y propuestas; algunas describen rutas o estados de otra época | Conservar como historial; no declarar todas resueltas por existir código posterior. |
| `changes/kit-run/plan.md` | Piloto histórico 6,6 frente a <3 y prueba real Claude/Pi aún sin demostrar | Mantener sin cambios ni archivo hasta contar con límites, autorización y evidencia real. |

## Inconsistencia detectada en la documentación

El límite actual es un relanzamiento automático (dos corridas del builder en total): `tools/run/escalera.mjs` y `tests/escalera/reintentos.test.mjs` lo declaran. Sin embargo, `docs/kit-run.md:89,110`, `docs/como-funciona.md:32` y `docs/implementacion.md:265` aún hablan de dos relanzamientos para `kit run`. La mención de `docs/implementacion.md:63` se refiere a la revisión del planner, no necesariamente al lanzador, y no se debe cambiar sin analizar ese flujo. Corrección aplicada en las tres guías: un relanzamiento automático, sin alterar las vías de escalada aprobadas ni las afirmaciones generales sobre todos los builders. `node --test tests/escalera/reintentos.test.mjs`: exit 0, 13 pruebas. Por su tamaño, este cambio documental no representa el cambio de código mayor propuesto para A4.

## Pendientes y límites

El control `--sin-reintentos` probado en el tramo 5 acota procesos por invocación, no el coste. La conciliación de `kit-run` continúa bloqueada para pilotos: no hay límite global verificable de un crédito Claude ni presupuesto definido para Codex/Pi. Tampoco se ha demostrado que una corrida actual cumpla <3. La clasificación anterior no equivale a una auditoría exhaustiva de cada entrada de `TODO.md` y `friction.md` ni prueba que los proyectos externos hayan migrado. No se consultaron configuraciones sensibles ni se ejecutaron modelos.
