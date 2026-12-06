---
status: done
format: 2
cobertura: 1
prueba-primero: 1
branch: feature/h01a-registrar-corridas
base: main
repos: [.]
executor: builder
segment: 1
type: code
approved_hash: 878bf24e6a5d4dde
---
# h01a — Registrar corridas

## Goal
Cada corrida del builder deja cinco valores medibles en `runs.jsonl` sin alterar el contrato previo ni interpretar el plan.

## Request
1. Agregar minutos, modelo, esfuerzo, reason e intento a cada registro sin quitar ni renombrar campos.
2. Conservar la lectura de registros antiguos y comprobar A1, A2 y A3.
3. No agregar turnos, conteo de archivos del Scope ni campos que interpreten el plan.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1: cinco campos y casos límite | done | segment 1 |
| 2 | A2, A3: compatibilidad y verify | done | segment 1 |
| 3 | A1: exclusiones | done | segment 1 |

## Exploration
Un repositorio; base `main`. La persona autorizó `tests/kit-run/run.mjs` porque su R1 compara las claves exactas. También autorizó este plan como excepción administrativa. `tools/run/termination.mjs` traduce el JSON antes de clasificar y añade `terminacion` al registro final. `tools/run/profiles.mjs` resuelve el perfil; `tools/run/commands.mjs` aplica configuración por herramienta y nivel. `tools/run/estado.mjs` lee el historial; `tools/run/escalera.mjs` usa `builder_ms` y `relanzamientos`.

Superficie:
- Cambia: `runtime/kit-run.mjs`, `tools/run/process.mjs` y `tools/spawn/mediador.py` para observar el fin del proceso; `tests/kit-run/estado.test.mjs`, `tests/kit-run/run.mjs`, `tests/kit-run/pegado.test.mjs` y `tests/spawn-seguro/run.mjs` para pruebas directas.
- Puede cambiar: `tools/run/registro.mjs`, si es necesario; ningún otro archivo fuera de Scope.
- No tocar: `tools/run/termination.mjs`, `tools/run/profiles.mjs`, `tools/run/commands.mjs`, `tools/run/estado.mjs`, `tools/run/escalera.mjs`, `tests/kit-run/retorno-json.test.mjs`, `tests/kit-run/lanzador.test.mjs`, `docs/kit-run.md`, `verify` y otros archivos. Son consumidores, contratos o documentación existentes; no mover rutas. `./verify` ejecuta las comprobaciones generales.

## Evaluation
Se eligió medir con reloj monotónico y registrar datos resueltos por corrida; evita calcularlos desde el plan. Riesgo alto: cambios en registros y ciclo de ejecución; ejecutar builder y verificación completa. No aplican diseño de pantallas ni despliegue.

## Assumptions
- `intento` es `relanzamientos + 1`, el número ya mostrado por kit run; si cambia esta definición, ajustar el contrato y las pruebas.
- La medición empieza antes de la preparación de cada lanzamiento, incluida la resolución y preparación de nivel superior, y termina al finalizar el proceso; no incluye verify ni revisión. Sin reloj disponible, `null`; un cero medido no sustituye un valor desconocido.
- Para repetición solo de revisor, dejar `null` los datos del builder que no se puedan leer de esa línea, sin inventar otra corrida.
- `reason` procede del JSON de retorno del builder, no de texto clásico ni del veredicto del revisor; JSON ilegible o razón ausente: `null`.

## Decisions already taken
Executor: builder, porque no es cambio pequeño; requisitos, contexto y comprobaciones están disponibles y no requiere secretos ni despliegue.

## Scope
`tools/run/registro.mjs`, `tools/run/process.mjs`, `tools/spawn/mediador.py`, `runtime/kit-run.mjs`, `tests/kit-run/estado.test.mjs`, `tests/kit-run/run.mjs`, `tests/kit-run/pegado.test.mjs`, `tests/spawn-seguro/run.mjs`. La persona autorizó ampliar a `tools/run/process.mjs`, `tools/spawn/mediador.py` y sus pruebas directas para medir el fin del proceso antes de la limpieza en ambas rutas. Solo el plan es excepción administrativa. Mantener la semántica previa de `builder_ms`, `gastadoMs`, el tope de ticket, `builder_modelo` y `terminacion`.

## Verification
`./verify` — esperado VERIFY OK y exit 0 (≈10 min; duración depende del entorno).

