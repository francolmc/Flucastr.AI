---
status: partial
format: 2
cobertura: 1
prueba-primero: 1
branch: fix/limpieza-kit
base: main
repos: [.]
executor: builder
segment: 5
type: code
approved_hash: 77a30b7adbb76f6c
---
# Limpieza del kit: control de intentos para pilotos

## Goal
Permitir pilotos de `kit run` con un intento por invocación, sin relanzamientos automáticos, sin afirmar que existe un límite de gasto. Mantener el comportamiento predeterminado y preparar mediciones reales sujetas a autorización posterior.

## Request
1. Auditar el kit y generar un plan de limpieza.
2. Recuperar verify y corregir contradicciones comprobadas.
3. Conciliar historia y planes con evidencia.
4. Examinar duplicaciones y compatibilidad antes de retirar componentes.
5. Preparar controles optativos y pruebas simuladas sin gasto antes de pilotos reales.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | — auditoría y plan | done | historial-tramos-1-4.md |
| 2 | A1–A4: verify y documentación | done | historial-tramos-1-4.md |
| 3 | A5: archivos históricos autorizados | done | historial-tramos-1-4.md |
| 3 | — clasificación histórica y estado honesto de kit-run | done | clasificacion-pendientes.md y changes/kit-run/plan.md |
| 4 | — mapa y política conservadora de compatibilidad | done | compatibilidad-conciliacion.md |
| 5 | A6, A7: control y compatibilidad | done | segment 5 |
| 5 | — exigir pilotos y <3 para cerrar la limpieza | dropped | D-06: la persona los dejó como seguimiento según riesgo; no se declaran cumplidos |
| 5 | — conciliar pruebas de lanzador con el límite actual | done | changes/done/conciliar-lanzador/plan.md |

## Exploration
Un repositorio, base `main`, rama ya creada. Tramos previos y evidencia: `historial-tramos-1-4.md`; inventario: `inventario.md`; pilotos: `pilotos-diseno.md`. La persona confirmó un modo optativo sin relanzamientos, sin gasto ni cambios al comportamiento por defecto (D-05). `runtime/kit-run.mjs` tiene cuatro caminos de relanzamiento: tarea, builder/infra, continuidad y revisor/infra; `tools/run/escalera.mjs` fija el límite compartido en 1. `--paso 3` permite modelo superior. El dispatcher `scripts/kit.mjs` reenvía argumentos, el envoltorio `scripts/kit-run.mjs` llama al runtime. `tests/kit-run/run.mjs`, `tests/kit-run/lanzador.test.mjs` y `tests/escalera/` ejercitan flujos; `docs/kit-run.md` documenta opciones. `./verify --sin-cache` pasó 40 pasos, fingerprint b0140b7ffc7a antes de este tramo.

Superficie: Cambia: `runtime/kit-run.mjs` (opción y cuatro vías), `tests/kit-run/sin-reintentos.test.mjs` (nueva prueba integrada con falsos), `docs/kit-run.md` (contrato y limitaciones). Puede cambiar: ninguna ruta adicional sin autorización. No tocar: `tools/run/escalera.mjs` y `tests/escalera/` (límite global), `scripts/kit.mjs` y `scripts/kit-run.mjs` (reenviadores), `tests/acceptance/` (aceptación existente), `models.json`, credenciales, `old/`, proyectos externos y `changes/kit-run/` histórico. Pruebas existentes de `tests/kit-run/` se ejecutan intactas. No modelos reales ni red.

## Evaluation
Una opción local y optativa limita el alcance a la invocación, evita alterar la escalera global y permite verificar todas las rutas con ejecutables falsos. No controla gasto en una llamada ni entre invocaciones. `--paso 3` combinado se rechaza para no contradecir el modo.

## Decisions already taken
- D-05.
- Executor: builder, porque cambia el contrato CLI y requiere pruebas integradas; tiene contexto, controles y archivos accesibles, sin credenciales ni despliegue.

## Scope
`runtime/kit-run.mjs`, `tests/kit-run/sin-reintentos.test.mjs`, `docs/kit-run.md` y los registros de este cambio. No modificar otras pruebas ni debilitar aceptación. Los cambios y traslados de D-01–D-04 ya revisados pertenecen al mismo diff; ver historial. Ante una dependencia fuera de Scope: detenerse.

## Verification
`./verify --sin-cache` — salida 0 y VERIFY OK, sin reutilización (≈5 min). Sin modelos reales. Si falla por causa fuera de Scope, detenerse; no repetir sobre el mismo árbol sin corregir causa.

