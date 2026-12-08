# `kit run`: ejecutar un plan

`kit run` automatiza el ciclo de ejecución de un plan aprobado con Codex: encarga el trabajo al builder, ejecuta la verificación definida por el plan, pasa una puerta mecánica que no depende de la palabra del builder y pide una revisión final de solo lectura.

## Uso

```bash
node scripts/kit-run.mjs changes/mi-cambio/plan.md --tool codex
```

La herramienta predeterminada es `codex`. Sin `--root <dir>`, la raíz del proyecto es la carpeta actual (donde está el plan); `--root <dir>` la cambia. El kit se localiza solo, aunque se invoque por su ruta completa desde otro proyecto. `--herramienta codex|claude|pi` elige la herramienta (`--tool` es el alias en inglés). `--sin-reintentos` (alias `--no-retries`) limita esta invocación a un builder y, si llega a revisión, un revisor; ante cualquier fallo se detiene sin relanzar ni ofrecer automáticamente un modelo superior. No permite omitir la protección de escalera agotada: la invocación se rechaza si hacen falta autorización y `--paso 3`. Es incompatible con `--paso 3` y debe usarse en cada invocación que se quiera limitar. No limita el gasto de una llamada ni el número de invocaciones manuales; sin esta opción el comportamiento predeterminado no cambia.

### Comando por herramienta

Cada herramienta arma su comando en `tools/run/commands.mjs`. El prompt siempre entra por stdin, nunca como argumento. `runs.jsonl` guarda el comando del builder en el campo `comando`, sin el prompt y con los secretos (`--api-key`, `--token`, `--password`, `NAME=valor` con nombre secreto) en `***`.

| Herramienta | Builder | Revisor (solo lectura) |
|-------------|---------|------------------------|
| codex | `codex exec --sandbox workspace-write -c approval_policy="on-request" -m <modelo> -c model_reasoning_effort=… -C <raíz> -` | `codex exec --sandbox read-only … --output-schema <esquema> -` |
| claude | `claude -p --permission-mode acceptEdits --permission-prompts none --model <modelo> --effort <esfuerzo>` | `claude -p --permission-mode plan --permission-prompts none --model <modelo> --effort <esfuerzo>` |
| pi | `pi -p --no-session --model <modelo> --thinking <esfuerzo>` | `pi -p --no-session --model <modelo> --thinking <esfuerzo> --tools read,grep,find,ls` |

- Claude no recibe `--dangerously-skip-permissions` ni ningún modo de bypass: un permiso que pediría entrada se deniega en el acto (`--permission-prompts none`); las reglas deny y el sandbox del proyecto no cambian.
- Modelo y esfuerzo salen de `models.json` (`scripts/resolver.mjs`), con el nombre de herramienta `claude-code` o `pi` para el perfil correspondiente.
- `KIT_RUN_BUILDER` y `KIT_RUN_REVIEWER` reemplazan solo el ejecutable; los argumentos siguen la tabla.
- El ciclo real completo de `kit run` con Claude Code y Pi sigue pendiente; las respuestas reales mínimas de ambos modelos no lo demuestran. Las pruebas de lanzadores usan ejecutables falsos.

### Política de validación

En cada cambio, ejecuta las pruebas automatizadas relevantes y `./verify`; los ejecutables falsos comprueban el ciclo, los argumentos y los fallos sin gastar cuota, pero no demuestran el comportamiento de un proveedor real. Cuando cambie un adaptador, ejecuta además sus pruebas específicas. Una prueba real se decide según el riesgo o antes de una versión importante, con presupuesto y autorización explícitos; no es obligatoria para cada cambio. La razón histórica de coste principal/builder < 3 es una meta de rendimiento que se mide periódicamente, no una condición de cierre de cada cambio. El piloto histórico dio aproximadamente 6,6 y sigue siendo un fallo, no evidencia de que la meta actual se cumpla.

## Ciclo

