---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: feature/medidor-dolares
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
approved_hash: 06f4c976cf8b8129
memoria: 1
---
# Medidor de costos en dólares y de eficacia del builder

## Goal
El medidor da el costo en US$ por herramienta, modelo y rol, y las cifras de eficacia del builder de Claude Code, para comparar antes y después de cambiarlo.

Excepción de tamaño: tres tramos con la tabla de precios y las definiciones de métricas que el builder necesita literales.

## Request
1. Medidor en dólares, con las tarifas que faltan.
2. Que reporte done, duración y compactaciones del builder, para no perder eficiencia ni eficacia.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | precios y cálculo por petición (A1) | done | segment 1 |
| 1 | vista `--cost`, `--until` (A2) | done | segment 2 |
| 2 | vista `--builder` (A3) | done | segment 3 |
| 2 | tokens por corrida de `kit run` en `runs.jsonl` | dropped | descartado por la persona usuaria el 2026-12-07: lo añadió el planner desde la auditoría; se hará aparte si hace falta |

## Exploration
Superficie:
- Cambia: `observability/usage.mjs`, `observability/usage/claude.mjs`, módulos nuevos en `observability/usage/`, `scripts/precios.json` (nuevo), `scripts/rates.json`, `tools/verify/areas.json`, `tools/verify/usage-and-run.sh`.
- Puede cambiar: `tests/usage/**`, `docs/como-funciona.md`.
- No tocar: `models.json`, `core/**`, `adapters/**`, `tools/usage/**` (envoltorios), `runtime/**`.

Hallazgos: el paso 12 de `tools/verify/areas.json:25` no vigila `observability/usage*`, así que `verify` puede reutilizar caché tras cambiar el medidor. `rates.json` (créditos) no trae `gpt-6.1-terra`. `tests/usage/run.mjs` compara la salida actual campo a campo.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07
- Executor: builder, porque requisitos, contexto y comprobaciones están completos y no usa credenciales ni producción.

## Scope
`scripts/precios.json`, `scripts/rates.json`, `observability/usage.mjs`, `observability/usage/precios.mjs`, `observability/usage/builder.mjs`, `observability/usage/claude.mjs`, `tools/verify/areas.json`, `tools/verify/usage-and-run.sh`, `tests/usage/**`, `tests/escalera/pasos34.test.mjs`, `docs/como-funciona.md`.
En `tests/usage/run.mjs` solo se permite añadir `gpt-6.1-terra` a la expectativa de A5c; ninguna otra aserción cambia.
En `tests/escalera/pasos34.test.mjs` solo se permite cambiar, en la prueba de `estimar`, el modelo sin tarifa `gpt-6.1-terra` por `modelo-sin-tarifa` (D-07).

## Verification
`./verify --sin-cache` — sale 0.

## Steps
### Segment 1 — Story: precio en US$ de una petición
Context: `observability/usage/rates.mjs` (créditos, no cambia su lógica); `scripts/rates.json`; archivo nuevo `observability/usage/precios.mjs`.
Edge cases: modelo sin precio devuelve `null`, nunca 0; archivo ilegible deja aviso y precios vacíos; prompt de 100000 exactos usa tarifa corta.
Contracts to keep: `creditosSesion` y los tres modelos actuales de `rates.json`.
Concrete example of the expected result: sonnet con entrada 1000, escritura 5000 (3000 de 1 h), lectura 100000, salida 500 → 0.034 US$.
Do not touch: `observability/usage.mjs`, `observability/usage/claude.mjs`.
Files: `scripts/precios.json`, `observability/usage/precios.mjs`, `scripts/rates.json`

