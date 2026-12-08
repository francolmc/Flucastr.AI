# Avance — planner-autonomo

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 4 — sin `escalada`, la escalera es `auto` · en curso

- [x] 1.1 Crea `tests/escalera/autonomia.test.mjs` para A1 · A1 · declarado 08:53
- [x] 1.2 En `tools/run/plan.mjs`: sin campo o `auto` → `auto`; otro valor → `pedir` · declarado 08:53
- [x] 1.3 En `tools/run/escalera.mjs`, `QUE_HACER.plan` y `.decision`: el planner resuelve y relanza; pregunta solo por riesgo de daño (`core/references/planner/atascos.md`, regla 4) · declarado 08:53
- [x] 1.4 Ajusta las pruebas de *Scope* al default (≈1 min) · declarado 08:56
- [x] 1.5 En `docs/kit-run.md`: default `auto`, incluye 3c una vez; `pedir` pregunta; filas `plan` y `decision` según D-01 · declarado 08:57

## Tramo 2 de 4 — la regla de autonomía y su lista de daño · en curso

- [x] 2.1 Añade a `tests/escalera/autonomia.test.mjs` las frases de A2 · A2 · declarado 09:03
- [x] 2.2 En `core/references/planner/atascos.md` añade la regla 4 de *Design* y ajusta su primera línea: el rescate es un lanzamiento adicional · declarado 09:11
- [x] 2.3 En `core/references/planner/paused-and-interrupted.md`: `plan`, `decision`, `entorno` y pasos 2-4 remiten a la regla 4; preguntar queda bajo `escalada: pedir`; default `auto` incluye 3c; el paso 4 recomienda una opción · declarado 09:11
- [x] 2.4 En `core/agents/planner.md` añade una línea en *Builder interface*: bloqueos tras Gate 1 según `core/references/planner/atascos.md` regla 4 · declarado 09:11

## Tramo 3 de 4 — las demás referencias no contradicen la regla · en curso

- [x] 3.1 Añade a `tests/escalera/autonomia.test.mjs` las frases de A3 · A3 · declarado 09:13
- [x] 3.2 En `core/references/planner/planning.md`, `core/references/planner/conduct.md` y `core/references/planner/workflow-detail.md`: preguntas tras Gate 1 solo según regla 4; agotado el rescate, `partial` · A3 · declarado 09:14
- [x] 3.3 Actualiza `docs/como-funciona.md` igual · A3 · declarado 09:14
- [>] 3.4 Corre `./verify --sin-cache` (≈7 min) · en curso 09:14

## Tramo 4 de 4 — volver a sellar no exige un sí fuera de la lista de daño · en curso

- [x] 4.1 Añade a `tests/escalera/autonomia.test.mjs` las frases de A4 · A4 · declarado 09:31
- [x] 4.2 En `core/references/planner/launch.md`, sección *Seal*, aplica A4 · A4 · declarado 09:32
- [x] 4.3 Corre `./verify --sin-cache` (≈7 min) · declarado 09:40

