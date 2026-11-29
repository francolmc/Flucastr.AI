---
status: done
format: 2
branch: feature/P08c-adapters-pi
base: main
repos: [.]
executor: builder
segment: 2
type: code
---
# P08c-adapters-pi
Excepción de tamaño: sonda real con control externo del planner, dos resultados condicionales y recuperación documentada en un único handoff.

## Goal
Determinar con una sesión real si Pi carga extensiones en el subagente builder y si `agent_before_settle` ve su retorno; aplicar condicionalmente una compuerta de término y documentar los límites.

## Exploration
- La persona confirmó un solo repositorio y la salida ante medición inconcluyente: D-01, D-02. También eligió el límite de corrección: D-03.
- `core/contracts/termination.md` y `scripts/kit-await.mjs` existen: dependencia P01 disponible. `adapters/pi/termination.mjs` ya observa `agent_settled`, no prueba `agent_before_settle`. `docs/kit-run.md` declara no verificado el uso real.
- La documentación local de Pi 1.5.2, `docs/extensions.md`, describe `agent_before_settle` como frontera accionable y `agent_settled` como notificación; no demuestra el comportamiento en subagentes.
- Línea base: `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs` pasó 12 pruebas en este entorno; la sesión real aún no se ha ejecutado.

## Evaluation
La medición real precede cualquier implementación: evita equiparar pruebas faux con compatibilidad. Si es negativa y concluyente se conserva el observador existente sin agregar código; si es positiva se implementa una corrección acotada. Una sesión inconcluyente no prueba incompatibilidad. Sin pantallas: se omite diseño de experiencia.

## Decisions already taken
- D-01, D-02, D-03, D-04
Executor: builder, porque son dos tramos y la persona lo solicitó; requisitos y rutas accesibles, controles y fallos definidos, sin leer credenciales ni desplegar.

## Scope
Para la medición, si es necesario y no hay alternativa disponible, se permite al builder crear y retirar un perfil temporal `.pi/agents/builder.md` que replique la configuración instalada y agregue únicamente la sonda; no sobrescribir archivos existentes ni conservar configuración de prueba. Registrar diferencias y límite de representatividad. Esto no cambia el flujo ni el soporte de Claude Code o Codex.
`adapters/pi/termination.mjs`, pruebas nuevas o existentes bajo `tests/pi-termination/`, `docs/kit-run.md`, `docs/reglas-deny.md` y `changes/P08c-adapters-pi/`. Sin cambios en `old/`, `changes/done/` ni manipulación manual de `pruebas/.temporales/`. Sin cambios de timeoutMs, skills heredadas, contrato público ni otras rutas; no modificar pruebas de aceptación existentes fuera de Scope. Medir con `wc -c` antes de editar cualquier archivo con tope del proyecto; no mover frases literales exigidas por pruebas sin mover también su comprobación.

## Verification
`./verify` — nivel 3, aceptación completa en el último tramo (≈10 min, según entorno). Además ejecutar `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs` y `node --test tests/pi-termination/*.test.mjs` (≈segundos), y `rg -n "agent_before_settle" docs/`. No afirmar como comprobado algo sin evidencia ejecutable.

## Stop conditions
- Si no hay sesión real disponible, falla su instrumentación o la evidencia no distingue los resultados, PAUSED `motivo=access`: anotar lo observado como no verificado; no continuar al tramo 2 ni añadir compuerta (D-02). No inferir interrupción desde timeout.
- No leer ni imprimir `.env`, llaves o credenciales. No commit, push, PR, merge ni despliegue.

