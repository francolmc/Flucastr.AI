# Diagnóstico P15 (conciliado, segmento 10, A6)

## Fuentes y comando

- Registros: `changes/done/P00*` … `changes/done/P12*` (`runs.jsonl`), leídos en crudo. Se excluyen las líneas sin `resultado` de nivel superior (terminaciones) y RECTIFICACION. Cuenta como falla `devuelto` o `PAUSED`; `DONE` cuenta como evento sin falla.
- Devoluciones manuales: viñetas `- Devuelto: <categoría> — …` dentro de `## Notes` de cada `plan.md` de P00–P12.
- Comandos (desde la raíz del repo):
  - `node changes/P15-core-planner-builder/contar.mjs` (resumen JSON)
  - `node changes/P15-core-planner-builder/contar.mjs --eventos` (una fila TSV por evento de falla)
- Las cifras del borrador anterior se reproducen con esos comandos; las que no, se declaran abajo.

## Cifras reproducidas

| Medida | Valor |
|---|---|
| Tramos con eventos | 27 (en 14 carpetas con `runs.jsonl`) |
| Tramos con falla | 24 de 27 (3 solo `DONE`: P04 t3, P09 t5, P11 t2) |
| Eventos contados / de falla | 86 / 68 |
| Primera señal (por tramo con falla) | puerta 10, verify 9, scope 2, access 2, desconocida 1 |
| Paso máximo por tramo | 0: 5, 1: 8, 2: 6, 3: 5, 4: 3, sin dato: 0 |
| Paso ≥3 | 8 de 27 tramos (29,6 %) |
| Señales en eventos de falla | verify 24, puerta 20, RETURNED 10, scope 6, access 5, tope 1, desconocida 2 |
| Excluidas | 25 terminaciones, 1 RECTIFICACION |
| Líneas que el validador de `runs-report` rechaza, con evento de falla | 0 tras la corrección del segmento 11 (antes 8, todas con `motivo_relanzamiento: "motivo=verify"`; ver «Diferencias»). Estas cifras cuentan en crudo, así que incluían esas 8 líneas. |
| Devoluciones manuales en Notes | 17 viñetas: defecto 15, omisión 2 (verify 0, otro 0) |

Las cifras del plan (Exploration) coinciden con estas: 27 tramos, 24 con falla, primera señal 10/9/2/2/1, paso máximo 5/8/6/5/3.

## Tramos (fuente: `contar.mjs --eventos`; señales de falla en orden de línea)

Paso máximo: número mayor de `paso` en el tramo; «—» si el tramo no tiene falla. `*` = línea que el validador rechazaba antes de la corrección del segmento 11 (A9); tras ella, ninguna.

| Carpeta t# | Eventos de falla (señal) | Paso máx. | Devoluciones manuales (Notes) |
|---|---|---|---|
| P00 t1 | verify, verify | 1 | omisión en `plan.md:150` (t3; sin runs de t3) |
| P01 t1 | verify, tope, verify | 1 | — |
| P01 t5 | verify ×4 | 3 | defecto `plan.md:274`, `:281` |
| P02 t1 | puerta ×3 | 2 | — |
| P02 t2 | puerta, RETURNED ×5 | 3 | defecto `plan.md:389`, `:394`, `:404`; omisión `:399` |
| P03 t1 | puerta ×3 | 2 | — |
| P03 t2 | puerta | 0 | — |
| P04 t1 | verify, puerta | 1 | — |
| P04 t3 | — (solo DONE) | — | — |
| P05 t1 | verify, scope, verify, scope | 2 | — |
| P05 t5 | puerta, RETURNED, access | 2 | — |
| P06 t1 | verify, verify, scope, puerta | 3 | — |
| P07 t1 | scope | 0 | — |
| P07 t7 | scope | 0 | — |
| P07 t8 | puerta, verify, RETURNED, verify | 3 | defecto `plan.md:258` |
| P08b t1 | puerta, scope, puerta | 1 | — |
| P08b t2 | access, access, puerta, RETURNED | 1 | — |
| P08c t1 | access, verify, verify, access | 2 | defecto `plan.md:182` |
| P08c t2 | verify | 1 | defecto `plan.md:177` |
| P09 t1 | puerta, puerta | 1 | — |
| P09 t2 | puerta, puerta | 1 | — |
| P09 t4 | puerta, RETURNED, RETURNED | 2 | defecto `plan.md:349`, `:353` |
| P09 t5 | — (solo DONE) | — | — |
| P11 t1 | verify | 1 | defecto en `plan.md:110` **sin viñeta**: no se cuenta |
| P11 t2 | — (solo DONE) | — | — |
| P12 t2 | desconocida, verify, desconocida, verify | 1 | defecto `plan.md:426`, `:428`, `:430` |
| P12 t3 | verify, verify, verify | 2 | defecto `plan.md:420`, `:423` |

