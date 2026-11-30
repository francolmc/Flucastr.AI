---
status: done
format: 2
branch: feature/P12-tests
base: main
repos: [.]
executor: builder
segment: 2
type: code
---
# P12-tests
Excepción de tamaño: conservar intacta la evidencia y los criterios del primer tramo al ampliar el alcance con la corrección del observador.

## Goal
Detectar regresiones de estructura y enlaces de compatibilidad, e incorporar esa comprobación a aceptación. Corregir la extracción del retorno de Pi para que los bloques no textuales no invaliden un DONE legítimo. Evitar cierres de escalera sin declaración de revisión y permitir rectificar cierres prematuros sin reescribir el historial.

## Exploration
- Repositorio único; respuestas y alcance acordados: D-01, D-02, D-03, D-04.
- `docs/decisions/estructura-objetivo.md` existe; `harness/` y `runtime/` no existen y se documentan como destinos propuestos. P00 prohibió mover carpetas y P01 no exigió crear runtime. Los estados de otras filas están desactualizados.
- La tabla del mapa es la fuente de rutas, no la columna de estado. El documento de envoltorios no enumera pares; hay reexports e imports de compatibilidad en `scripts/`, `adapters/`, `observability/` y `tools/`.
- Los tres flujos de `tests/acceptance/` envuelven suites existentes. `./verify` no invoca ese comando: el nuevo flujo se ejecuta mediante aceptación, no se promete integrarlo en `verify`.

## Evaluation
Un mapa de excepciones explícitas evita falsos fallos sin crear carpetas vacías; su costo es mantener dos excepciones hasta que exista cada destino. Inventariar pares evita inferir compatibilidad de cualquier import, pero exige mantener la lista. Alternativa de exigir todos los destinos: rechazada porque rompería la base actual. Diseño de pantallas y preparación de proyecto omitidos: no hay UI y ya existen AGENTS.md y verify.

## Validation
La persona usuaria aprobó el repositorio único, las excepciones, el inventario y el flujo de estructura: D-01, D-02, D-03, D-04. La persona usuaria aprobó el plan y sus criterios originales en Puerta 1 y solicitó ampliar el alcance en la misma rama: D-05. La persona usuaria aprobó la ampliación y A4 en Puerta 1. Solicitó una nueva ampliación en esta rama: D-06, D-07; aprobó A5 y A6 en Puerta 1.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05, D-06, D-07
- Executor: builder, solicitado por la persona usuaria y necesario para el cambio no pequeño. Test de ejecutabilidad: requisitos y rutas disponibles, comprobaciones y errores especificados; no requiere credenciales, despliegue ni producción.

## Scope
Permitido: `tests/structure/`, un archivo nuevo de flujo en `tests/acceptance/`, `tests/README.md`, `adapters/pi/termination.mjs` y `tests/pi-termination/termination.test.mjs`, `scripts/kit-escalera.mjs`, `tools/run/escalera.mjs`, `core/references/planner/paused-and-interrupted.md`, `tests/escalera/` y `docs/kit-run.md`. No editar pruebas de aceptación existentes, mapa, `verify`, producto, `old/`, `changes/done/` ni `pruebas/.temporales/` manualmente. No mover rutas existentes. `./verify` puede escribir su log y resultado habituales.

## Verification
`./verify` — nivel 3, sin caché; exit 0. Además ejecutar `node --test tests/structure/*.test.mjs` y `node --test tests/acceptance/*.test.mjs`; ambos exit 0. Duración de verify y aceptación: no verificada.