## Steps
### Segment 1 — Story: Resultado reproducible de sesión Pi real
Dependencies: P01 y Pi con subagentes reales y modelo disponible; la sonda requiere un builder real lanzado y controlado por el planner, no un subagente anidado ni solo un proveedor faux (D-04). Mantener `timeoutMs` y la configuración del builder. El builder prepara la sonda; el planner la ejecuta como control externo antes de aprobar el tramo 2.
Files: `changes/P08c-adapters-pi/sonda.md`
WHEN un subagente builder real termina THEN hay evidencia de carga y de si el evento recibe su retorno (A3).
Acceptance:
- A3: `changes/P08c-adapters-pi/sonda.md` contiene protocolo y, tras el control externo del planner, comandos, versiones, evidencia de carga y retorno, clasificación concluyente y límites; comprobar `rg -n 'agent_before_settle|resultado|evidencia' changes/P08c-adapters-pi/sonda.md`; resultado esperado: coincidencias y correlación real revisada por el planner.
TODO:
- [x] Leer la documentación local pertinente de extensiones Pi y del mecanismo de subagentes antes de diseñar la sonda (A3). Check: `rg -n 'agent_before_settle|agent_settled' /home/franco/.pi/agent/install/releases/1.5.2/node_modules/@earendil-works/pi-coding-agent/docs/extensions.md`; esperar ambos eventos.
- [x] Preparar en `changes/P08c-adapters-pi/` una extensión instrumentada y protocolo para que el planner lance un builder real y correlacione identificador, carga, retorno conocido y evento; incluir control positivo y distinguir evento ausente de sesión fallida (A3). Check: `test -f changes/P08c-adapters-pi/sonda.md`; esperar salida 0 y protocolo ejecutable, sin lanzar subagentes anidados.
- [x] Documentar en `changes/P08c-adapters-pi/sonda.md` comandos, captura de versión, señales, controles y límites; marcar la medición real pendiente (A3). Check: `rg -n 'agent_before_settle|resultado|evidencia' changes/P08c-adapters-pi/sonda.md`; esperar las tres coincidencias.
Segment verification: `rg -n 'agent_before_settle|resultado|evidencia' changes/P08c-adapters-pi/sonda.md` — nivel 1, salida 0, cubre preparación de A3; el planner comprueba A3 con la sesión real tras el retorno del builder.
Handoff: el planner lanza el builder instrumentado, espera su retorno y anota comandos, versión y señales en `changes/P08c-adapters-pi/sonda.md`; si no son concluyentes aplica D-02. Ejemplo positivo: evento con texto de retorno del mismo hijo, no basta cargar la extensión. Investigar aparte la discrepancia `kit-await` INVALIDO frente a PAUSED visible sin asumir su causa.

### Segment 2 — Story: Compuerta condicional y límites documentados
Dependencies: Segment 1 — resultado concluyente de la sonda. Contratos: `core/contracts/termination.md`, correlación del marcador y `agent_settled.aborted`; no cambiar `timeoutMs`. Las rutas de pruebas existentes no se mueven ni archivan.
Files: `adapters/pi/termination.mjs`, `docs/kit-run.md`, `docs/reglas-deny.md`
WHEN termina el cambio THEN docs describe qué se verificó y qué no, y las pruebas de Pi pasan (A1, A2).
Acceptance:
- A1: documentación distingue evidencia real, límites y ausencia de reglas deny en Pi; check `rg -n "agent_before_settle" docs/`; resultado esperado: salida 0 y revisión del contenido frente a la sonda.
- A2: pruebas solicitadas pasan; check `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs`; resultado esperado: salida 0.
- A4: si la sonda es positiva, retorno inválido o de otro plan/tramo solicita una corrección como máximo; válido no se bloquea; si persiste se registra INVALIDO; abortos siguen INTERRUMPIDO. Si es negativa, no se agrega código de compuerta y Pi conserva `kit-await`; check `node --test tests/pi-termination/*.test.mjs`; resultado esperado: salida 0; revisar diff y evidencia.
TODO:
- [x] Si la sonda es positiva, adaptar `adapters/pi/termination.mjs` al resultado D-03 usando el validador y marcador existentes, sin bucles ni cambiar la observación final (A4). Si es negativa, no editar código. Check: `git diff -- adapters/pi/termination.mjs`; esperar implementación acotada o diff vacío según sonda.
- [x] Si es positiva, añadir pruebas en `tests/pi-termination/termination.test.mjs` para retorno válido, inválido persistente, corrección válida, identidad distinta y aborto; comprobar sensibilidad con entrada inválida (A4). Si es negativa, conservar pruebas existentes. Check: `node --test tests/pi-termination/*.test.mjs`; esperar salida 0.
- [x] Actualizar `docs/kit-run.md` con evidencias, límites y ruta aplicable sin presentar faux como sesión real (A1). Check: `rg -n 'agent_before_settle|kit-await' docs/kit-run.md`; esperar coincidencias.
- [x] Documentar en `docs/reglas-deny.md` que Pi no tiene reglas deny y que el límite es el prompt (A1). Check: `rg -n 'Pi|prompt' docs/reglas-deny.md`; esperar coincidencias.
- [x] Ejecutar las pruebas pedidas de Pi (A2). Check: `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs`; esperar salida 0.
- [x] Ejecutar la verificación final (A1, A2, A4). Check: `./verify` (≈10 min); esperar salida 0 y registrar evidencia real.
Segment verification: `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs` — nivel 1, salida 0, covers A1 A2 A4 junto con comprobaciones explícitas y revisión documental.
Handoff: si positivo, ejemplo retorno inválido → una corrección → INVALIDO si persiste; si negativo, sin código nuevo y `kit-await` conserva su papel.

