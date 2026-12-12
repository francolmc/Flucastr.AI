# Exploración — relevo-por-tramo (2026-12-07)

## Cómo funciona hoy
- `kit run` ejecuta un tramo por invocación; solo cambia `status`, nunca `segment:`.
- En cada invocación corre la *Verification* del plan completa y un revisor: encadenar exige cambiar eso.
- El primer intento de un tramo no recibe relevo (`promptBuilder(..., null)`); `textoHandoff` solo se usa al relanzar.
- `state.json` y `handoff.md` guardan estado, intentos, chequeos y motivo; no guardan qué se entregó ni qué archivos se tocaron. En `changes/avance-en-vivo/handoff.md` los tres tramos casi no informan.
- `segments.md` recomienda `continuity: continuous` (una sesión para varios tramos), opuesto a D-01.
- Modo ticket (`format: 3`): implementado, sin ningún plan de este repo que lo use; la plantilla pide seguir con `format: 2`.

## Retorno del builder
- JSON de una línea: `ticket`, `status` (`done`/`blocked`), `reason`, `note` (300 caracteres). No lleva el tramo.
- `builder.md` + `execute-plan/SKILL.md`: 5086 de 5120 bytes; 15 de 15 reglas. Casi no queda espacio.
- Desde el 1-dic, 11 de 68 registros con retorno inválido (el último, 4-dic): identificador que no coincide con el plan activo, salida vacía o formato antiguo.
- Propuesta sin confirmar: el modelo mantiene sus cuatro campos; el programa arma el informe del tramo con estado (`done`, `blocked`, interrumpido, inválido), archivos (git), A# (puerta), decisiones y siguiente paso.

## Planner
- Con `format: 2`, *Exploration*, `Contracts to keep` y el ejemplo concreto son opcionales.
- `review-plan` comprueba presencia y forma, no profundidad.
- Candidato para «tramo listo»: archivos con `archivo:línea`; cada A# con caso feliz, bordes y ejemplo; sin preguntas abiertas; qué no tocar. El detalle va aquí, no en el plan (tope 8 KB).
- Margen: `planner.md` 7236 de 8192; `plan-change/SKILL.md` 5567 de 6144.
- Defecto conocido: `templates/plan.md:54` manda el fallo previo a *Evidence*; `detalle.md:25` a *Notes*.

## Corridas registradas (27-nov a 7-dic)
- 20 de 84 tramos con `DONE` al primer intento; 49 de 84 con `DONE` registrado. `gpt-6-luna:high`: 1 de 26 al primer intento.
- Sin atribución de causa: falta separar fallos del plan, del builder, del entorno y de la puerta.

## Contexto (`node scripts/usage.mjs --sessions --since 2026-11-01`, Codex, `gpt-6-luna`)
- Antes del 25-nov: 113 de 190 sesiones con compactación, cerca de 59 mil tokens. Desde el 25-nov: 8 de 145.
- El registro no separa builder de otros usos; desde el 25-nov hay poco proyecto real. Sin datos de Haiku.

## Externo
- https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents — una funcionalidad por sesión y archivo de avance.
- https://www.anthropic.com/engineering/harness-design-long-running-apps — reiniciar fue necesario con Sonnet 4.5 y dejó de serlo con modelos posteriores.
- No demuestra el efecto en Luna ni en Haiku.

## Comprobado al escribir los tramos
- `verify` ejecuta de `tests/kit-run/` solo `run.mjs`, `lanzador.test.mjs` y `pegado.test.mjs`. Los otros 8 archivos: 64 pruebas pasan y 1 falla (`retorno-invalido.test.mjs` espera `builder-1-3.log`; hoy el máximo son dos corridas).
- El sello excluye la cabecera (cambiar `segment:` no lo altera), pero marcar una casilla de *Steps* sí; la puerta marca casillas con `kit-close` (probado con una copia temporal).
- `kit-check.mjs` no menciona `tramo-N.md`: por eso los tramos van dentro de `plan.md`.
- Aviso esperado de `review-plan` por no usar `continuity`: es intencional (D-01).

## Criterios que la puerta no ejecuta (reproducido con un plan temporal)
- `tools/check/parse.mjs` solo reconoce `check with`; `templates/plan.md:52` escribe `check`: la fila sale «sin comando».
- Con `Falla antes:` en la misma línea (como pide `prueba-primero`), el esperado incluye ese texto: «no automatizable».
- Solo se automatiza `exit N`, `falla` o `contiene «…»`; `expect pass` no. `*` sin comillas queda bloqueado.
- En `changes/`: 154 líneas A# usan `check` y 50 `check with`. «No automatizable» no bloquea la puerta.
- Se incluye en el tramo 1 (parser) y en el tramo 3 (plantilla y revisor). Es alcance añadido: confirmar en Gate 1.
- Por eso este plan no usa `prueba-primero`; el fallo previo se anota en *Notes* como paso.

## Línea base antes de construir (2026-12-07)
- Exit 0: `tests/kit-check/{ejecutar,parse}.test.mjs`, `tests/kit-check/run.mjs`, `tests/kit-run/run.mjs`, `tests/review-plan/*` y `tests/context-size/*`.

## Puerta por tramo (hallado al construir el tramo 1)
- `tools/check/cierre.mjs:223-237`: solo el modo ticket filtra por tramo. Sin `tickets/` y con tramos en `plan.md`, la puerta del tramo N exige casillas, A# y cobertura de todo el plan.
- Reproducido en un repo temporal: tramo 1 completo de dos → errores `cobertura`, `casillas` y `A2 sin corrida en Evidence`.
- `runs.jsonl` (45 carpetas): en tramos no finales, la puerta registra 12 `falla` y 2 `no_verificable`. No separé cuántas fallas vienen de esto; con `tramo-N.md` las casillas sí se filtran.