## Steps
### Segment 1 — Story: detectar estructura y delegación rotas
Files: `tests/structure/structure.test.mjs`, `tests/structure/wrappers.mjs`, `tests/acceptance/structure.test.mjs`, `tests/README.md`
Dependencias: mapa y envoltorios actuales del repositorio. Contratos: no modificar suites existentes ni ejecutar cada flujo de aceptación dos veces.
Ejemplo: en una copia temporal con `core/agents/` ausente, la comprobación de carpetas falla y nombra la ruta; en el checkout intacto pasa.
Acceptance:
- A1: cada carpeta de la tabla del mapa salvo las excepciones D-02 se exige como directorio; una tabla ausente, vacía o ilegible falla; borrar una carpeta exigida en fixture aislado produce fallo identificable. Check: `node --test tests/structure/*.test.mjs`; expect exit 0, incluidos casos negativos.
- A2: inventario explícito de pares actuales de compatibilidad identificados en `scripts/`, `adapters/`, `observability/` y `tools/`; la prueba falla si falta un par, su destino, o si el envoltorio deja de importar o reexportar estáticamente su destino real. Un fixture con destino incorrecto falla. Check: `node --test tests/structure/*.test.mjs`; expect exit 0, incluidos casos negativos. La equivalencia de comportamiento no queda demostrada por esta comprobación estática.
- A3: aceptación ejecuta el nuevo flujo de estructura una vez y conserva los tres flujos anteriores; el índice explica comando, excepciones y mantenimiento del inventario. Check: `node --test tests/acceptance/*.test.mjs`; expect exit 0 con cuatro flujos.
TODO:
- [x] Implementar en `tests/structure/structure.test.mjs` lectura estricta de la primera columna de la tabla del mapa y excepciones exactas, con fixtures temporales de mapa y directorios; probar directorio ausente, mapa inválido y checkout real (A1). Check: `node --test tests/structure/*.test.mjs`; expect exit 0.
- [x] Identificar y registrar en `tests/structure/wrappers.mjs` los pares explícitos de compatibilidad actuales de las cuatro carpetas indicadas; comprobar delegación estática real y destino existente, con fixture de mutación negativa sin tocar producto (A2). Check: `node --test tests/structure/*.test.mjs`; expect exit 0.
- [x] Añadir `tests/acceptance/structure.test.mjs` como envoltorio del flujo de estructura sin editar los tres existentes (A3). Check: `node --test tests/acceptance/*.test.mjs`; expect exit 0 y cuatro flujos.
- [x] Actualizar `tests/README.md` con nuevo flujo, comando, límites y mantenimiento de excepciones y pares (A3). Check: `rg -n 'structure|harness/|runtime/' tests/README.md`; expect coincidencias.
Segment verification: `node --test tests/structure/*.test.mjs` — nivel 1; exit 0; cubre A1 y A2. Ejecutar además aceptación para A3 y `./verify` al final.
Handoff: conservar excepciones solo para las dos rutas acordadas; al añadir otra fila al mapa, su carpeta se exige por defecto. Un import ajeno al destino o un comentario que menciona la ruta no demuestra delegación. No modificar el checkout para ensayar borrados.

### Segment 2 — Story: registrar correctamente el retorno de Pi
Files: `adapters/pi/termination.mjs`, `tests/pi-termination/termination.test.mjs`
Dependencias: el tramo 1 observó INVALIDO y registró su evidencia; no sobrescribir ni alterar el registro histórico. El proceso del builder carga el observador antes de editarlo, por lo que su propia terminación podría seguir registrándose INVALIDO; no inferir DONE de la notificación.
Ejemplo: `thinking` seguido de `text` con `DONE: plan=changes/prueba/plan.md; segment=4; verify=pasa` registra DONE, no INVALIDO.
Acceptance:
- A4: `extraerTexto` ignora bloques que no son texto sin anteponer separadores; conserva orden y separación de bloques de texto, cadenas directas y rechaza una primera línea textual realmente vacía. La prueba comprueba `registrarCierre` con bloque thinking más DONE y con un retorno inválido real; check `node --test tests/pi-termination/termination.test.mjs`; expect exit 0.
TODO:
- [x] Añadir en `tests/pi-termination/termination.test.mjs` casos de extracción y registro para bloques no textuales, varios textos, cadena directa y primera línea vacía; demostrar que el caso thinking falla antes de la corrección (A4). Check: `node --test tests/pi-termination/termination.test.mjs`; expect fallo identificable antes de corregir.
- [x] Corregir en `adapters/pi/termination.mjs` la extracción para excluir bloques no textuales sin relajar la validación del contrato (A4). Check: `node --test tests/pi-termination/termination.test.mjs`; expect exit 0.
Segment verification: `node --test tests/pi-termination/termination.test.mjs` — nivel 1; exit 0; cubre A4. Ejecutar además las comprobaciones de estructura y aceptación y `./verify` al final.
Handoff: el error se reprodujo con `[{type: "thinking"}, {type: "text", text: "DONE: ..."}]`; el salto lo agrega `map(...).join("\\n")`. No editar `runs.jsonl` manualmente ni declarar válida una terminación registrada INVALIDO. Si la ejecución activa carga el adaptador anterior, reportar el resultado y dejar que el planner gestione la discrepancia sin inventar un DONE.