## Evidence
- Revisión planner: A1 cumple, documentación distingue sesión real y continuación no verificada; D-02. A2 cumple, pruebas Pi/progress 12/12; D-01. A3 cumple para carga y observación del retorno en dos builders instrumentados, límites en `sonda.md`; D-04. A4 cumple en integración faux con corrección y persistencia; D-03. `./verify` aceptacion validada: Fingerprint: bcbe75da7062.

$ `node --test tests/pi-termination/*.test.mjs`
ℹ tests 5
ℹ pass 5
ℹ fail 0
ℹ duration_ms 4147.390592
exit 0

$ `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs`
ℹ tests 12
ℹ pass 12
ℹ fail 0
ℹ duration_ms 595.69987
exit 0

$ `rg -n "agent_before_settle" docs/`
Coincidencias en `docs/kit-run.md` y `docs/investigaciones/cierre-fiable-agentes-ejecutores.md`.
exit 0

$ `./verify`
verify: 37 pasos; detalle en pruebas/.temporales/verify.log
resultado registrado: Fingerprint: bcbe75da7062
VERIFY OK
exit 0

$ `git diff -- adapters/pi/termination.mjs`
Salida: compuerta acotada a `agent_before_settle`, solicitud única de corrección y sin cambios a `timeoutMs` ni a `agent_settled`.
exit 0

$ `node --test tests/pi-termination/*.test.mjs`
ℹ tests 4
ℹ pass 4
ℹ fail 0
ℹ duration_ms 2286.652811
exit 0

$ `node --test tests/compaction/pi.test.mjs tests/progress/*.test.mjs`
ℹ tests 12
ℹ pass 12
ℹ fail 0
ℹ duration_ms 603.944958
exit 0

$ `rg -n 'agent_before_settle|kit-await' docs/kit-run.md`
Salida: documentación vincula `agent_before_settle` a una corrección única y `kit-await`, recoge dos builders reales y explicita que `continue: true` no se ha verificado en una continuación real.
exit 0

$ `rg -n 'Pi|prompt' docs/reglas-deny.md`
Salida: Pi no tiene reglas deny equivalentes en este kit; rige el prompt; se aclara que el test real de término no aporta seguridad de permisos.
exit 0

$ `rg -n "agent_before_settle" docs/`
Salida: coincidencias en `docs/kit-run.md` y referencia investigativa; exit 0.

$ `rg -n 'agent_before_settle|agent_settled' /home/franco/.pi/agent/install/releases/1.5.2/node_modules/@earendil-works/pi-coding-agent/docs/extensions.md`
Salida relevante: `agent_before_settle` es frontera accionable; `agent_settled` es notificación final; sesiones abortadas omiten `agent_before_settle`.
exit 0

$ `rg -n 'AgentEndEvent|AgentBeforeSettleEvent|contextMessages|event: "agent_end"' /home/franco/.pi/agent/install/releases/1.5.2/node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/types.d.ts /home/franco/.pi/agent/install/releases/1.5.2/node_modules/@earendil-works/pi-coding-agent/docs/extensions.md`
Salida relevante: tipos declaran `AgentEndEvent.messages`, `BoundaryState.context.contextMessages` y `AgentBeforeSettleEvent extends BoundaryState`; la API documenta el evento.
exit 0