## Steps
### Segment 5 — Story: piloto con un solo intento sin cambiar el modo normal
Files: `runtime/kit-run.mjs`, `tests/kit-run/sin-reintentos.test.mjs`, `docs/kit-run.md`
WHEN se usa `--sin-reintentos` o `--no-retries` THEN una invocación lanza como máximo un builder y un revisor, sin relanzamientos ante fallo (A6, A7).
Acceptance:
- A6: `node --test tests/kit-run/sin-reintentos.test.mjs` (≈1 min); esperado exit 0. Con falsos, cada escenario lanza exactamente un builder y, si llega a revisión, exactamente un revisor: error o retorno inválido del builder, fallo de verify, puerta roja, revisor devuelto y fallo de infraestructura del revisor; el primer fallo devuelve pausa sin afirmar éxito ni ofrecer automáticamente un modelo superior. Camino feliz completa con un builder y un revisor. Falla antes: `node --test tests/kit-run/sin-reintentos.test.mjs`; esperado exit distinto de 0. Sin modelos ni red.
- A7: `node --test tests/kit-run/sin-reintentos.test.mjs` (≈1 min); esperado exit 0. Alias idénticos; opción junto a `--paso 3` devuelve 2 antes de lanzar hijos; sin opción las pruebas existentes siguen comprobando el relanzamiento habitual. Cada invocación nueva es independiente; no garantiza límite de gasto ni de invocaciones manuales. Falla antes: `node --test tests/kit-run/sin-reintentos.test.mjs`; esperado exit distinto de 0.
TODO:
- [x] Crear pruebas integradas con falsos, casos de A6 y A7, y limpieza de temporales (A6, A7). Check: `node --test tests/kit-run/sin-reintentos.test.mjs`; esperado exit distinto de 0 antes de implementación y registrar causa.
- [x] Implementar los alias y rechazar combinación con paso 3 antes de iniciar procesos (A7). Check: `node --test tests/kit-run/sin-reintentos.test.mjs`; registrar resultado.
- [x] Respetar modo de un intento en las cuatro vías sin alterar comportamiento normal ni declarar escalera global agotada (A6, A7). Check: `node --test tests/kit-run/sin-reintentos.test.mjs`; exit 0.
- [x] Documentar opción, pausa, alias, incompatibilidad y que no limita gasto ni invocaciones manuales en `docs/kit-run.md` (A6, A7). Check: `rg -n -- '--sin-reintentos|--no-retries' docs/kit-run.md`; exit 0 y revisión manual.
- [x] Comprobar compatibilidad sin modificar pruebas existentes (A7). Check: `node tests/kit-run/run.mjs`; exit 0 (≈1 min).
Segment verification: `node --test tests/kit-run/sin-reintentos.test.mjs` — level 1; exit 0; covers A6, A7.

## Evidence
- Resolución de incidencia: `changes/done/conciliar-lanzador/plan.md`, pruebas del lanzador 18/18 y `./verify --sin-cache` 40 pasos; fingerprint ab6cd1b1f920.
- `node --test tests/kit-run/lanzador.test.mjs`: exit 1; 16 pasan, 2 fallan por expectativas antiguas de tres corridas; detalle en `incidencia-lanzador.md`. No se modificaron esas pruebas ni se cierra la limpieza.
- Revisión del planner: `./verify --sin-cache` exit 0, VERIFY OK; 40 pasos, 0 reutilizados, 247 s; fingerprint cee95e4ab2cc.
- `node --test tests/kit-run/sin-reintentos.test.mjs`: exit 0; 8 pruebas integradas cubren fallos A6, modo feliz, ambos alias, rechazo con `--paso 3`, protección ante escalera agotada e invocación nueva independiente.
- Base aislada reconstruida desde `HEAD`: `node --test tests/kit-run/sin-reintentos.test.mjs` exit 1; reproduce el fallo previo porque ambos alias eran opciones desconocidas; copia temporal limpiada con el marcador de reconstrucción.
- `node tests/kit-run/run.mjs`: exit 0, 66 casos; el modo predeterminado conserva los relanzamientos probados.
- `rg -n -- '--sin-reintentos|--no-retries' docs/kit-run.md`: exit 0; contrato, protección de escalera y limitaciones documentados.
- `./verify --cambios`: exit 0, VERIFY OK; 40 pasos, corrieron 8 y reutilizados 3; Fingerprint: cee95e4ab2cc.

## Notes
Decisión de la persona: corregir el bypass de la escalera y completar A6/A7, con fallo previo reproducido en copia aislada sin perder el trabajo parcial. `--sin-reintentos` ya no omite el rechazo por escalera agotada.
Checkpoint segment 5 completo: modificados `runtime/kit-run.mjs`, `tests/kit-run/sin-reintentos.test.mjs` y `docs/kit-run.md`; ambas opciones paran sin relanzar en fallos de builder, retorno inválido, verify, puerta y revisor; camino feliz una vez, paso 3 rechazado, escalera agotada protegida e invocación nueva independiente. Base aislada reconstruida desde HEAD falló con alias desconocidos (exit 1); prueba integrada pasa (8/8). `node tests/kit-run/run.mjs` pasa (66 casos) y `./verify --cambios` pasa (40 pasos; Fingerprint cee95e4ab2cc). No modelos ni pilotos reales. D-06: los recorridos reales completos de `kit run` con Claude y Pi y la medición actual de <3 siguen sin demostrar; no se exigen para cerrar la limpieza. No ejecutar pilotos con coste sin autorización y presupuesto específicos. `changes/kit-run/` queda parcial y sin archivar; su registro sigue alimentando el informe.