### Segment 3 — Story: evitar y rectificar cierres prematuros de escalera
Files: `scripts/kit-escalera.mjs`, `tools/run/escalera.mjs`, `core/references/planner/paused-and-interrupted.md`, `tests/escalera/cli.test.mjs`, `docs/kit-run.md`
Dependencias: independiente del resultado A2; este tramo nuevo tiene su propia escalera. El tramo 2 sigue parcial y no se corrige en este tramo. No rectificar el historial real de P12 durante la implementación: solo fixtures aislados. Al finalizar, planner y persona usuaria deciden cómo rectificar y retomar el tramo 2; no inferir autorización ni elegibilidad de paso 3.
Contrato: `--revision-aprobada` es una declaración explícita de quien ejecuta, no demuestra por sí sola que se realizó una revisión. No debilitar límites existentes de pasos 3 y 4, clasificaciones ni compatibilidad de lectura de registros históricos sin rectificaciones.
Acceptance:
- A5: `--resuelto` sin `--revision-aprobada` falla con exit 2 sin escribir; con la declaración conserva los controles y el cierre correcto, también con pasos 3 y 4. El flag sin `--resuelto` se rechaza. Se actualizan instrucciones, mensajes y pruebas sin debilitar controles existentes. Check: `node --test tests/escalera/cli.test.mjs`; expect exit 0.
- A6: `--rectificar <fecha-ISO>` identifica un único cierre `resultado: DONE` del plan y tramo activo, agrega evento de rectificación con referencia y fecha propia, sin alterar bytes anteriores, y `historial` ignora ese cierre al calcular el conteo; si no existe, es ambiguo, ya está rectificado o no es el último cierre no rectificado, rechaza con exit 2 sin escribir. Un cierre posterior válido vuelve a reiniciar la ventana. Los registros históricos sin evento conservan su comportamiento. Check: `node --test tests/escalera/cli.test.mjs`; expect exit 0 con casos aislados de cierre prematuro, duplicado, ambigüedad y cierre posterior.
TODO:
- [x] Añadir en `tests/escalera/cli.test.mjs` casos de A5 y A6 con registros temporales, verificando bytes anteriores y ausencia de escritura en error; conservar las pruebas existentes y actualizar invocaciones válidas para el flag (A5, A6). Check: `node --test tests/escalera/cli.test.mjs`; expect fallo antes de implementar y exit 0 tras corregir.
- [x] Implementar en `scripts/kit-escalera.mjs` declaración obligatoria y rectificación explícita y auditable; validar opciones incompatibles antes de escribir (A5, A6). Check: `node --test tests/escalera/cli.test.mjs`; expect exit 0.
- [x] Actualizar `tools/run/escalera.mjs` para reconstruir la ventana descartando únicamente cierres rectificados y mantener el comportamiento previo en registros sin rectificaciones (A6). Check: `node --test tests/escalera/*.test.mjs`; expect exit 0.
- [x] Actualizar `core/references/planner/paused-and-interrupted.md` y `docs/kit-run.md`, mensajes y ejemplos de `scripts/kit-escalera.mjs` con las nuevas opciones y límite de la declaración (A5, A6). Check: `rg -n -- '--revision-aprobada|--rectificar' core/references/planner/paused-and-interrupted.md docs/kit-run.md`; expect coincidencias en ambos.
Segment verification: `node --test tests/escalera/cli.test.mjs` — nivel 1; exit 0; cubre A5 y A6. Ejecutar además pruebas completas de escalera, estructura, Pi y aceptación, y `./verify` al final.
Handoff: ejemplo de la falla en P12: el cierre `DONE` de `2026-11-30T01:11:21.981Z` reinició el conteo antes de la revisión; demostrar comportamiento equivalente en fixtures, no modificar ese registro real. La fecha es selector, no una autorización para rectificarlo.