$ `test -f changes/P08c-adapters-pi/sonda-extension.ts && rg -n 'agent_end|event.context.contextMessages|tokenInFinalAssistant|agent_before_settle' changes/P08c-adapters-pi/sonda-extension.ts`
Salida relevante: la sonda registra `agent_end.messages` y el último assistant de `agent_before_settle` desde `event.context.contextMessages`; no usa `event.entries` como retorno.
exit 0

$ `rg -n 'agent_before_settle|resultado|evidencia' changes/P08c-adapters-pi/sonda.md`
Salida relevante: coincidencias; protocolo actualizado para tool `subagent` nativo, registro `registerRequiredChildExtensions` y medición pendiente.
exit 0

$ `rg -n 'registerRequiredChildExtensions|requireForAllRunners|extension-loaded|child-extension-registration-failed' changes/P08c-adapters-pi/sonda-extension.ts`
Salida relevante: registro de extensión obligatoria a hijos locales, detección/log de carga y fallo de registro.
exit 0

$ `pi --version`
1.5.2
exit 0

$ `rg -n 'registerRequiredChildExtensions|requireForAllRunners' /home/franco/.pi/agent/npm/node_modules/pi-subagents/bundle/chunk-YARY7JWU.js`
Salida relevante: mecanismo de registro por sesión y rechazo de runner remoto/no Pi cuando `requireForAllRunners` está activo.
exit 0

Fingerprint: no emitido por comandos locales.

Fingerprint: no emitido por estos comandos locales.

$ `cmp -s <(sed '/^extensions:/,/^# flucastr-ai:termination-extension/{ /^extensions:/d; /^  - /d; /^# flucastr-ai:termination-extension/d; }' .pi/agents/builder.md) <(sed '/^extensions:/,/^# flucastr-ai:termination-extension/{ /^extensions:/d; /^  - /d; /^# flucastr-ai:termination-extension/d; }' /home/franco/.pi/agent/agents/builder.md) && rg -n '^(skills|inheritProjectContext|timeoutMs|thinking|model):|sonda-extension' .pi/agents/builder.md`
Salida: comparación del contenido fuera de `extensions` idéntica; `skills: execute-plan`, `inheritProjectContext: true`, `timeoutMs: 3600000`, `thinking: high`, `model: openai/gpt-6-luna`; extensión añadida junto al observador existente.
exit 0

$ `node --experimental-strip-types -e 'import("./changes/P08c-adapters-pi/sonda-extension.ts").then((m) => { if (typeof m.default !== "function") process.exit(1); console.log("probe-module-imported"); })'`
probe-module-imported
exit 0

$ `rg -n 'agent_before_settle|resultado|evidencia' changes/P08c-adapters-pi/sonda.md`
Salida relevante: protocolo de sesión real, correlación `sessionId`/run id/retorno, clasificación y retiro del perfil y log temporal.
exit 0

Fingerprint: no emitido por comandos locales.