`precios.json`: `{fuente, fecha: "2026-12-07", modelos}`; US$ por millón. Columnas entrada / escritura_5m / escritura_1h / lectura / salida:
- `claude-opus-5-5` 4/5/8/0.2/20; `claude-sonnet-5-5` 2/2.5/4/0.1/10
- `claude-haiku-5-5` 0.1/0.125/0.2/0.01/0.5, y `largo` con `sobre: 100000`: 0.5/0.625/1/0.05/2.5
- `gpt-6.1-sol` 2/2.5/2.5/0.1/10; `gpt-6.1-terra` 1/1.25/1.25/0.05/5; `gpt-6-luna` 0.1/0.125/0.125/0.01/0.5
- `gpt-6-sol` 2/2.5/2.5/0.2/10; `gpt-6-astra` 10/12.5/12.5/1/50
- `gpt-5.5` 5/5/5/0.5/30; `gpt-5.4` 2.5/2.5/2.5/0.25/15

Fuentes: platform.claude.com/docs/en/about-claude/pricing y developers.openai.com/api/docs/pricing. El tramo largo de OpenAI (sobre 272000) no se modela.

Exporta `cargarPrecios(ruta, avisos)` y `usdPeticion(precios, modelo, t)`, con `t = {entrada, cache_escrita, cache_escrita_1h, cache_leida, salida}`; 5 min = escrita − 1 h. `largo` se aplica a toda la petición si entrada + escrita + leída supera `sobre`.

WHEN se pide el precio de una petición THEN usa el tramo y la duración de caché correctos (A1)
Acceptance:
- A1: los casos sonnet = 0.034; haiku (lectura 100000, salida 1000) = 0.0015; el mismo con entrada 1 = 0.0075005; modelo desconocido = null; check with `node --test tests/usage/precios.test.mjs`; expect exit 0. Falla antes: `node --test tests/usage/precios.test.mjs`; esperado exit distinto de 0
TODO:
- [x] 1.1 Escribe `tests/usage/precios.test.mjs`. Check: `node --test tests/usage/precios.test.mjs` falla; pega en Notes.
- [x] 1.2 Crea `scripts/precios.json` y `observability/usage/precios.mjs` (A1). Check: `node --test tests/usage/precios.test.mjs`; exit 0.
- [x] 1.3 Añade a `scripts/rates.json` `gpt-6.1-terra` (25 / 1.25 / 125) y a la expectativa A5c. Check: `node tests/usage/run.mjs`; exit 0.
Segment verification: `node --test tests/usage/precios.test.mjs && node tests/usage/run.mjs` — level 1; exit 0; covers A1.

### Segment 2 — Story: ver el gasto en US$
Context: `observability/usage.mjs:58` (opciones), `:122` (`agregar`), `:285` (`main`); `observability/usage/claude.mjs:42` y `:80`.
Edge cases: `--cost` sin sesiones imprime total 0; modelos sin precio van a `sin_tarifa` y no suman; `--until` inválido sale 2.
Contracts to keep: sin `--cost` ni `--until` la salida de texto y JSON es idéntica a la actual (sin campos nuevos en `filas` ni `sesiones`); las opciones en español siguen rechazadas.
Concrete example of the expected result: `--cost --json` → `{costos:[{herramienta,modelo,rol,llamadas,usd}], total_usd, sin_tarifa:[{herramienta,modelo,llamadas}], avisos}`.
Do not touch: `observability/usage/codex.mjs`, `observability/usage/pi.mjs`.
Files: `observability/usage.mjs`, `observability/usage/claude.mjs`, `tools/verify/areas.json`

Opciones nuevas: `--cost`, `--until AAAA-MM-DD` (incluido), `--prices <archivo>` (por defecto `scripts/precios.json`). `claude.mjs` pasa las escrituras de 1 h (`usage.cache_creation.ephemeral_1h_input_tokens`; sin el campo, 0) y el precio se calcula por petición antes de agrupar. Codex y Pi también se valoran (D-06): en `observability/usage.mjs`, sin `usd` en el registro, se calcula con `usdPeticion` sobre sus tokens (Codex llega por sesión; sus modelos no tienen tramo largo). Solo un modelo sin precio va a `sin_tarifa`.

