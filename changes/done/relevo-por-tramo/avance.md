# Avance — relevo-por-tramo

<!-- generado, no editar: lo escriben kit-nota y el harness. Los pasos son declaraciones del builder. -->

## Tramo 1 de 4 — cada tramo deja un informe y el siguiente lo recibe · en curso

- [x] 1.1 Ajusta `tests/kit-run/retorno-invalido.test.mjs` · declarado 15:21
- [x] 1.2 Casos en `tests/kit-check/parse.test.mjs` · declarado 15:22
- [x] 1.3 Cambia `tools/check/parse.mjs` · declarado 15:22
- [x] 1.4 Crea `tests/kit-run/relevo.test.mjs` · declarado 15:24
- [x] 1.5 Crea `tools/run/relevo.mjs` · declarado 15:35
- [x] 1.6 Cablea `runtime/kit-run.mjs` · declarado 15:35

## Tramo 2 de 4 — la puerta evalúa solo hasta el tramo activo · en curso

- [x] 2.1 Añade los casos en `tests/kit-close/run.mjs` · declarado 15:42
- [x] 2.2 En `tools/check/cierre.mjs` y `runtime/kit-close.mjs`, añade el modo del contrato · declarado 15:43
- [x] 2.3 En `tools/run/puerta.mjs`, usa el modo · declarado 15:49

## Tramo 3 de 4 — `kit run` encadena los tramos · en curso

- [x] 3.1 Añade en `tests/kit-run/preflight.test.mjs` los casos del sello · declarado 15:53
- [x] 3.2 En `tools/run/preflight.mjs`, normaliza las casillas al calcular la huella · declarado 15:53
- [x] 3.3 Crea `tests/kit-run/encadenar.test.mjs` con los bordes · declarado 15:59
- [x] 3.4 En `runtime/kit-run.mjs`, implementa el encadenado del contrato · declarado 15:59
- [x] 3.5 Documenta `encadenar: si` en `docs/kit-run.md` · declarado 16:07
- [x] 3.6 En `tools/verify/usage-and-run.sh`, corre `tests/kit-run/*.test.mjs` en el paso 13 y `tests/kit-check/*.test.mjs` en el 16 · declarado 16:07
- [x] 3.7 En `tests/kit-run/encadenar.test.mjs`, casos de sello cambiado entre tramos y `paso` por tramo · declarado 16:12
- [x] 3.8 En `runtime/kit-run.mjs`, cumple esas dos líneas del contrato · declarado 16:16

## Tramo 4 de 4 — el planner solo entrega tramos completos · en curso

- [x] 4.1 Añade casos en `tests/review-plan/tramo-listo.test.mjs` · declarado 16:31
- [x] 4.2 En `scripts/review-plan.mjs`, implementa el contrato · declarado 16:25
- [x] 4.3 En `templates/plan.md` y `core/skills/plan-change/references/template.md`, añade marca y campos y cambia *Evidence* por *Notes* en el paso 1.1 · declarado 16:25
- [x] 4.4 En `core/skills/plan-change/SKILL.md`, exige explorar hasta completar los campos y sin preguntas abiertas · declarado 16:26
- [x] 4.5 En `core/skills/plan-change/references/segments.md`, reemplaza la preferencia por `continuity` para builder `low` · declarado 16:26
- [x] 4.6 En `core/skills/plan-change/references/segments.md`, deja `encadenar: si` como opción pedida por la persona (ver *Notes*) · declarado 16:33