## Evidence

- `$ node --test tests/structure/*.test.mjs`
  ```text
  ℹ tests 7; pass 7; fail 0
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: 505613db14e2
  VERIFY OK
  exit 0
  ```
- `$ node --test tests/escalera/cli.test.mjs` (segunda pasada; se ajustaron negativos para que prueben los controles de paso 3/4 además de la declaración)
  ```text
  ℹ tests 12; pass 12; fail 0
  ℹ duration_ms 2409.181953
  exit 0
  ```
- `$ ./verify` (segunda pasada tras afinar los casos negativos)
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: 67669f57503a
  VERIFY OK
  exit 0
  ```

- `$ node --test tests/escalera/cli.test.mjs` (primera ejecución con casos nuevos, antes de implementar; falló de forma identificable por opciones no admitidas y cierre sin declaración)
  ```text
  ℹ tests 12; pass 6; fail 6
  exit 1
  ```
- `$ node --test tests/escalera/cli.test.mjs`
  ```text
  ℹ tests 12; pass 12; fail 0
  ℹ duration_ms 2508.269824
  exit 0
  ```

- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  ℹ duration_ms 4601.067266
  exit 0
  ```
- `$ node --test tests/structure/*.test.mjs`
  ```text
  ℹ tests 5; pass 5; fail 0
  ℹ duration_ms 131.091584
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  ℹ duration_ms 45451.551382
  exit 0
  ```
- `$ node scripts/kit-verificado.mjs estado --nivel aceptacion`
  ```text
  Fingerprint: 0639343ddc20
  ya verificado: nivel=aceptacion fase=27
  exit 0
  ```

- `$ node --test tests/structure/*.test.mjs`
  ```text
  ℹ tests 5; pass 5; fail 0
  ℹ duration_ms 52.385974
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  ℹ duration_ms 44997.462718
  exit 0
  ```
- `$ rg -n 'structure|harness/|runtime/' tests/README.md`
  ```text
  18: [structure] … excluye únicamente `harness/` y `runtime/`.
  20: … `structure`.
  46: … excepciones exactas `harness/` y `runtime/` …
  48: … wrappers … `scripts/`, `adapters/`, `observability/` y `tools/` …
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs` (antes de corregir; regresión reproducida)
  ```text
  AssertionError: actual '\nDONE: plan=changes/prueba/plan.md; segment=4; verify=pasa'; expected 'DONE: plan=changes/prueba/plan.md; segment=4; verify=pasa'
  exit 1
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  ℹ duration_ms 3905.226853
  exit 0
  ```
- `$ node --test tests/structure/*.test.mjs`
  ```text
  ℹ tests 5; pass 5; fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: 0639343ddc20
  VERIFY OK
  exit 0
  ```