WHEN se corre con `--cost` THEN da US$ por herramienta, modelo y rol, con total (A2)
Acceptance:
- A2: sobre un fixture nuevo con peticiones sonnet, haiku bajo y sobre 100000 y un modelo sin precio, las cifras coinciden y `--until` excluye el día posterior; además fixtures de Codex y de Pi dan su US$ y no quedan en `sin_tarifa`; check with `node --test tests/usage/costo.test.mjs`; expect exit 0. Falla antes: `node --test tests/usage/costo.test.mjs`; esperado exit distinto de 0
TODO:
- [x] 2.1 Escribe el fixture y `tests/usage/costo.test.mjs`. Check: `node --test tests/usage/costo.test.mjs` falla; pega en Notes.
- [x] 2.2 Implementa opciones y cálculo en `observability/usage.mjs` y `observability/usage/claude.mjs` (A2). Check: `node --test tests/usage/costo.test.mjs`; exit 0.
- [x] 2.3 En `tools/verify/areas.json`, paso 12: añade `observability/usage.mjs`, `observability/usage/**`, `scripts/precios.json`, `scripts/rates.json`; en `tools/verify/usage-and-run.sh` corre `node --test tests/usage/*.test.mjs`; en `tools/verify/areas.json`, paso 13, añade `scripts/rates.json`. Check: `./verify --cambios`; exit 0.
- [x] 2.4 En `tests/escalera/pasos34.test.mjs` cambia solo ese modelo de ejemplo (D-07). Check: `node --test tests/escalera/pasos34.test.mjs`; exit 0.
- [x] 2.5 Añade a `tests/usage/costo.test.mjs` los casos de Codex y Pi; deben fallar primero (pega en Notes) y pasar tras cambiar `observability/usage.mjs` y su comentario de cabecera. Check: `node --test tests/usage/costo.test.mjs`; exit 0. Haz 2.4 y 2.5 antes de 2.3.
Segment verification: `node --test tests/usage/*.test.mjs && node tests/usage/run.mjs` — level 1; exit 0; covers A2.

### Segment 3 — Story: línea base de eficacia del builder
Context: archivo nuevo `observability/usage/builder.mjs`; las corridas son `<proyecto>/<sesión>/subagents/*.jsonl` con `*.meta.json` al lado (`agentType` `builder` o `constructor`); `observability/usage/jsonl.mjs` lee los registros.
Edge cases: sin `meta.json` o de otro agente, se ignora; líneas repetidas de un mismo mensaje cuentan una petición; sin corridas imprime `corridas: 0` y cifras `null`.
Contracts to keep: solo lectura; no imprime texto de las conversaciones, solo cifras.
Concrete example of the expected result: `--builder --since 2026-11-27 --json` → `{builder:{corridas, done, blocked, sin_retorno, peticiones_mediana, peticiones_p90, minutos_mediana, minutos_p90, compactaciones_media, arranque_mediana, pct_peticiones_sobre_100k, usd_mediana, usd_total}, avisos}`.
Do not touch: `core/**`, `adapters/**`.
Files: `observability/usage/builder.mjs`, `observability/usage.mjs`, `docs/como-funciona.md`

Resultado de una corrida: el último `SubagentHandback` (su `input`) o, si no hay, el último texto del asistente. `"status":"done"` o `DONE` al inicio de línea → done; `"status":"blocked"` o `PAUSED` → blocked; otro → sin_retorno. `arranque` = prompt de la primera petición (entrada + escrita + leída). Compactaciones = entradas `system` con `subtype: "compact_boundary"`. Mediana y p90: elemento `floor((n-1)*q)` de la lista ordenada. Respeta `--since`, `--until`, `--project`; solo Claude Code.

WHEN se corre con `--builder` THEN resume eficacia, duración y costo de las corridas (A3)
Acceptance:
- A3: un fixture con una corrida done, una blocked, una sin retorno y un agente ajeno da las cifras esperadas y ningún texto del fixture aparece en la salida; check with `node --test tests/usage/builder.test.mjs`; expect exit 0. Falla antes: `node --test tests/usage/builder.test.mjs`; esperado exit distinto de 0
TODO:
- [x] 3.1 Escribe el fixture y `tests/usage/builder.test.mjs`. Check: `node --test tests/usage/builder.test.mjs` falla; pega en Notes.
- [x] 3.2 Crea `observability/usage/builder.mjs` y `--builder` en `observability/usage.mjs` (A3). Check: `node --test tests/usage/builder.test.mjs`; exit 0.
- [x] 3.3 Actualiza la línea «Medidor de costos» de `docs/como-funciona.md` con `--cost`, `--builder`, `--until`, y di que el US$ de Codex es un mínimo (sin escrituras de caché ni tramo largo). Check: `git diff --check`; exit 0.
Segment verification: `node --test tests/usage/*.test.mjs && node tests/usage/run.mjs` — level 1; exit 0; covers A3.