```
kit run <plan>
 │  preflight: ¿existen kit-check, kit-scope, kit-close? ── no ─▶ salida 2 (avisa cuál falta)
 ▼
┌──▶ builder ─────────── falla / PAUSED / retorno inválido ─────────────▶ escalera (abajo)
│     │ DONE
│     ▼
│   verify (comando del plan) ── rojo ──┐
│     │ verde                           │
│     ▼                                 │
│   PUERTA MECÁNICA                     │
│    kit-check [--segment N]            │
│    kit-scope --json                   │  falla = alguna herramienta con salida 1
│    kit-close --resultado DONE --json  │  (3 y 2 = «no verificable», no bloquea)
│     │ pasa          └─ falla ─────────┤
│     ▼                                 ▼
│   revisor (modelo, solo lectura)   ¿relanzamientos < 1?
│   recibe el resultado de la puerta    │ sí: relanzamientos++ y el builder recibe
│     │                                 │     lista EXACTA (A# rojos, archivos fuera
│     ├─ APPROVED ─▶ DONE (exit 0)      │     de alcance, casillas sin evidencia,
│     ├─ PAUSED ───▶ PAUSED (design)    │     omisiones) + progress-resumen.md
│     └─ RETURNED ─▶ ¿relanzamientos<1? │
│                    sí ──────────────┐ │
└─────────────────────────────────────┴─┘
                     no / escalera agotada ─▶ PAUSED (exit 1; motivo scope|verify|design)
Contador de relanzamientos automáticos: UNO solo, compartido por verify, puerta y revisor.
```

Pasos:

