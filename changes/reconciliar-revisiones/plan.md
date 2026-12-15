---
status: done
format: 2
cobertura: 1
tramo-listo: 1
branch: feature/proceso-vivo
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: ca9965417c60a098
memoria: 1
---
# Conciliar revisiones y alcance acumulado

## Goal
Registrar revisiones históricas sin falsificar aceptación y revisar el alcance acumulado, sin reiniciar intentos de A5.

## Request
1. Conciliar de forma trazable los tramos 1 y 2 de `changes/proceso-vivo/`, cuyas revisiones APPROVED existen pero no se reflejan en `state.json`.
2. Revisar el alcance acumulado contra `main`, manteniendo separados los archivos de tramos aprobados y el tramo 5 aún pendiente; no ocultar cambios ni debilitar la puerta.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: selector explícito para registrar revisión histórica declarada | done | segment 1 |
| 2 | A2: inventario y revisión acumulada de alcance | done | segment 1 |

## Exploration
- `changes/proceso-vivo/plan.md` está partial; A5 no aprobado. Diagnóstico y límites: `changes/proceso-vivo/recuperacion-puerta.md`. Dos corridas y un rescate ya usados no se reinician.
- Revisiones históricas: `changes/proceso-vivo/tramo-1.md`, `tramo-2.md` y `historial.md`. `state.json` deriva de `runs.jsonl`; `runtime/kit-escalera.mjs:99` selecciona el tramo desde frontmatter. Una terminación no es revisión.
- `kit-scope` compara contra `main`, pero el plan parcial solo incluye el tramo actual. `--base 3ef8f78` no revisa cambios anteriores. `kit-check` no automatiza el `&&` de A5; ambas partes requieren revisión.
- Superficie: Cambia `runtime/kit-escalera.mjs`, `core/references/planner/workflow-detail.md`, `tests/escalera/cli.test.mjs` y `tests/escalera/reglas.test.mjs`; consumidores `scripts/kit-escalera.mjs`, `tools/run/escalera.mjs`, `tools/run/estado.mjs`, `tests/kit/kit.test.mjs` y `docs/kit-run.md`. No tocar `core/agents/builder.md`, capturas ni el código de A5. Las pruebas usan copias temporales y no mueven planes.
- Línea base: `node --test tests/escalera/cli.test.mjs tests/escalera/reglas.test.mjs` 32/32; `TMPDIR=/tmp ./verify` previo pasa con huella `1ba63983b735`, anterior a cualquier implementación futura. Existen cambios del rescate de A5 sin commit: conservar y pedir a la persona una base limpia antes de lanzar al builder.

## Evaluation
Añadir un selector histórico explícito al comando existente permite mantener el formato del registro y auditar la declaración; cuesta ampliar y probar una interfaz. Alternativa rechazada: editar `runs.jsonl` a mano o convertir automáticamente el DONE del builder en aceptación. La revisión acumulada compara todos los archivos con `main`, sin sustituirla por el diff desde el checkpoint. No pretende demostrar todavía la mejora general B15.6.

## Decisions already taken
- Resuelto: la persona aprobó preparar la conciliación trazable y revisión acumulada; no autoriza borrar registros, relanzar A5 ni declarar su aceptación.
- Resuelto: el selector histórico solo declara una revisión ya realizada; su bandera no demuestra por sí sola la evidencia. La persona o planner debe contrastarla antes de usarlo.
- Executor: builder porque se amplía una interfaz y su cobertura; contexto, exclusiones, pruebas y dependencias están definidos sin credenciales ni despliegue.

## Scope
Implementación: `runtime/kit-escalera.mjs`, `core/references/planner/workflow-detail.md`, `tests/escalera/cli.test.mjs`, `tests/escalera/reglas.test.mjs` y `changes/reconciliar-revisiones/`.
Alcance acumulado ya presente en esta rama, a revisar contra `main` y **no modificar en este tramo**: `changes/proceso-vivo/`, `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md`, `docs/como-funciona.md`, `observability/progress/avance.mjs`, `observability/progress/linea.mjs`, `scripts/kit-status.mjs`, `tests/kit-run/estado.test.mjs`, `tests/planner-validation/requisitos-vigentes.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/linea.test.mjs`, `tests/progress/run.mjs`, `tools/run/estado.mjs`. Su inclusión permite comprobar el diff acumulado, no autoriza alterar el trabajo anterior. No tocar backlog, A5, registros reales, verify, esquemas de captura, ni `core/agents/builder.md`.

## Verification
`TMPDIR=/tmp ./verify` — aceptación completa; indicar huella y pasos reutilizados. No demuestra evaluación real B15.6.