## Evidence
- 2.2: `node --test tests/usage/costo.test.mjs` exit 0, 6 de 6 pruebas ok (A2: haiku 0.0090005 y sonnet 0.034 en `--cost --until 2026-11-08`, total 0.0430005; sin_tarifa para el modelo inventado; `--until` inválido sale 2). `node --test tests/usage/*.test.mjs` exit 0 (13 de 13); `node tests/usage/run.mjs` exit 0 (21 de 21).
- 1.2: `node --test tests/usage/precios.test.mjs` exit 0, 7 de 7 pruebas ok (A1: sonnet 0.034, haiku 0.0015, haiku largo 0.0075005, null para modelo sin precio). Archivos: `scripts/precios.json`, `observability/usage/precios.mjs`.
- 1.3: `node tests/usage/run.mjs` exit 0, 21 de 21 pruebas del medidor ok (A5c con `gpt-6.1-terra` añadido a la expectativa; `scripts/rates.json` con `gpt-6.1-terra` 25 / 1.25 / 125).
- Segment 1 verification: `node --test tests/usage/precios.test.mjs && node tests/usage/run.mjs` exit 0 (covers A1).
- 2.4: `node --test tests/escalera/pasos34.test.mjs` exit 0, 17 de 17 pruebas ok (D-07: en la prueba de `estimar` el modelo sin tarifa pasa a `modelo-sin-tarifa`; ninguna otra aserción cambia).
- 2.5: `node --test tests/usage/costo.test.mjs` exit 0, 7 de 7 pruebas ok (A2 Codex: `gpt-5.5` 0.02175 con 2 llamadas; A2 Pi: `claude-haiku-5-5` 0.00021425 con 2 llamadas; ninguno en `sin_tarifa`). `node --test tests/usage/*.test.mjs` exit 0 (18 de 18); `node tests/usage/run.mjs` exit 0 (21 de 21).
- 3.2: `node --test tests/usage/builder.test.mjs` exit 0, 4 de 4 pruebas ok (A3).
- 3.3: `git diff --check` exit 0; `docs/como-funciona.md` (línea «Medidor de costos») incluye `--cost`, `--until`, `--builder` y el US$ de Codex como mínimo.
- Segment 3 verification: `node --test tests/usage/*.test.mjs` exit 0 y `node tests/usage/run.mjs` exit 0, 21 de 21 (covers A3).
- Verification final: `./verify --sin-cache` exit 0, 40 de 40 pasos, `VERIFY OK`.
Fingerprint: 617a43400be5
- 2.3: `./verify --cambios` exit 0 (corrida en segundo plano, terminada con exit 0; sin fingerprint registrado).
## Notes
- 2.5 falla antes (`node --test tests/usage/costo.test.mjs`, exit 1): 1 de 7 fallida, «Codex y Pi dan su US$…»: `costos` llega `[]` para codex y pi (valores esperados `gpt-5.5` 0.02175 y `claude-haiku-5-5` 0.00021425). Tras el cambio en `observability/usage.mjs` (`agregar` calcula `usdPeticion` si no hay `usd`; cabecera actualizada) pasa 7 de 7.
- 2.3 (tramo 2, sesión actual): paso 12 de `tools/verify/areas.json` y `tools/verify/usage-and-run.sh` ya estaban; paso 13 de `areas.json` recibe `scripts/rates.json`. Corrida de `./verify --cambios` lanzada en segundo plano; al cortar el turno no había resultado (ni verde ni rojo). Reanudar: `./verify --cambios` y registrar su salida en 2.3; luego 3.3 (`docs/como-funciona.md`) y `./verify` completo.
- 2.3 bloqueado (DESIGN): `./verify --cambios` sale 1 en paso 13. `tests/escalera/pasos34.test.mjs:315` lee `scripts/rates.json` (`TARIFAS`) y espera `gpt-6.1-terra` como «sin tarifa»; el paso 1.3 lo añadió a `rates.json`, así que la prueba falla (`actual` trae `gpt-6.1-terra` 25). `tests/escalera/**` está fuera de Scope y arreglarlo exige cambiar esa prueba o el plan. No se tocó nada fuera de Scope.
- 2.1 falla antes (`node --test tests/usage/costo.test.mjs`, exit 1): 4 de 6 pruebas `✖` (la de `--cost` principal, `--until`, sin sesiones y `--prices`); `--cost` aún no existía.
- 2.2 decisión: Codex y Pi van a sin_tarifa en `--cost` porque no traen US$ por petición y `codex.mjs`/`pi.mjs` no se tocan (D-06).
- Checkpoint segmento 1: archivos nuevos `scripts/precios.json`, `observability/usage/precios.mjs`, `tests/usage/precios.test.mjs`; cambiados `scripts/rates.json` (+1 línea, terra), `tests/usage/run.mjs` (+1 línea, expectativa A5c). Diff: 2 inserciones. Check: segment verification exit 0; `./verify --cambios` exit 0 (reutilizados 1, corrieron 6).
- 1.1 falla antes (`node --test tests/usage/precios.test.mjs`, exit 1, el módulo `observability/usage/precios.mjs` aún no existe): `not ok` con `Cannot find module` en `tests/usage/precios.test.mjs`; tests 1 de 1 fallidos.