1. Antes de tocar el plan, comprueba que existan `kit-check.mjs`, `kit-scope.mjs` y `kit-close.mjs` en `scripts/`. Si falta alguno, sale con código 2 y nombra cuál falta.
2. Ejecuta el plan con el builder.
3. Corre el comando de la sección `Verificación` del plan (o `./verify` si no se indicó uno). Si falla, la escalera decide (ver «Escalera de recuperación» más abajo).
4. Con la verificación aprobada, corre la **puerta mecánica** (`tools/run/puerta.mjs`), que ejecuta en este orden `kit-check` (con `--segment N` en planes segmentados), `kit-scope --json` y `kit-close --resultado DONE --json`. Las tres corren siempre, para que la lista de faltantes llegue completa en un solo relanzamiento:
   - Bloquea si alguna herramienta sale con 1: un criterio A# en rojo, un archivo fuera de `Scope`, una casilla sin evidencia o una omisión probable. En ese caso no hay revisor. El builder se relanza con la lista exacta de lo que falta y con el resumen de progreso.
   - No bloquea si una herramienta sale con 3 (no verificable) o 2 (uso o plan sin tabla de A#). Esos casos viajan al revisor como ítems no automatizables.
   - Si la puerta pasa, el revisor recibe su resultado para enfocarse en diseño, riesgos y lo que no se pudo automatizar.
5. Con la puerta aprobada, un proceso nuevo revisa el diff en modo de solo lectura. Si devuelve defectos, el builder se relanza con esos defectos y el flujo vuelve a verificación.

Hay un **solo contador de relanzamientos automáticos** (máximo uno), compartido por fallos de verificación, bloqueos de la puerta, devoluciones del revisor y fallas de infraestructura del builder. Al agotarlo, la corrida pausa; no hay una tercera corrida automática. El motivo de la pausa por la puerta es `scope` si hubo un archivo fuera de `Scope`, y `verify` en los demás casos. El paso 3 ofrece las opciones descritas abajo; solo la opción de un lanzamiento con modelo superior es una corrida adicional fuera del límite automático y requiere tu autorización explícita.

El builder dispone de hasta 25 minutos por corrida (R06b), la verificación y la puerta 30 minutos y la revisión 15 minutos. `KIT_RUN_TOPE_MS` reemplaza esos topes por un valor común en milisegundos.

## Encadenar tramos (`encadenar: si`)

Con `encadenar: si` en el frontmatter del plan, `kit run` lanza un builder nuevo por tramo, con cupos y tope de tiempo propios:

- Antes de lanzar exige `segment:` con número, no `continuity: continuous`, no `tickets/` junto al plan, y una `Segment verification:` con comando en cada tramo desde el activo. Si falta algo, sale con código 2 sin tocar el plan.
- Tramo no final: corre su `Segment verification:` en vez de la *Verification* completa, y la puerta mecánica; no corre el revisor. Si pasa, el intento queda `DONE` en `runs.jsonl`, el plan pasa a `segment: N+1` con `status: approved` y arranca el siguiente builder con el informe de los tramos previos (`relevo.md`).
- Tramo final: *Verification* completa, puerta y revisor sobre el diff acumulado de todos los tramos. Si ese diff supera 60000 caracteres, el prompt dice que está cortado y lista los archivos cambiados.
- Cualquier pausa, corte o retorno inválido deja `segment: N` y `status: partial`; volver a lanzar `kit run` continúa desde ese tramo.
- Sin `encadenar: si`, `kit run` no cambia. La primera línea de salida sigue siendo `DONE`, `PAUSED` o `INVALIDO`; con cadena, `DONE: plan=…; segment=N; verify=pasa` indica el último tramo.

## Cortes y topes

`kit run` corta al builder por tope de tiempo, por inactividad o porque espera entrada. Cada corte mata el grupo de procesos (SIGTERM y, a los 10 s, SIGKILL) y el intento final queda con `terminacion.resultado: INTERRUMPIDO` y `terminacion.detalle: causa=<causa>`. Los intentos intermedios quedan `devuelto` y su `senal` lleva la causa.

| Causa | Cuándo | Clase | Umbral por defecto | Variable |
|---|---|---|---|---|
| `tope` | el builder supera el tope de su corrida | `infra` (relanza) | 25 min | `KIT_RUN_TOPE_MS` |
| `inactividad` | durante el umbral no cambian los bytes de salida, el tamaño de `progress.jsonl` ni la huella del árbol | `infra` (relanza) | 15 min | `KIT_RUN_INACTIVIDAD_MS` |
| `esperando_entrada` | igual que la inactividad, y la última línea de salida parece una pregunta (`[y/N]`, `(y/n)`, `?` al final, contraseña, proceed, permiso) | `entorno` (no relanza) | 15 min | `KIT_RUN_INACTIVIDAD_MS` |

Topes de tiempo por rol: builder 25 min, verificación 30 min y revisor 15 min; `KIT_RUN_TOPE_MS` los reemplaza a todos. La huella del árbol se mide como mucho cada 30 s (D-17); el sondeo de salida y de `progress.jsonl` es continuo.

## Bitácora y retorno INVALIDO

Cada intento guarda la salida completa del builder en `changes/<nombre>/builder-<ticket>-<intento>.log`: `<ticket>` es el tramo (o 1) e `<intento>` cuenta desde 1 en cada corrida. El registro guarda solo `builder_cola` (los últimos 1500 caracteres) y `builder_log` (la ruta). Tras un DONE, un nuevo ciclo vuelve a contar desde 1 y reutiliza el nombre del log.

Un builder que sale con 0 sin una línea de retorno válida (`DONE` o `PAUSED`, JSON de una línea incluido) nunca cuenta como DONE. Es una falla de tarea con la señal `retorno_invalido` (clase `tarea`, R07 D-03, no infra): relanza con el motivo exacto (la primera línea devuelta) dentro del mismo cupo de un relanzamiento automático. Agotado el cupo, queda en `terminacion.resultado: INVALIDO`, con `detalle: retorno_invalido; log=<ruta>`, el plan queda `partial` y la primera línea de salida es `INVALIDO: plan=…; detalle=retorno_invalido; log=…` con salida 1.

## Escalera de recuperación

Cuando el builder no termina, `kit run` clasifica la falla (campo `clase` de `runs.jsonl`) y toma la salida más barata que funcione. El planner sigue el mismo orden en `core/references/planner/paused-and-interrupted.md`; en el flujo por subagente lo aplica `node "<kit-root>/scripts/kit-escalera.mjs" <plan> --salida <archivo> --herramienta <claude|pi|codex> --raiz <proyecto>`.

| Clase | Qué es | Acción |
|---|---|---|
| `infra` | el proceso murió (thrashing, `invalid_request`, corte por tope o inactividad del builder, corte por tope del revisor) | relanza con el mismo modelo mientras haya cupo; no avanza el paso |
| `entorno` | espacio, Docker, permisos, navegador, límite de uso, red, corte por tope de la verificación, espera de entrada del builder (`esperando_entrada`) | pausa con diagnóstico; no relanza desde la escalera |
| `plan` | alcance o plan que el builder no resuelve solo | pausa con diagnóstico; el planner lo resuelve según la regla 4 de `core/references/planner/atascos.md` y vuelve a correr `kit run` sin preguntar; pregunta a la persona solo por riesgo de daño (con `escalada: pedir`, antes de resolver) |
| `decision` | `ambiguous` o `design` del builder o del revisor | pausa; el planner decide según la regla 4, lo deja como fila en `decisions.md` con razón `autónoma:` (sin ese archivo, como `Resuelto:`) y vuelve a correr; pregunta solo por riesgo de daño (con `escalada: pedir`, antes de decidir) |
| `tarea` | defecto de verificación, puerta mecánica o revisión | pasos 1 a 4 |

Pasos para `tarea`:

1. Primera falla: relanza con un handoff (hasta 40 líneas del último error, `git diff` del intento cortado a 300 líneas con aviso, archivos cambiados y estado de las casillas) con contexto limpio. Es la última corrida automática.
2. Segunda falla: el run se detiene como `PAUSED`, el plan queda `partial` y `kit run` imprime las opciones del paso 3. No hay tercera corrida automática.
3. Paso 3, una de estas opciones: (a) el planner corrige el defecto si son hasta 20 líneas en hasta 2 archivos, dentro de `Scope`, y el DONE se cierra con `--resuelto --revision-aprobada`; (b) reescribir o dividir el ticket y aprobar el plan de nuevo; (c) un lanzamiento adicional con modelo superior: Codex usa `kit run --paso 3` y Claude Code el parámetro `model` del subagente, solo en ese lanzamiento; su DONE se cierra con `--resuelto --revision-aprobada --paso 3`. (c) no se ofrece con Pi, porque en Pi no hay mecanismo de un solo lanzamiento (`kit run` solo mapea Codex). La `escalada` del plan decide quién elige: sin el campo o con `auto` (por defecto) el planner aplica una de (a), (b) o (c) sin preguntar, y (c) como máximo una vez por ticket; con `pedir` te pregunta, y (c) exige tu sí cada vez.
4. Paso 4: una falla de tarea después del paso 3 deja el plan `partial` con un mensaje de hasta 8 líneas y 2–3 opciones cerradas: reescribir o dividir el ticket, corregir el plan y relanzar, o cerrar como parcial. No hay relevo ni `--tokens`.

`--resuelto --revision-aprobada` (con `--paso 3` si el DONE viene del paso 3c) cierra el tramo tras la revisión. El tope `tope_min` del plan (25 min de builder por ticket por defecto) limita el tiempo total: gastado, no hay otra corrida. `--revision-aprobada` declara explícitamente que quien ejecuta ha revisado; el programa no puede comprobarlo. La escalera no cambia los motivos de `PAUSED` ni el límite de un relanzamiento automático. Para rectificar un cierre DONE prematuro, `--rectificar <fecha-ISO-UTC-completa>` (por ejemplo, `--rectificar 2026-11-30T01:11:21.981Z`) agrega un evento al registro, sin modificar bytes anteriores; exige la marca temporal exacta para distinguir cierres del mismo día y solo permite un único cierre DONE más reciente no rectificado del plan y tramo activos. La fecha selecciona, no autoriza, y los registros históricos sin rectificación conservan su significado.

## Builder pegado

Mientras el builder trabaja, `kit run` lee `changes/<nombre>/progress.jsonl` cada `KIT_RUN_PEGADO_INTERVALO_MS` (30 s por defecto) y decide si el builder parece **pegado**. El detector es una función pura (`tools/run/pegado.mjs`) que solo usa esa señal; no mide CPU ni red.

«Avance» es un evento `fingerprint_cambió`, `casilla_marcada`, `archivo_editado` o `paso_iniciado`. Un comando está abierto si tiene `comando_iniciado` sin `comando_terminado` con el mismo `id`.

Patrones (no se evalúan los primeros 5 min de la corrida; ese arranque no se configura salvo por la variable de prueba indicada abajo):

- `sin_avance`: no hay avance durante `KIT_RUN_PEGADO_SIN_AVANCE_MS` (20 min por defecto).
- `comando_repetido`: el mismo comando normalizado (espacios y números colapsados) se repite `KIT_RUN_PEGADO_REPETIDOS` veces seguidas (6) sin avance, durante al menos 5 min.
- `sondeos`: `KIT_RUN_PEGADO_SONDEOS` sondeos seguidos (10) sin avance, durante al menos 5 min. Un sondeo es `sleep`, `tail`, `watch`, `write_stdin` o `cat *.log`.

Esperas legítimas, que no se cuentan como pegado:

- Un comando declarado largo en curso: cualquier comando que contenga `verify`, y los que liste `KIT_RUN_PEGADO_LARGOS` (separados por coma). Se exime hasta 30 min desde su inicio; pasado ese tope vuelve a contar.
- Los primeros 5 min de la corrida no se evalúan.
- Sin ningún `comando_iniciado` en el log, el estado es «no verificable» y no corta.

Modos (`KIT_RUN_PEGADO`):

- `observar` (predeterminado; cualquier valor distinto de `0` y `cortar`): no interrumpe. Si detecta un patrón, añade `intento.pegado = {modo, patron, detalle, minuto}` a `runs.jsonl` y un evento `bloqueo` «pegado (observado): <patron>» a `progress.jsonl`.
- `cortar`: además de lo anterior, mata al builder (SIGTERM al grupo de procesos y SIGKILL a los 10 s) y deja la corrida en `PAUSED motivo=access`, con estado `partial`. No relanza. Escribe una nota en `## Notes` del plan: `kit run: builder pegado (<patron>); hecho=<h>/<t>; falta=<primera casilla pendiente>; causa=<detalle>. No se relanzó; revisar el plan antes de reanudar.`. No marca ni desmarca casillas.
- `0`: apaga el detector. No se evalúa nada y no hay registro ni bloqueo.

Otras variables: `KIT_RUN_PEGADO_SIN_AVANCE_MS`, `KIT_RUN_PEGADO_REPETIDOS`, `KIT_RUN_PEGADO_SONDEOS` y `KIT_RUN_PEGADO_INTERVALO_MS` reemplazan los umbrales anteriores (valores positivos; si no, se usa el predeterminado). `KIT_PROGRESO=0` deja la señal no verificable.

Dos variables existen solo para las pruebas de `tests/kit-run/run.mjs`, como `KIT_RUN_TOPE_MS`: `KIT_RUN_PEGADO_ARRANQUE_MS` (periodo sin evaluar, 5 min por defecto) y `KIT_RUN_PEGADO_MIN_REP_MS` (mínimo de tiempo sin avance para repetidos y sondeos, 5 min por defecto). Permiten que D2 y D4 corran en segundos.

Calibración: los umbrales son los predeterminados de planeación y no hay mediciones reales de corridas que los respalden todavía. Antes de usar `cortar` por defecto conviene revisar `runs.jsonl` de varias corridas y ver cuántos `pegado` se marcaron sobre trabajo real.

## Registro de intentos

Cada intento agrega una línea a `changes/<nombre>/runs.jsonl`. Dos campos describen la puerta:

- `puerta`: `pasa`, `falla`, `no_verificable`, o `null` si la puerta no llegó a correr.
- `puerta_ms`: duración de la puerta en milisegundos.
- `puerta_a`: evidencia por A# de la puerta (R02): lista de `{id, estado, comando, exit, cola, huella}` con la cola de hasta 40 líneas y la huella del árbol; null si el plan no tiene criterios A# o la puerta no corrió. `kit-check --json` entrega las filas a `kit run`, que las guarda aquí.
- Tras `DONE` en `kit-escalera`, la salida corre la puerta: si pasa, la línea registra `resultado: "puerta"` y el plan no se cierra; si falla, la línea queda `devuelto` con `puerta_a` y el comando y exit del A# en rojo.
- `clase`: la clase de la falla (`infra`, `entorno`, `plan`, `decision` o `tarea`); null si el intento no falló.
- `senal`: la señal concreta que llevó a esa clase (p. ej. `thrashing` para el builder que muere por autocompactación, `puerta` o `RETURNED` para una falla de tarea); null si el intento no falló.
- `paso`: el paso de la escalera en que corrió el intento (0 al empezar, 1 a 4 en los relanzamientos).
- `resuelto_por`: el paso que cerró el tramo; `kit run` lo escribe en su línea DONE y, en el flujo por subagente, `--resuelto` lo escribe. Null mientras no cierre.
- `builder_modelo`: el modelo con que corrió el builder.
- `herramienta` y `comando`: la herramienta (`codex`, `claude` o `pi`) y el ejecutable con sus argumentos. El prompt no va; los valores tras `--api-key`, `--token` o `--password` y los `NOMBRE=valor` secretos salen como `***` (D-10).
- `builder_log` y `builder_cola`: la ruta de la bitácora del builder y los últimos 1500 caracteres de su salida (ver «Bitácora y retorno INVALIDO»).

Un relanzamiento causado por la puerta deja `motivo_relanzamiento: "puerta"`. El registro solo mide; no cambia la decisión. `node scripts/runs-report.mjs` agrega estos campos junto con los demás.

## Resultado

La primera línea informa `DONE` si la puerta pasa y el revisor aprueba; el plan queda en estado `done`.

Si el ciclo no puede terminar, informa `PAUSED`; el plan queda en estado `partial`. Un builder que sale con 0 sin retorno válido informa `INVALIDO` (ver «Bitácora y retorno INVALIDO»), también con estado `partial`. El proceso devuelve código 0 para `done`, 1 para `partial` o `INVALIDO`, y 2 si el uso es incorrecto, el plan no está aprobado o falta una de las herramientas de la puerta.

## Esperar el término del builder

`kit-await` observa el registro sin controlar el proceso. Captura una marca epoch en milisegundos (`Date.now()`) antes de lanzar el builder y conserva ese valor para todas las esperas del mismo lanzamiento:

```bash
node scripts/kit-await.mjs changes/mi-cambio/plan.md --desde <epoch-ms> --tramo 1 --hasta 570 --raiz <proyecto>
```

Omite `--tramo` para tomar el tramo del plan; sin tramo declarado se correlaciona con `null`. Captura `desde` antes del lanzamiento y pásalo al esperar; si omites `--desde`, el comando captura la hora actual al iniciarse. Hay una sola corrida activa por plan. La selección exige ruta normalizada, tramo y fecha de término estrictamente posterior a `--desde`; más de un término coincidente devuelve INVALIDO. Consulta cada 5 segundos y espera 570 segundos por defecto. `--hasta` y `--limite` aceptan el límite en segundos. Ajusta también el timeout de la herramienta que ejecuta la espera; un límite mayor en el script no modifica el de la herramienta.

| Resultado | Salida | Acción |
|---|---|---|
| DONE | 0 | Revisar la entrega |
| PAUSED, INVALIDO, INTERRUMPIDO | 1 | Leer el resultado y resolver la causa |
| Uso incorrecto | 2 | Corregir los argumentos |
| EN_CURSO | 3 | Repetir la espera con la misma marca |
| PEGADO | 4 | Revisar la señal de progreso |

Solo EN_CURSO permite repetir automáticamente la espera. PEGADO reutiliza el detector de progreso y no interrumpe procesos. Ausencia de registro, falta de progreso o vencimiento de la espera no demuestran una interrupción: sin observación suficiente, el resultado sigue siendo EN_CURSO.

### Instalación por herramienta

En Codex se conserva `kit run` como ruta predeterminada; este escribe `terminacion` únicamente en el intento final, después de la puerta y la revisión. Si se elige un builder subagente de Codex, se usa la marca previa al lanzamiento y `kit-await` igual que con Claude Code.

Para Claude Code, instala y comprueba el hook de término en el proyecto antes de lanzar un builder subagente; captura una marca `desde` antes del lanzamiento y usa `kit-await` después:

```bash
bash adapters/claude-code/install-subagent-stop-hook.sh instalar <proyecto>
bash adapters/claude-code/install-subagent-stop-hook.sh comprobar <proyecto>
```

`quitar` retira solo su entrada y conserva los ajustes ajenos. El hook atiende a `builder` y solo registra si la transcripción trae la marca `FLUCASTR-LAUNCH` del lanzamiento (plan, tramo y `desde`); la tarea del builder la incluye como en Pi, y sin marca el hook no escribe ni bloquea, y avisa por stderr. El informe sale del último `SubagentHandback` posterior a la marca; si no hay entrega, del texto final. Un retorno válido que nombra el plan y el tramo lanzados (ruta absoluta o relativa dentro del proyecto) se registra; uno de otro plan o de otro tramo sale INVALIDO. Una entrega por `SubagentHandback` no pide corrección: si es inválida, registra INVALIDO. Un texto final inválido pide corrección con salida 2 y, si se repite con `stop_hook_active`, registra INVALIDO; si quedan procesos propios en segundo plano, no bloquea ni registra. Un texto vacío sin entrega no registra nada.

Cada lanzamiento deja un único término: el registro lleva `lanzamiento: <desde>` y una segunda parada del mismo lanzamiento no escribe otro. Una espera de `kit-await` no registra nada. SubagentStop no demuestra por sí solo una muerte abrupta sin retorno observable.

`install.sh --project` instala ese hook solo en el proyecto indicado, y lo registra como `hook-termino`; `uninstall.sh` lo retira sin tocar los ajustes ajenos. Si la instalación del hook falla, avisa y sigue.

Modos y tope del builder en Claude Code (no verificado: sin lanzamientos reales; revisión manual en `changes/done/P08a-adapters-claude-code/evidencia-real.md`):

- Predeterminado: el builder se lanza como subagente sin variables de entorno. El kit no fija `CLAUDE_CODE_FORK_SUBAGENT`.
- Alternativa: en `.claude/settings.local.json` del proyecto, `"env": { "CLAUDE_CODE_FORK_SUBAGENT": "0" }`. La documentación oficial dice que apaga el modo fork para que Claude espere al subagente; no dice que fuerce primer plano. El kit no la instala; si el predeterminado no continúa solo, se agrega en otro cambio.
- Tope: el builder de Claude lleva `maxTurns: 150`; al alcanzarlo, la salida sale marcada como parcial. No consta si eso dispara SubagentStop: si no lo dispara, la espera queda en EN_CURSO.
- `timeoutMs` (60 min) sigue solo en Pi; el agente de Claude no lo recibe.
- Referencias oficiales: https://code.claude.com/docs/en/sub-agents y https://code.claude.com/docs/en/env-vars.

En Pi, el instalador de agentes (`adapters/pi/install-agent.sh`) añade la extensión de término al perfil builder generado; el manifiesto existente permite retirarla junto al agente. Incluye como línea propia en la tarea:

```text
FLUCASTR-LAUNCH: plan=changes/mi-cambio/plan.md; segment=1; desde=<epoch-ms>
```

Con `tickets/` junto al plan (R05), el builder recibe `Execute ticket <ruta>` sin la ruta del plan. `kit run` hace lo mismo: sin `tickets/` el prompt no cambia; con `tickets/` sin el ticket del tramo sale con 2. El sello cubre `tickets/ticket-*.md`, no la evidencia ni las notas del builder. Los tickets solo corren con `kit run` (D-01): el marcador `ticket=` de subagentes no es soportado.

La extensión observa `agent_before_settle` para validar el retorno contra el marcador: si es inválido o corresponde a otro plan/tramo, solicita una única corrección con `continue: true`; tras ella, `agent_settled` registra `INVALIDO` si persiste el defecto. Un retorno válido se registra normalmente, e `INTERRUMPIDO` solo al observar `agent_settled.aborted`. La medición real A3 en Pi 1.5.2 confirmó la carga y el retorno en dos builders mediante subagent nativo; las correlaciones y límites están en `changes/P08c-adapters-pi/sonda.md`. No se verificó una continuación correctiva real ni se generaliza a otras versiones/configuraciones. Las pruebas del adaptador incluyen proveedor faux para control local, no sustituyen esa evidencia real.

### Compatibilidad del registro

Cada intento conserva sus campos históricos y `fecha` como inicio. Solo el final añade `terminacion.fecha` (fecha UTC de escritura) y `terminacion.resultado`; los detalles opcionales incluyen `hecho`, `motivo`, `siguiente` y `no_intentado`. En un DONE puede conservarse `hecho`, por ejemplo `1/1`. Los consumidores anteriores pueden ignorar `terminacion`. Los registros históricos sin ese objeto siguen siendo legibles, pero no acreditan un término para `kit-await`.

El procedimiento de revisión manual y sus diez lanzamientos pendientes están en `changes/P01-runtime-lanzamiento/evidencia-real.md`.