## Steps
### Segment 1 — Story: revisión histórica explícita y alcance trazable
Context: `runtime/kit-escalera.mjs:99` selecciona el tramo activo y el cierre explícito ya requiere `--resuelto --revision-aprobada`; `tests/escalera/cli.test.mjs:260` cubre esa protección.
Dependencies: Git y Node locales; `changes/proceso-vivo/` aporta historia y no debe escribirse. El criterio anterior sigue pendiente de revisión.
Edge cases: selector ausente; cero, negativo, no numérico, actual o futuro; sin segmento activo; cierre histórico ya registrado; eventos posteriores contradictorios; registros corruptos; combinación con `--salida`, `--rectificar` o `--paso`; intentos agotados del tramo activo. En usos rechazados salir 2 sin escribir.
Contracts to keep: sin selector se conserva el comportamiento actual; no reiniciar ni modificar límites del tramo activo, no borrar registros, no crear DONE desde una terminación sola, mantener rectificación y declaraciones existentes. Las pruebas no usan el historial real.
Do not touch: fuentes listadas como acumuladas, registros reales de `changes/proceso-vivo/`, backlog y `verify`.
Concrete example of the expected result: con activo 5 y revisión ya contrastada del tramo 2, `--resuelto --revision-aprobada --segment 2` anexa una declaración para tramo 2 y reconstruye estado; una repetición o `--segment 5` no escribe. Sin bandera no cambia la interfaz vigente.
Files: `runtime/kit-escalera.mjs`, `core/references/planner/workflow-detail.md`, `tests/escalera/cli.test.mjs`, `tests/escalera/reglas.test.mjs`.
WHEN un operador declara una revisión histórica THEN se registra solo el tramo indicado; WHEN se revisa la rama THEN se inventaría el alcance sin aprobar el criterio pendiente (A1, A2).
Acceptance:
- A1: el selector opcional `--segment N` solo se admite con `--resuelto --revision-aprobada`, para N positivo anterior al activo y con terminación existente no contradicha ni cierre vigente; rechaza duplicados o combinaciones inválidas sin escribir; conserva el comportamiento sin selector y nunca cierra automáticamente desde una terminación; check with `node --test tests/escalera/cli.test.mjs tests/escalera/reglas.test.mjs`; expect exit 0.
- A2: Evidence identifica cada archivo acumulado contra `main`, lo vincula con un tramo aprobado, el rescate pendiente o esta dependencia y registra cualquier discrepancia sin modificarlo; check with `git diff --name-only main`; expect exit 0 and inventory complete.
TODO:
- [ ] 1.1 Añadir regresiones CLI para A1 y revisar sintaxis; Check: `node --check tests/escalera/cli.test.mjs`; expect exit 0.
Tras 1.1 y antes de editar producto, ejecutar `node --test tests/escalera/cli.test.mjs`; debe fallar por el selector ausente; registrar el fallo en Notes.
- [ ] 1.2 Implementar selector histórico protegido y conservar la interfaz anterior (A1); Check: `node --test tests/escalera/cli.test.mjs tests/escalera/reglas.test.mjs`; expect exit 0.
- [ ] 1.3 Documentar revisión explícita y límites del selector sin decir que declara aceptación por sí solo (A1); Check: `node --test tests/escalera/reglas.test.mjs`; expect exit 0.
- [ ] 1.4 Inventariar rutas acumuladas en `changes/reconciliar-revisiones/plan.md` sin modificarlas (A2); Check: `git diff --name-only main`; expect exit 0 and inventory complete.
Segment verification: `node --test tests/escalera/cli.test.mjs tests/escalera/reglas.test.mjs` — level 1; exit 0; covers A1. A2 requiere revisión humana del inventario y diff.