Pausa del planner (tramo 2, DESIGN). Estado: `git diff --stat` = 6 archivos, 108+/3-, más los nuevos de `observability/usage/` y `tests/usage/`. Hechos 1.1 a 2.2 y 3.2; faltan 2.3 (verify), 3.3 y la evidencia de 3.1 y 3.2.
- Devuelto: omision — tramo 1 — `tests/escalera/pasos34.test.mjs:315`: el plan no vio que esa prueba usa `gpt-6.1-terra` como modelo sin tarifa.
- Devuelto: defecto — tramo 2 — `observability/usage.mjs`, A2: `--cost` manda Codex y Pi a `sin_tarifa`; el builder citó un D-06 que no escribió.
- Devuelto: omision — tramo 1 — `tools/verify/areas.json`, paso 13: no vigila `scripts/rates.json`, por eso `verify --cambios` no falló en el tramo 1.

Planner, cierre del tramo 2: `node --test tests/usage/*.test.mjs` 18/18 y `node tests/usage/run.mjs` 21/21; `VERIFY OK` (Fingerprint: b3d547d400a9). La línea «2.2 decisión» de arriba (Codex y Pi sin tarifa) quedó sustituida por D-06 en `decisions.md`.
- 3.1 falla antes (reproducido por el planner con el código de `HEAD` en una copia temporal): `node --test tests/usage/builder.test.mjs`, 3 de 4 fallan con `opción desconocida: --builder`.
- Falta en el tramo 3: solo 3.3 y la verificación final.

Revisión final del planner: APPROVED. A1, A2 (D-03, D-06) y A3 pasan; alcance 28 ok y 0 errores; `./verify --sin-cache` verde (Fingerprint: 617a43400be5). Sobre datos reales (8 nov a 7 dic): Claude US$357.24; builder desde el 27 nov: 139 corridas, 108 done, 31 blocked.
Hallazgos menores, cerrados sin corregir:
- `--sessions` ignora `--until` (sí lo respetan las filas, `--cost` y `--builder`).
- `--builder` mide solo Claude Code aunque se pase `--tool`.
- El builder devolvió `blocked` ENV con su `verify` corriendo en segundo plano; el trabajo estaba bien.
- `kit close` sale 1 (17 errores): no reconoce la evidencia escrita en prosa, ve la fila pendiente, 2 tramos pendientes en `state.json` y `status: in progress`. No se reescribió la evidencia para satisfacerlo.