## Notes
- Mejora sugerida: al archivar `changes/P08c-adapters-pi/`, actualizar el enlace de `docs/kit-run.md` a la ubicación definitiva de `sonda.md`.
- Devuelto: defecto — tramo 2 — adapters/pi/termination.mjs:43, A4: `custom_message.display` es una cadena, pero Pi exige boolean; se rechaza la propuesta y no se acredita la corrección. Comprobar con integración del evento, no solo helper.
- Corrección A4: `display: false`; la propuesta del adaptador ahora combina `event.entries` previas con su borrador para no descartar decisiones anteriores. E2E Pi con faux ejercita frontera y continuación: retorno válido corregido termina DONE, retorno inválido persistente queda INVALIDO, y se verifica retención de la entrada previa; además se prueba el reinicio del límite en `session_start`. API Pi 1.5.2 confirma `display: boolean`.
- Revalidación tras devolución A4: pruebas focalizadas 5/5; suite solicitada 12/12; `./verify` pasó con Fingerprint `bcbe75da7062`.
- Checkpoint segmento 2: A3 positivo en dos builders Pi reales; evidencia con IDs correlacionados en `sonda.md`. Se implementó A4 en el adaptador Pi: retorna `continue: true` una sola vez para respuesta inválida o identidad plan/tramo distinta; retorno válido pasa sin bloqueo; persistencia registra INVALIDO y aborto conserva INTERRUMPIDO. Pruebas locales y documentación pasan. Perfil temporal retirado tras confirmar igualdad con el perfil instalado fuera de las extensiones de sonda; no había perfiles ajenos ni log de sonda. La continuación correctiva real no se verificó; kit-await INVALIDO frente a PAUSED visible sigue sin causa determinada, sin inspeccionar/cambiar su implementación fuera de Scope. `timeoutMs` preservado.
Consejo (tramo 1): Investigar el registro de extensiones obligatorias para hijos de pi-subagents usado por `adapters/pi/termination.mjs` y el frontmatter del agente builder; preparar un mecanismo para que el planner lance al builder real mediante `subagent`, sin sustituirlo por `pi` directo ni modificar perfiles persistentes ajenos. Si no es viable, PAUSED access.
- Devuelto: defecto — tramo 1 — changes/P08c-adapters-pi/sonda.md:22, A3: `pi --extension` con rol en prompt no es el subagente builder real; no prueba su carga. Investigar `registerRequiredChildExtensions` ya usado en `adapters/pi/termination.mjs`.
- Devolución corregida — tramo 1 — `sonda-extension.ts` ahora se carga explícitamente en el proceso Pi hijo; no inspecciona la sesión controladora ni trata `event.entries` como respuesta.
- API instalada Pi 1.5.2 verificada: el ejemplo oficial `subagent` crea hijos con `spawn()` pero no expone extensión arbitraria; `agent_before_settle` tiene mensajes en `event.context.contextMessages`, y `agent_end.messages` entrega los mensajes del run.
- Checkpoint segmento 1: actualizados `sonda-extension.ts` y `sonda.md`; solo preparación, sin cambios de producto ni sesiones/hijos lanzados. El protocolo inyecta la sonda con `pi --extension` al hijo controlado por el planner y coteja el token con su salida JSONL.
- Verificación de preparación pasa: tipos API, fuente del artefacto y comprobación Segment verification. Medición A3 real sigue pendiente del planner; no hay evidencia de compatibilidad ni incompatibilidad. No avanzar al segmento 2 hasta resultado concluyente; ante inconcluyente aplicar D-02.
- D-04 se mantiene: el planner ejecuta el control externo y el builder no lanza hijos anidados. El protocolo revisado carga la sonda en la sesión del planner, registra `flucastr-a3-probe` con `registerRequiredChildExtensions` y requiere que el tool `subagent` lance un hijo Pi nativo local builder; no toca perfiles persistentes. Revisada implementación instalada: registro asociado a `sessionId`, extensión requerida y runners no locales rechazados con `requireForAllRunners: true`.
- Checkpoint de continuación segmento 1: actualizado `sonda-extension.ts` para auto-registrarse como extensión obligatoria de hijos de la sesión del planner y registrar `sessionId`; actualizado `sonda.md` para usar el tool `subagent` con el agente `builder` real y un control positivo separado. Checks estáticos y API pasan; no se ejecutó el tool ni hubo sesión real.
- Cambio por solicitud de la persona en tramo 1: preferida la alternativa de perfil temporal `.pi/agents/builder.md`, sin variables nuevas del proceso padre. Se confirmó que no existía la ruta antes de crearla; copia exacta del builder instalado salvo nueva extensión de sonda. La extensión es autocontenida, detecta `P08C-A3-...`, correlaciona `sessionId` y registra solo metadatos al lado de la sonda; protocolo instruye `/reload` sin reiniciar, comprobar retorno externo/run id/control positivo y retirar el perfil/log con precauciones de no sobrescribir ni borrar archivos ajenos. `cmp` fuera de `extensions` confirma `timeoutMs`, `skills` y resto de contenido idénticos; importación TS con Node pasa. No se lanzó el tool real, no se midió A3 ni se intentó tramo 2; la medición es del planner. `node --experimental-strip-types --check` no acepta `import type` en esta modalidad, por eso se reemplazó por importación ejecutable del módulo. Pendientes canónicos en plan: 6 (todos tramo 2, no intentados por instrucción).
- PAUSED access: esta sesión builder no dispone del tool Pi `subagent` y no puede ejecutar/controlar una delegación real. No sustituir por Pi directo. Reanudar en el planner con el tool disponible: cargar la extensión en una sesión dedicada, invocar builder mediante `subagent`, recoger eventos/resultados y cerrar A3. Segmento 2 no intentado.