Suma de filas: 68 eventos de falla en 24 tramos; coincide con el resumen.

Las señales «desconocida» de P12 t2 están escritas literalmente en el registro (`"senal":"desconocida"`, `clase: entorno`, herramienta `pi`); no son ausencia de dato. No bastan para atribuir la causa a acceso.

## Diferencias con el borrador anterior

- «16 señales»: no se reproduce. Con la lectura de `contar.mjs` hay 68 eventos de falla; si se restringe a puerta y scope, hay 26 (20 + 6). La cifra de 16 se retira.
- «36 líneas corruptas»: `scripts/runs-report.mjs` rechaza 41 líneas en todo `changes/`. Desglose: P00–P12, 34 (25 terminaciones, 1 RECTIFICACION y 8 eventos de falla; P08c 13, P12 16, P11 4, P10 1); P15, 5; evals-builder y ritmo, 2 (`motivo_relanzamiento` fuera de vocabulario). «36» no coincide con ningún recuento actual. Corrección del segmento 11 (A9): las 15 líneas con `motivo_relanzamiento: "motivo=verify"` de `runs.jsonl` se leen como `verify`; `scripts/runs-report.mjs` rechaza ahora 26 líneas, todas `builder_ms` de terminaciones (P08c 10, P12 12, P11 3, P10 1; P15, evals-builder y ritmo, 0). `contar.mjs` pasa de 8 a 0 líneas no válidas por el informe, y de 8 a 0 de ellas con evento de falla.
- «Prevención» por fila: se quita. Esa columna no tenía respaldo en los registros ni en Notes; el texto anterior mezclaba hipótesis de prevención con causas.
- Filas «P00 t3 RETURNED manual» y «P12 t3 ×3»: P00 t3 es una omisión manual sin registros de t3; P12 t3 tiene 3 eventos `verify` (aceptados por el validador tras la corrección del segmento 11), no 3 devoluciones manuales.
- Notes en viñetas: 17 (defecto 15, omisión 2). Hay una devolución más en P11 `plan.md:110` sin viñeta; no se cuenta.

## Lo que el conteo no muestra

- Antes de la corrección del segmento 11, tres tramos con primera señal dependían de líneas que el validador rechazaba (P08c t2, P11 t1, P12 t3); el informe de `scripts/kit report` no las veía. Tras ella, las acepta.
- La causa de cada falla no está en los registros: `senal` indica la señal, no el motivo. Causa desconocida significa que el histórico no distingue error del plan, del builder o de la revisión; no se cuenta como causa atribuida.
- Pi (P08c, P12 t2): no verificado en ejecución real.

## Hipótesis (no probadas)

- H1: P07 t7 sugiere que el alcance del plan sin superficie completa provoca `scope`; un caso, no generalizable.
- H2: P03 t1, P04 t1 y P09 sugieren cierre incompleto; no demuestra ausencia de ejecución previa.
- H3: P02 t2 y P12 sugieren revisión tardía de criterios; no se ha probado.
- H4: P06 ofrece escalado tras errores de evidencia; plausible, no probado causalmente.

Ninguna hipótesis cambia una meta. Las metas de D-04 (puerta <15 %, paso ≥3 <10 %, alguna falla <60 %) son provisionales.