## Steps
### Segment 1 — Story: medir cada corrida sin romper el historial
Files: `runtime/kit-run.mjs`, `tools/run/process.mjs`, `tools/spawn/mediador.py`, `tests/kit-run/estado.test.mjs`, `tests/kit-run/run.mjs`, `tests/kit-run/pegado.test.mjs`, `tests/spawn-seguro/run.mjs` (tres archivos de producto y cuatro de prueba).
WHEN kit run lanza al builder THEN registra los cinco datos medibles y los registros antiguos siguen siendo legibles.
Acceptance:
- A1: corrida real de prueba escribe `minutos`, `modelo`, `esfuerzo`, `reason`, `intento`; perfiles y paso 3 correctos, preparación incluida, cortes y error de proceso cubiertos, JSON válido y clásico sin razón; reintento solo revisor sin datos inventados. Valores no disponibles `null`, nunca 0 como sustituto. No agrega campos excluidos. Check `node --test tests/kit-run/estado.test.mjs`; expect exit 0. Falla antes: `node --test tests/kit-run/estado.test.mjs`; esperado exit distinto de 0 tras agregar las pruebas y antes de implementar.
- A2: registro antiguo sin los cinco campos se lee y reconstruye igual. Check `node --test tests/kit-run/estado.test.mjs`; expect exit 0. Falla antes: suite general sin pruebas nuevas o modificadas; la compatibilidad ya existe y se conserva.
- A3: `./verify`; expect VERIFY OK y exit 0. Check `./verify`. Falla antes: suite general sin pruebas nuevas o modificadas.

TODO:
- [ ] Añade pruebas de integración reales en `tests/kit-run/estado.test.mjs` para A1 y A2, incluyendo límites y limpieza de temporales; check `node --test tests/kit-run/estado.test.mjs`; expect fallo por A1 y registrar evidencia previa.
- [ ] Añade pruebas de fin del builder antes de limpieza en captura nativa y mediador, y de semántica previa del gasto; check `node --test tests/kit-run/estado.test.mjs`; expect fallo previo por A1.
- [ ] Mide hasta el fin del proceso antes de limpiar temporales en ambas rutas, conserva medición y gasto anteriores; check `node --test tests/kit-run/estado.test.mjs`; expect exit 0 (A1, A2).
- [ ] Actualiza la lista exacta R1 en `tests/kit-run/run.mjs` para exigir también las cinco claves sin debilitarla; check `node tests/kit-run/run.mjs`; expect exit 0 (A1).
- [ ] Ejecuta `./verify` (≈10 min); check `./verify`; expect VERIFY OK y exit 0 (A3).
Segment verification: `node --test tests/kit-run/estado.test.mjs && ./verify` — level 3; exit 0; cubre A1, A2 y A3; VERIFY OK.

## Evidence
- Prueba previa a implementar: `node --test tests/kit-run/estado.test.mjs` — exit 1; la corrida real integrada detectó campos ausentes (`undefined`) en R1/C2 y `reason` JSON. Evidencia de A1 en el punto previo a la implementación.
- `node --test tests/kit-run/estado.test.mjs` — exit 0; 10 pruebas pasan, incluida corrida real de kit run (R1 JSON/clásico, cortes, proceso fallido y reintento), A2 y limpieza temporal del harness.
- `node tests/kit-run/run.mjs` — exit 0; 66 casos pasan, incluidos checks de campos en corrida normal, corte y error de proceso.
- `./verify --cambios` — VERIFY OK; exit 0.
- `./verify` — VERIFY OK; exit 0.
- `node --test tests/kit-run/estado.test.mjs && ./verify` — exit 0; 10 pruebas pasan y VERIFY OK.
- `node tests/spawn-seguro/run.mjs` — exit 0; 25 casos pasan, incluidas mediciones directas nativa y mediada antes de limpieza.
- `node tests/kit-run/run.mjs` — exit 0; 66 casos pasan, con validación de claves exactas y minutos.
- `node --test tests/kit-run/pegado.test.mjs` — exit 0; 10 pruebas pasan con resultado compatible y duración de proceso.
- `./verify` — VERIFY OK; exit 0; Fingerprint: 713b05f47287.
- `node --test tests/kit-run/estado.test.mjs && ./verify` — exit 0; 10 pruebas pasan, VERIFY OK; Fingerprint: 713b05f47287.
- `node tests/spawn-seguro/run.mjs` — exit 0; 25 casos pasan, incluidas ambas rutas con offset previo.
- `./verify` — VERIFY OK; exit 0; Fingerprint: 2a5be36a0a2d.
- `node --test tests/kit-run/estado.test.mjs && ./verify` — exit 0; 10 pruebas pasan, VERIFY OK; Fingerprint: 2a5be36a0a2d.
- `node tests/spawn-seguro/run.mjs` — exit 0; 25 casos pasan; usa directamente las funciones nativa y mediada, con offset de preparación.
- `./verify` — VERIFY OK; exit 0; Fingerprint: e4f11a8a1cbc.
- `node --test tests/kit-run/estado.test.mjs && ./verify` — exit 0; 10 pruebas pasan, VERIFY OK; Fingerprint: e4f11a8a1cbc.
- `node tests/spawn-seguro/run.mjs` — exit 0; 25 casos pasan; las pruebas nativa y mediada envían un origen monotónico anterior a la preparación y verifican que esa demora y la ejecución se incluyen antes de limpiar.
- `node --test tests/kit-run/estado.test.mjs && node tests/kit-run/run.mjs && node --test tests/kit-run/pegado.test.mjs` — exit 0; 10, 66 y 10 pruebas pasan; semántica de builder_ms/gastadoMs y registros conservada.
- `./verify --cambios` — VERIFY OK; exit 0; Fingerprint: 5d5723f86aec.
- `node --test tests/kit-run/estado.test.mjs && ./verify` — exit 0; 10 pruebas pasan, VERIFY OK; Fingerprint: 5d5723f86aec.