## Evidence
- Revisión independiente APPROVED: A1 36/36 pruebas, incluidos los defectos devueltos; A2 inventario contrastado contra `git diff --name-only main`, con rescate de A5 identificado como pendiente. `kit-verificado` confirma aceptación vigente con huella d9b361069373; 9 pasos ejecutados y 31 reutilizados. `kit-scope` contra main: 0 errores y 1 no verificable por plan nuevo; contra f5725c7: 0 errores. `kit-check` no pudo automatizar: interpreta el nombre abreviado `tramo-2.md` citado en Exploration como archivo enlazado local inexistente; A1 se ejecutó manualmente y A2 se revisó manualmente, sin alterar el plan aprobado. Esto no aprueba A5 ni concilia registros reales.
- 1.1: `node --check tests/escalera/cli.test.mjs` — exit 0.
- 1.2: `node --test tests/escalera/cli.test.mjs tests/escalera/reglas.test.mjs` — 36/36 pass; los registros históricos usan relanzamientos/paso del tramo elegido (paso null si no hay dato), DONE rectificado no bloquea una terminación no contradicha y la escalera del activo conserva su límite.
- 1.3: `node --test tests/escalera/reglas.test.mjs` — 15/15 pass; la referencia aclara rectificación, contradicción posterior, cálculo desde historial del tramo y que no se inventa un paso desde N.
- 1.4 / A2: `git diff --name-only main` — exit 0; inventario acumulado completo y cotejado contra la base. Tramo 1 APPROVED (`tramo-1.md`): `observability/progress/avance.mjs`, `tests/progress/avance.test.mjs`; `docs/como-funciona.md` también recoge tramos 3–4. Tramo 2 APPROVED (`tramo-2.md`): `core/references/planner/planning.md`, `core/skills/plan-change/references/rules.md`, `tests/planner-validation/requisitos-vigentes.test.mjs`. Tramo 3 APPROVED (`tramo-3.md`): `observability/progress/linea.mjs`, `tests/progress/linea.test.mjs`. Tramo 4 APPROVED (`tramo-4.md`): `observability/progress/avance.mjs`, `observability/progress/linea.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/linea.test.mjs`, `tests/progress/run.mjs`. El soporte acumulado de segmento 5 aún partial/rescate, no aprobación A5: `scripts/kit-status.mjs`, `tools/run/estado.mjs`, `tests/kit-run/estado.test.mjs`, `tests/progress/avance.test.mjs`, `tests/progress/run.mjs`; se preservan junto con `plan.md`, `state.json`, `runs.jsonl`, `handoff.md`, `recuperacion-puerta.md`, `retorno-tramo-5-1.txt`, `retorno-tramo-5-rescate.txt` y `revision-tramo-5-2.txt`. Archivo de propuesta pendiente B15.1: `mapa.md`; contexto acumulado: `historial.md` y `plan-tramo-4-historico.md`. Registros de intentos/revisiones preservados y no editados: `retorno-tramo-2-1.txt`, `revision-tramo-3-1.txt`, `revision-tramo-4-1.txt`, `revision-tramo-4-2.txt`; especificaciones históricas no alteradas: `tramo-1.md` a `tramo-4.md`. Sin discrepancias de alcance detectadas: cada archivo de producto se vincula a los segmentos indicados; los únicos archivos de `changes/proceso-vivo/` son historia, rescate, contexto o estado registrado, y no se modificaron. El diff incluye las rutas documentales de este cambio (`plan.md`, `revision-1.txt`, `handoff.md`, `runs.jsonl`, `state.json`) y los cuatro archivos de implementación/documentación/pruebas; las rutas de `changes/proceso-vivo/` son parte del checkpoint y no se editaron.
- Verificación final: `TMPDIR=/tmp ./verify` — VERIFY OK; Fingerprint: d9b361069373 (9 pasos ejecutados, 31 reutilizados; 40 pasos en total).

## Notes
- Tras aprobación de evidencia por la persona, contrastadas las revisiones APPROVED de `changes/proceso-vivo/tramo-1.md` y `changes/proceso-vivo/tramo-2.md`, se ejecutó `kit-escalera --resuelto --revision-aprobada --segment 1` y después `--segment 2` contra ese plan. Ambos salieron 0; registros anteriores preservados. `kit-status` informa 4/5. A5 sigue partial y sin revisión aprobada; la puerta y la Coverage futura aún requieren resolución.
- 1.1: `node --test tests/escalera/cli.test.mjs` antes de producto falló como se esperaba: `opción desconocida --segment` (18 pass, 1 fail); regresión reproduce selector ausente.
- Checkpoint tramo 1 completado: `runtime/kit-escalera.mjs`, `core/references/planner/workflow-detail.md`, `tests/escalera/cli.test.mjs` y este plan; selector histórico protegido, documentado y cubierto con fixtures temporales. Suite de segmento 34/34 y verificación completa pasan (5924ebabf35e). El inventario acumulado contra `main` identifica los archivos previos; no se modificaron archivos ni registros de `changes/proceso-vivo/`. A5, intentos agotados y B15.6 siguen pendientes; no se ejecutó el selector contra el historial real ni se cerró A5.
- Devuelto: defecto — tramo 1 — A1: selector histórico calcula `h` desde el tramo activo y asigna el número de tramo a `paso` y `resuelto_por`. Reproducido en temporal: activo 5 con un relanzamiento y cierre histórico 2 genera tramo 2 con `relanzamientos:1`, `paso:2`, `resuelto_por:2` aunque el historial del tramo 2 no los registra. Contamina la trazabilidad de la escalera; el número de tramo no es un paso de recuperación. Además rechaza cualquier DONE anterior, incluso si está rectificado, en vez de distinguir un cierre vigente. Preservar límites y pruebas. Punto de control f5725c7 confirmado por la persona; árbol limpio antes de reanudar.
- Reanudación: las regresiones nuevas fallaron antes de producto (campos históricos contaminados; DONE rectificado rechazado). Corregido usando historial por segmento, campos de paso solo si están registrados y detección de cierres DONE vigentes; contradicción posterior sigue rechazándose sin escritura. Inventario `git diff --name-only main` verificado; archivos/registros de `changes/proceso-vivo/` se conservan sin tocar.
- Checkpoint tras RETURNED: cambios en `runtime/kit-escalera.mjs`, `core/references/planner/workflow-detail.md`, `tests/escalera/cli.test.mjs` y Evidence/Notes de este plan. Pruebas relacionadas 36/36, `./verify --cambios` OK (d9b361069373), verificación final 40 pasos OK (9 ejecutados, 31 reutilizados; Fingerprint d9b361069373). Sin cambios en `changes/proceso-vivo/` ni modificación de sus registros.