- `$ ./verify`
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: 961badaced39
  VERIFY OK
  exit 0
  ```



- `$ node --test tests/structure/*.test.mjs` (revisión A2: inventario ampliado con `scripts/after-compact.mjs`, `scripts/usage.mjs`, `scripts/observe.mjs` y `scripts/runs-report.mjs`; fixtures sensibles a destino incorrecto, ausente y falsas delegaciones en comentarios)
  ```text
  ℹ tests 6; pass 6; fail 0
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ✔ builder-contract, kit-run, structure, uso
  ℹ tests 4; pass 4; fail 0
  exit 0
  ```
- `$ rg -n 'structure|harness/|runtime/' tests/README.md`
  ```text
  coincidencias en líneas 18, 20, 27, 46 y 48
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos
  Fingerprint: 99fb1f23bd7b
  VERIFY OK
  exit 0
  ```
- `$ node --test tests/structure/*.test.mjs` (integridad A2 y mutación aislada que elimina un par)
  ```text
  ℹ tests 7
  ℹ pass 7
  ℹ fail 0
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6
  ℹ pass 6
  ℹ fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ✔ builder-contract, kit-run, structure, uso
  ℹ tests 4
  ℹ pass 4
  ℹ fail 0
  exit 0
  ```
- `$ rg -n 'structure|harness/|runtime/' tests/README.md`
  ```text
  coincidencias en líneas 18, 20, 27, 46 y 48
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos
  Fingerprint: 0811fa6ac03f
  VERIFY OK
  exit 0
  ```
- `$ node --test tests/escalera/*.test.mjs`
  ```text
  ℹ tests 95; pass 95; fail 0
  ℹ duration_ms 7957.824144
  exit 0
  ```
- `$ rg -n -- '--revision-aprobada|--rectificar' core/references/planner/paused-and-interrupted.md docs/kit-run.md`
  ```text
  coincidencias en ambos documentos para las dos opciones, sus límites y ejemplos
  exit 0
  ```
- `$ node --test tests/escalera/cli.test.mjs`
  ```text
  ℹ tests 13; pass 13; fail 0
  exit 0
  ```
- `$ node --test tests/escalera/*.test.mjs`
  ```text
  ℹ tests 96; pass 96; fail 0
  exit 0
  ```
- `$ rg -n -- '--rectificar|2026-11-30T01:11:21.981Z' core/references/planner/paused-and-interrupted.md docs/kit-run.md scripts/kit-escalera.mjs`
  ```text
  formato ISO UTC completo y ejemplo exacto aparecen en instrucciones y CLI
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos
  Fingerprint: a3e9c7b57fc2
  VERIFY OK
  exit 0
  ```
- `$ node --test tests/escalera/cli.test.mjs` (reanudación por Consejo: comandos de cierre pasos 3 y 4 incluyen `--revision-aprobada`; se conservan aserciones de controles)
  ```text
  ℹ tests 13; pass 13; fail 0
  exit 0
  ```
- `$ node --test tests/escalera/*.test.mjs`
  ```text
  ℹ tests 96; pass 96; fail 0
  exit 0
  ```
- `$ node --test tests/structure/*.test.mjs`
  ```text
  ℹ tests 7; pass 7; fail 0
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  Fingerprint: dcabc4269da7
  VERIFY OK
  exit 0
  ```

- `$ node --test tests/escalera/cli.test.mjs` (regresión previa a la corrección: usados 1 en vez de 2)
  ```text
  AssertionError: 1 !== 2
  exit 1
  ```
- `$ node --test tests/escalera/cli.test.mjs`
  ```text
  ℹ tests 14; pass 14; fail 0
  exit 0
  ```
- `$ node --test tests/escalera/*.test.mjs`
  ```text
  ℹ tests 97; pass 97; fail 0
  exit 0
  ```
- `$ node --test tests/structure/*.test.mjs`
  ```text
  ℹ tests 7; pass 7; fail 0
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: 801093d684e2
  VERIFY OK
  exit 0
  ```

- `$ node --test tests/structure/*.test.mjs` (A2: copia aislada del archivo real sin el par `scripts/after-compact.mjs`)
  ```text
  ℹ tests 7; pass 7; fail 0
  exit 0
  ```
- `$ node --test tests/pi-termination/termination.test.mjs`
  ```text
  ℹ tests 6; pass 6; fail 0
  exit 0
  ```
- `$ node --test tests/acceptance/*.test.mjs`
  ```text
  ℹ tests 4; pass 4; fail 0
  exit 0
  ```
- `$ rg -n 'structure|harness/|runtime/' tests/README.md`
  ```text
  coincidencias en líneas 18, 20, 27, 46 y 48
  exit 0
  ```
- `$ ./verify`
  ```text
  verify: 37 pasos; detalle en pruebas/.temporales/verify.log
  resultado registrado: Fingerprint: 01910809985b
  VERIFY OK
  exit 0
  ```

## Notes
- Veredicto final: APPROVED. A1 (D-02): directorios y caso negativo; A2 (D-03): 32 pares, huella independiente y mutación; A3 (D-04): cuatro flujos; A4 (D-05): extracción y retorno Pi; A5/A6 (D-06, D-07): controles y rectificación con conteo reconstruido. Evidencia: `./verify` y fingerprint `01910809985b` nivel aceptación, verificada. Límite: el inventario y huella requieren mantenimiento manual y no descubren wrappers nuevos automáticamente. Se cerró la escalera del tramo 2 con paso 3 tras revisión.
- Checkpoint tramo 2, A2: `tests/structure/wrappers.test.mjs` compara el inventario canónico contra una huella independiente de los 32 pares revisados; prueba una copia real de `wrappers.mjs` con el par `scripts/after-compact.mjs` eliminado. `tests/README.md` documenta la actualización revisada de la huella y el límite de descubrimiento. Estructura 7/7, Pi 6/6, aceptación 4/4; `./verify` exit 0, Fingerprint `01910809985b`. Pendientes: 0. Tramo 3 e historial conservados. Riesgo: la huella no descubre wrappers nuevos no inventariados y debe actualizarse solo tras revisar cambios legítimos.
- Revisión tramo 3: APPROVED A5/A6 tras paso 3; `kit-verificado` confirma Fingerprint `801093d684e2`, nivel aceptación. El historial real rectificado muestra usados=2 y fallasTarea=2; `--resuelto --revision-aprobada --paso 3` cerró tramo 3. A2 sigue pendiente en tramo 2.
- Checkpoint A6: `tools/run/escalera.mjs` suma los máximos de las ventanas separadas por cierres rectificados y consolida al evento de rectificación; `tests/escalera/cli.test.mjs` reproduce dos relanzamientos con contador 1, preservación de bytes, límite agotado, paso 3 y cierre posterior, y evita duplicar contadores nuevos acumulados. Sin cambios al historial real ni a A2. CLI 14/14, escalera 97/97, estructura 7/7, Pi 6/6, aceptación 4/4; `./verify` exit 0, Fingerprint `801093d684e2`. Pendientes: 0. Riesgo: registros escritos tras una rectificación con la implementación anterior pueden contener contadores ambiguos sin marca de versión.
- Rectificación real autorizada: evento agregado para `2026-11-30T01:11:21.981Z`; `historial` ahora informa usados=1, fallasTarea=2, paso=1. No refleja dos relanzamientos efectivos: el contador del segundo se registró después del cierre prematuro y también empezó desde cero. Devuelto: defecto — tramo 3 — `tools/run/escalera.mjs:40`, A6: no reconstruye correctamente el conteo real en el caso P12; se revoca la aprobación previa del tramo 3.
- Revisión tramo 3: APPROVED en A5 y A6 (D-06, D-07); `kit-verificado` confirma nivel aceptación, Fingerprint `dcabc4269da7`; pruebas de escalera 96/96, estructura 7/7, Pi 6/6, aceptación 4/4 y `./verify` exit 0 según Evidence. A2 continúa pendiente. Rectificación real aún no ejecutada.
- Consejo (tramo 3): actualizar ambos mensajes operativos de la CLI y sus aserciones sin debilitar las pruebas; comprobar que los comandos anunciados incluyan la declaración exigida.
- Devuelto: defecto — tramo 3 — `scripts/kit-escalera.mjs:202,214`, A5: los mensajes de pasos 3 y 4 todavía indican `--resuelto --paso` sin `--revision-aprobada`, por lo que los comandos sugeridos fallan. Clase tarea.
- Checkpoint reanudación A6: `--rectificar` ahora valida ISO UTC canónico con milisegundos y empata fecha exactamente; pruebas cubren cierres distintos del mismo día, ausente, ambigüedad, rectificado, no último y opciones/formato inválidos sin escritura. Instrucciones y mensajes actualizados. CLI 13/13, suite escalera 96/96; `./verify` 37 pasos, Fingerprint `a3e9c7b57fc2`, exit 0. Historial real y A2 no modificados en esta reanudación.
- `./verify` inicial excedió el límite de 180 s durante paso 23 sin fallo de pruebas; estado `kit-verificado` fue `sin_resultado`. Se repitió con límite de 600 s y pasó. Pendientes: 0.
- Devuelto: defecto — tramo 3 — `scripts/kit-escalera.mjs:65`, A6: `--rectificar` exige solo `YYYY-MM-DD`, aunque el criterio aprobado exige identificar un cierre por fecha ISO completa; con dos cierres el mismo día no se puede seleccionar uno de forma inequívoca. Clase tarea.
- Reanudación solicitada para A6: `--rectificar` debe recibir la marca de tiempo UTC ISO canónica completa del cierre (`YYYY-MM-DDTHH:mm:ss.sssZ`) y seleccionar por igualdad exacta; validar que las fechas ausentes, ambiguas, rectificadas y no últimas sigan rechazándose sin escribir. No modificar el historial real ni A2.
- Checkpoint tramo 3: añadido control `--revision-aprobada` explícito para `--resuelto` y evento `RECTIFICACION` append-only que selecciona el último cierre DONE único por fecha sin modificar bytes anteriores; historial descarta solo DONE rectificados. Documentación, mensajes y fixtures temporales actualizados. Pruebas de escalera CLI 12/12, suite completa escalera 95/95, estructura 7/7, Pi 6/6, aceptación 4/4 y `./verify` 37 pasos, Fingerprint `67669f57503a`, exit 0. Historial real de P12 y trabajo A2 permanecen sin tocar en este tramo.
- Devuelto: defecto — tramo 2 — `tests/structure/wrappers.test.mjs:41,68`, A2: `comprobarInventario(WRAPPERS)` compara el inventario consigo mismo; eliminar un par de `wrappers.mjs` sigue pasando. La prueba de mutación compara una copia contra el mismo inventario cargado, no detecta la eliminación real. Clase tarea; segunda devolución anterior ya agotó relanzamientos de tarea.
- Consejo (tramo 2): comprobar independientemente la integridad del inventario de pares de compatibilidad; incluir una mutación aislada que elimine un par concreto y falle por esa ausencia, sin duplicar una lista tautológica ni descubrir imports ordinarios como wrappers.
- Devuelto: defecto — tramo 2 — `tests/structure/wrappers.test.mjs:62`, A2: borrar un par del inventario no falla porque solo se exige que WRAPPERS no esté vacío; el criterio requiere fallar si falta un par. Clase tarea; comprobar con mutación aislada de inventario sin tocar producto.
- PAUSED tras devolución A2: `kit-await` registró INVALIDO porque el nuevo retorno contiene dos espacios al final de la primera línea; no es el salto inicial anterior. La escalera clasificó entorno/desconocida; pendiente confirmar relanzamiento con instrucción explícita sin espacios finales. `kit-verificado` confirma Fingerprint `99fb1f23bd7b`; Git conserva cambios en adaptador, pruebas y README, y nuevas suites sin seguimiento.
- Devuelto: defecto — tramo 2 — `tests/structure/wrappers.mjs:3`, A2: faltan envoltorios conocidos `scripts/after-compact.mjs`, `scripts/usage.mjs`, `scripts/observe.mjs` y `scripts/runs-report.mjs`; `tests/structure/wrappers.test.mjs:18`, A2: el regex acepta un import dentro de un comentario, contrario al handoff. Corregido: inventario revisado frente a todos los ficheros de `scripts/`, `adapters/`, `observability/` y `tools/`; cobertura de comentarios y destino incorrecto/ausente comprobada con fixtures. Revisión de A1, A3 y A4 pasa.
- Checkpoint final tramo 2: actualizado inventario y análisis de comentarios en pruebas de estructura; el retorno de Pi y documentación previa quedan intactos. Diff de este relanzamiento: 4 pares explícitos más, comentarios JS excluidos de detección y fixture de falso positivo. Comprobaciones de estructura 6/6, Pi 6/6, aceptación 4/4, README exit 0 y `./verify` (37 pasos, Fingerprint `99fb1f23bd7b`, exit 0). Pendientes: 0.
- Reanudación autorizada del tramo 2 tras INVALIDO histórico: pruebas actuales Pi (6/6), estructura (5/5) y aceptación (4/4) pasan. `kit-verificado` confirma nivel `aceptacion`, fase 27, Fingerprint `0639343ddc20`; no se repitió `./verify`. Pendientes: 0.
- PAUSED tramo 2: `kit-await` registró INVALIDO con el mismo salto inicial; la ejecución había cargado el observador anterior. `kit-escalera` clasificó entorno/desconocida y pide corregir el entorno antes de relanzar. La corrección ya está en el árbol; una nueva ejecución cargaría el adaptador corregido. Git: modificados `adapters/pi/termination.mjs`, `tests/pi-termination/termination.test.mjs` y `tests/README.md`; pruebas nuevas sin seguimiento. Fingerprint verificada `0639343ddc20`.
- PAUSED: `kit-await` registró INVALIDO aunque la notificación mostró DONE. El `retorno` guardado empieza con `\nDONE`; `validarRetorno` rechaza la primera línea vacía y acepta ese mismo texto sin el salto inicial. Origen confirmado: el mensaje final contiene un bloque `thinking` seguido de `text`; `extraerTexto` convierte el primero en cadena vacía y añade el separador antes de `DONE`. Reproducción sintética con ambas formas: solo `text` valida; `thinking` seguido de `text` no. Revisión final pendiente. Git: `tests/README.md` modificado; nuevas pruebas y plan sin seguimiento. `kit-verificado` confirma la fingerprint de evidencia.
- Primer `./verify` falló en el paso 24: el escáner de temporales detectó el helper `temporal()` que retornaba `mkdtempSync` sin variable visible. Se movió la asignación a cada prueba, manteniendo limpieza en `finally`; `node --test tests/structure/*.test.mjs`, aceptación y segunda ejecución de `./verify` pasan.
- Checkpoint tramo 1: añadidos `tests/structure/structure.test.mjs`, `tests/structure/wrappers.mjs`, `tests/structure/wrappers.test.mjs`, `tests/acceptance/structure.test.mjs` y actualizado `tests/README.md`. Diff: pruebas de directorios declarados y delegación estática, envoltorio nuevo y documentación del flujo. Verificación final: `./verify` (37 pasos, exit 0); aceptación (4 flujos, exit 0).
- Consejo de relanzamiento 2 aplicado: se corrigieron los mensajes operativos de cierre de pasos 3 y 4 de `scripts/kit-escalera.mjs` para incluir `--revision-aprobada`; las pruebas existentes ahora exigen ambos comandos completos y mantienen sus aserciones de escalera agotada, paso 3/4 y registro. Checkpoint segmento 3: `tests/escalera/cli.test.mjs` 13/13; escalera 96/96; estructura 7/7; Pi 6/6; aceptación 4/4; `./verify` pasa (37 pasos, Fingerprint `dcabc4269da7`). Sin modificaciones al historial real ni a A2.
- Checkpoint tramo 2: modificados `adapters/pi/termination.mjs` y `tests/pi-termination/termination.test.mjs`. Diff: extrae solo bloques textuales (con separador entre ellos) y añade pruebas de extracción y registro DONE/INVALIDO, incluyendo retorno con primera línea vacía; el caso thinking falló antes de la corrección y pasó después. `node --test tests/pi-termination/termination.test.mjs` (6/6), `node --test tests/structure/*.test.mjs` (5/5), aceptación (4/4) y `./verify` (37 pasos, Fingerprint `0639343ddc20`) pasan. El histórico INVALIDO previo permanece intacto.
- Reanudación revisión A2: `tests/structure/wrappers.test.mjs` ahora contiene `comprobarInventario` y una mutación aislada que omite un par y falla por inventario incompleto, sin duplicar pares esperados. Estructura 7/7, Pi 6/6, aceptación 4/4, README exit 0 y `./verify` (37 pasos, Fingerprint `0811fa6ac03f`) pasan. Sin pendientes.