## Notes
Corrección mínima del planner autorizada: `reason` lee la primera línea no vacía, como el retorno clásico; `node tests/kit-run/run.mjs` falló antes con `null` en vez de `OUT_OF_SCOPE`. Después: `./verify` VERIFY OK (fingerprint a44e67b141fb); `node --test tests/kit-run/estado.test.mjs` exit 0, 10 pruebas; `git diff --check` exit 0. Diff del parche: 1 línea en `runtime/kit-run.mjs` y 1 en `tests/kit-run/run.mjs`.
Devuelto: defecto — tramo 1 — A1: `tools/run/process.mjs` mide `elapsedOffsetMs` antes de entrar y comienza otro reloj después de crear temporales; omite esa preparación. En la ruta mediada `tools/spawn/mediador.py` inicia su reloj antes de `Popen` pero omite además el arranque y preparación del mediador. Ambas brechas contradicen «incluida cualquier preparación». Pruebas comprueban mínimos pero no detectan las brechas. A2 pasa y A3 registrado como VERIFY OK, fingerprint e4f11a8a1cbc.
La persona autorizó ampliar Scope a `tools/run/process.mjs`, `tools/spawn/mediador.py` y sus pruebas directas: el llamador recibe el resultado después de la limpieza y no puede medir el final exacto del proceso sin modificarlos. La corrección no puede asumir semántica nueva para `builder_ms`.
Devuelto: defecto — tramo 1 — `runtime/kit-run.mjs`: en paso 3 el reloj se detiene después de `conNivelSuperior`, que restaura el entorno y borra temporales tras terminar el proceso; A1 exige detenerlo al terminar. También cambia `builder_ms` y `gastadoMs` para incluir preparación antes excluida, alterando el contrato anterior y el tope del ticket. A2 pasa y `./verify` pasó (fingerprint `ed09ff42847d`); D4 restaurado. Segunda corrida automática agotada.
Corregidos los defectos devueltos: la medición monotónica comienza antes de crear/preparar cada intento, cubre fijar estado, vigilancia y resolución/preparación del perfil (también paso 3), y termina tras finalizar el proceso; los cinco campos quedan null cuando no se ejecutó builder. `estado.test.mjs` ejecuta el arnés de kit run real y demuestra fallo previo por campos ausentes. Aserciones en run.mjs cubren corrida normal, JSON, cortes, error de proceso y reintento. D4 fue restaurado al texto original y no se alteraron otras pruebas ajenas al alcance.
Campos previos conservados, incluidos `builder_ms`, `builder_modelo` y `terminacion`; no se añadieron campos que interpreten el plan. El intento de solo revisor mantiene los valores del builder en null.
Checkpoint tramo 1: `elapsedMs` se captura al cierre del hijo en captura nativa y mediador Python, antes de limpiar temporales, usando el origen monotónico del intento (`elapsedStartNs`) también en el mediador; `minutos` usa esa duración. Las pruebas de ambas rutas fijan un origen previo a la preparación y fallarían con el cálculo previo que empezaba después de esa brecha. `builder_ms` y `gastadoMs` conservan la medición envolvente histórica, incluido el comportamiento del tope del ticket. Verificación completa pasa (Fingerprint 5d5723f86aec).
