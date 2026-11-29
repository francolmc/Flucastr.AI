# Evidencia — P08b, segmentos 1 y 2

## Comparación de rutas y contrato

- Agentes Codex personales: el instalador escribe en `$CODEX_DIR/agents/`; con `CODEX_HOME` sin definir, `$CODEX_DIR` es `$HOME/.codex`. La documentación oficial confirma `~/.codex/agents/` como ruta personal y `.codex/agents/` como ruta del proyecto: https://learn.chatgpt.com/docs/agent-configuration/subagents
- Skills personales: el instalador escribe en `$HOME/.agents/skills/`. La documentación oficial confirma `~/.agents/skills/` para todos los proyectos y `.agents/skills/` para el proyecto: https://developers.openai.com/api/reference/cli
- La documentación de subagentes exige `name`, `description` y `developer_instructions` en cada TOML independiente; los tres campos se comprobaron en la instalación temporal documentada abajo.

## Comprobación de instalación

La verificación del repositorio ejecutó la instalación en HOME temporal. Confirmó los agentes builder y planner bajo `~/.codex/agents/`, las skills bajo `~/.agents/skills/` idénticas a sus fuentes y los campos `name`, `description` y `developer_instructions` en los TOML. También pasó `codex execpolicy`; la salida no indicó omisión.

La comparación anterior documenta las rutas personales y de proyecto que indican las fuentes oficiales enlazadas. `CODEX_HOME` alternativo sigue fuera de lo comprobado oficialmente. A2 y A3 pertenecen al tramo 2 y no se ejecutaron en este tramo.

## Procedimiento para cinco corridas Codex (A3)

Para cada corrida independiente, usar un plan mínimo aprobado y aislado que declare `segment: 2`, `repos: [.]`, un solo paso con comprobación reproducible y su comando de verificación. Capturar una fecha nueva justo antes de lanzar el subagente con `node -p 'Date.now()'`. Registrar el retorno de la primera línea solo después de revisar los cambios:

```sh
node scripts/kit-termino-codex.mjs changes/<prueba>/plan.md --retorno 'DONE: plan=changes/<prueba>/plan.md; segment=2; verify=pasa' --revision APPROVED
node scripts/kit-await.mjs changes/<prueba>/plan.md --desde <fecha-capturada> --tramo 2
```

Por corrida, conservar versión de Codex (`codex --version`), fecha UTC, plan usado, confirmación de que se seleccionó el rol builder, retorno textual, decisión de revisión, salida y código de `kit-await`, y ruta a su `runs.jsonl`. No registrar interrupción por timeout. Las cinco corridas reales quedan pendientes; esta sesión no las ejecutó.

## Cinco lanzamientos reales desde el planner — 2026-11-29 UTC

Entorno: `codex-cli 0.172.0` (versión instalada; no se verificó que sea la versión del servicio de esta sesión). Se lanzó en cada caso un subagente real con `agent_type=builder`, nombre independiente y plan mínimo aprobado en `prueba-real-N/plan.md`, tramo 1. La superficie de esta sesión ofrece el rol `builder`; no se pudo demostrar por comando que corresponda al TOML instalado por el kit. Por tanto, la selección efectiva del agente instalado sigue **no verificada**.

| Corrida | Inicio epoch ms | Retorno observado | Revisión del planner | `kit-await` | Registro |
|---|---:|---|---|---|---|
| 1 | 1795913206925 | PAUSED, access: cambios ajenos al plan | PAUSED | PAUSED, exit 1, retorno igual | `prueba-real-1/runs.jsonl` |
| 2 | 1795913259794 | DONE, verify=pasa | APPROVED: archivo y texto comprobados con `test`, exit 0 | DONE, exit 0, retorno igual | `prueba-real-2/runs.jsonl` |
| 3 | 1795913355778 | PAUSED, access: checkout compartido | PAUSED | PAUSED, exit 1, retorno igual | `prueba-real-3/runs.jsonl` |
| 4 | 1795913405531 | PAUSED, access: cambios de producto fuera de la carpeta | PAUSED | PAUSED, exit 1, retorno igual | `prueba-real-4/runs.jsonl` |
| 5 | 1795913438293 | PAUSED, access: cambios del cambio padre | PAUSED | PAUSED, exit 1, retorno igual | `prueba-real-5/runs.jsonl` |

Cada `runs.jsonl` guarda fecha UTC y retorno observado; los archivos están en la carpeta de cada prueba y pueden estar ignorados por Git. Se ejecutó `node scripts/kit-termino-codex.mjs` con la primera línea recibida y después `node scripts/kit-await.mjs <plan> --desde <inicio> --tramo 1 --hasta 1`. No se inventó aprobación de los cuatro intentos pausados. El objetivo de cinco corridas exitosas y la carga real del TOML instalado no quedaron demostrados.

## Cinco lanzamientos mediante Codex CLI — 2026-11-29 UTC

`codex-cli 0.172.0`; el TOML personal `~/.codex/agents/builder.toml` existía y declaraba `name = "builder"` y `model = "gpt-6-luna"`. Se abrió `codex exec --json -s workspace-write` y se pidió lanzar el agente personalizado `builder`, sin sustituirlo ni copiar instrucciones. El planner de cada sesión informó que la herramienta aceptó `builder`. El flujo JSON visible no identificó la procedencia del TOML ni emitió el evento de lanzamiento con identidad verificable: **la carga efectiva de ese archivo sigue sin verificar**.

| Prueba | Hilo Codex | Retorno del subagente comunicado por el planner | Revisión | `kit-await` |
|---|---|---|---|---|
| 6 | `01a224cd-5ed5-7341-b9e5-1730f2e029cb` | `DONE: plan=changes/P08b-adapters-codex/prueba-real-6/plan.md; segment=1; verify=pasa` | APPROVED: existe `resultado.md` con `Corrida 6 completada` | DONE, exit 0 |
| 7 | `01a224cf-0edd-7f62-a22f-a3606b46d49a` | PAUSED scope: `type: docs` ve cambios de código preexistentes | PAUSED | PAUSED, exit 1, línea idéntica |
| 8 | el mismo hilo, siguiente subagente | PAUSED scope: `type: docs` ve cambios de código preexistentes | PAUSED | PAUSED, exit 1, línea idéntica |
| 9 | el mismo hilo, siguiente subagente | PAUSED scope: `type: docs` ve cambios de código preexistentes | PAUSED | PAUSED, exit 1, línea idéntica |
| 10 | el mismo hilo, siguiente subagente | PAUSED scope: `type: docs` ve cambios de código preexistentes | PAUSED | PAUSED, exit 1, línea idéntica |

Cada plan de prueba está en `prueba-real-N/plan.md`; el retorno completo y la fecha UTC figuran en su `runs.jsonl` (ignorado por Git). El registro se realizó con `kit-termino-codex.mjs`, seguido de `kit-await`. Para la prueba 6 se capturó `--desde 1795913763379` antes de lanzar. Para las pruebas 7–10 se usó `--desde 1795913873303`, anterior al inicio de la sesión común: no se capturaron fechas individuales de lanzamiento, por lo que ese requisito queda **no verificado**. No se afirma que cuatro pausas sean éxitos ni que estas corridas cierren A3.

Retornos PAUSED completos comunicados por Codex y registrados:

- 7 (2026-11-29T01:03:23.073Z): `PAUSED: plan=changes/P08b-adapters-codex/prueba-real-7/plan.md; segment=1; motivo=scope; hecho=1/1; siguiente=Confirmar que git diff --name-only main cumple el límite documental; no_intentado=El diff actual contiene cambios de código preexistentes fuera de *.md o docs/`
- 8 (2026-11-29T01:03:23.139Z): `PAUSED: plan=changes/P08b-adapters-codex/prueba-real-8/plan.md; segment=1; motivo=scope; hecho=1/1; siguiente=Repetir el control documental `git diff --name-only main`; no_intentado=Completar el control `type: docs` mientras el diff contra `main` incluye archivos de código`
- 9 (2026-11-29T01:03:23.202Z): `PAUSED: plan=changes/P08b-adapters-codex/prueba-real-9/plan.md; segment=1; motivo=scope; hecho=1/1; siguiente=Repetir el control documental `git diff --name-only main`; no_intentado=Completar el control `type: docs` mientras el diff contra `main` incluye archivos de código`
- 10 (2026-11-29T01:03:23.261Z): `PAUSED: plan=changes/P08b-adapters-codex/prueba-real-10/plan.md; segment=1; motivo=scope; hecho=1/1; siguiente=Repetir el control `git diff --name-only main`; no_intentado=Completar el control `type: docs` mientras el diff incluye un archivo de código`

## Cinco corridas corregidas — 2026-11-29 UTC

Se ejecutaron cinco sesiones `codex exec --json -s workspace-write` independientes; en cada una el planner recibió la instrucción de lanzar el subagente `builder`, esperar y devolver su primera línea. Los planes son de tipo `code`, autorizan los cambios preexistentes del trabajo principal y limitan su edición al resultado de cada prueba. Cada resultado se comprobó en disco antes de registrar `APPROVED`; `kit-await` se ejecutó con el instante capturado antes de cada sesión y devolvió exactamente la primera línea DONE, salida 0.

| Corrida | Inicio epoch ms | Hilo Codex | Retorno y espera | Revisión |
|---|---:|---|---|---|
| 11 | 1795951076649 | `01a22706-bb5d-7d82-851b-9aac8ea75203` | DONE; await DONE, exit 0 | `resultado.md`: `Corrida 11 completada` |
| 12 | 1795951158990 | `01a22707-ff44-7a23-8685-b74e9228a91d` | DONE; await DONE, exit 0 | `resultado.md`: `Corrida 12 completada` |
| 13 | 1795951241502 | `01a22709-29c0-7cb1-8858-9bc72fce8f55` | DONE; await DONE, exit 0 | `resultado.md`: `Corrida 13 completada` |
| 14 | 1795951305404 | `01a2270a-235e-7870-a64d-8e554c873237` | DONE; await DONE, exit 0 | `resultado.md`: `Corrida 14 completada` |
| 15 | 1795951382691 | `01a2270b-5144-75f1-abd9-a8634015a766` | DONE; await DONE, exit 0 | `resultado.md`: `Corrida 15 completada` |

Cada retorno tiene la forma `DONE: plan=changes/P08b-adapters-codex/prueba-real-N/plan.md; segment=1; verify=pasa`. Los planes, resultados y registros están en `prueba-real-N/`; `runs.jsonl` está ignorado por Git. En 11 y 12 el planner indicó expresamente que seleccionó `builder`; en 13–15 el prompt exigió ese rol y el planner devolvió el DONE solicitado, pero la salida guardada no conserva confirmación separada del rol: ese detalle queda **no verificado**. El origen exacto del TOML cargado tampoco es observable en la salida JSON capturada.

### Confirmación de selección del subagente

La inspección posterior de los registros `~/.codex/sessions/2026/11/29/rollout-*<hilo>.jsonl` encontró en cada hilo una llamada `spawn_agent` con `agent_type=builder`:

| Corrida | Hora UTC de spawn | task_name |
|---|---|---|
| 11 | 2026-11-29T11:18:08.574Z | `builder` |
| 12 | 2026-11-29T11:19:35.352Z | `builder` |
| 13 | 2026-11-29T11:20:52.401Z | `builder_segment_1` |
| 14 | 2026-11-29T11:21:56.635Z | `builder_prueba_real_14` |
| 15 | 2026-11-29T11:23:12.991Z | `builder` |

Esto verifica la selección efectiva del rol en las cinco corridas y corrige la salvedad anterior sobre 13–15. `~/.codex/agents/builder.toml` declaraba el mismo nombre; inferimos que es el agente instalado, pero el evento no registra la ruta del TOML y esa procedencia sigue no verificada.

### Referencias por corrida (A3)

Versión de cliente de las sesiones: `codex-cli 0.172.0`; fecha de ejecución: 2026-11-29 UTC. Cada fila corresponde a una sesión Codex independiente. La referencia de sesión contiene el evento `spawn_agent` con `agent_type=builder`; su `task_name` está en la tabla anterior. La llamada confirma el rol seleccionado, aunque no la ruta del TOML que cargó Codex.

| Corrida | Inicio epoch ms | Plan mínimo aprobado | Sesión y evento de selección | Retorno comunicado; revisión | Registro `kit-await` |
|---|---:|---|---|---|---|
| 11 | `1795951076649` | `prueba-real-11/plan.md` | `~/.codex/sessions/2026/11/29/rollout-2026-11-29T08-18-02-01a22706-bb5d-7d82-851b-9aac8ea75203.jsonl` (`spawn_agent`, `builder`) | `DONE: plan=changes/P08b-adapters-codex/prueba-real-11/plan.md; segment=1; verify=pasa`; APPROVED tras comprobar `resultado.md` | `prueba-real-11/runs.jsonl`: DONE; `kit-await` devolvió esa línea, exit 0 |
| 12 | `1795951158990` | `prueba-real-12/plan.md` | `~/.codex/sessions/2026/11/29/rollout-2026-11-29T08-19-25-01a22707-ff44-7a23-8685-b74e9228a91d.jsonl` (`spawn_agent`, `builder`) | `DONE: plan=changes/P08b-adapters-codex/prueba-real-12/plan.md; segment=1; verify=pasa`; APPROVED tras comprobar `resultado.md` | `prueba-real-12/runs.jsonl`: DONE; `kit-await` devolvió esa línea, exit 0 |
| 13 | `1795951241502` | `prueba-real-13/plan.md` | `~/.codex/sessions/2026/11/29/rollout-2026-11-29T08-20-41-01a22709-29c0-7cb1-8858-9bc72fce8f55.jsonl` (`spawn_agent`, `builder_segment_1`) | `DONE: plan=changes/P08b-adapters-codex/prueba-real-13/plan.md; segment=1; verify=pasa`; APPROVED tras comprobar `resultado.md` | `prueba-real-13/runs.jsonl`: DONE; `kit-await` devolvió esa línea, exit 0 |
| 14 | `1795951305404` | `prueba-real-14/plan.md` | `~/.codex/sessions/2026/11/29/rollout-2026-11-29T08-21-45-01a2270a-235e-7870-a64d-8e554c873237.jsonl` (`spawn_agent`, `builder_prueba_real_14`) | `DONE: plan=changes/P08b-adapters-codex/prueba-real-14/plan.md; segment=1; verify=pasa`; APPROVED tras comprobar `resultado.md` | `prueba-real-14/runs.jsonl`: DONE; `kit-await` devolvió esa línea, exit 0 |
| 15 | `1795951382691` | `prueba-real-15/plan.md` | `~/.codex/sessions/2026/11/29/rollout-2026-11-29T08-23-02-01a2270b-5144-75f1-abd9-a8634015a766.jsonl` (`spawn_agent`, `builder`) | `DONE: plan=changes/P08b-adapters-codex/prueba-real-15/plan.md; segment=1; verify=pasa`; APPROVED tras comprobar `resultado.md` | `prueba-real-15/runs.jsonl`: DONE; `kit-await` devolvió esa línea, exit 0 |

Los archivos de planes, resultados y `runs.jsonl` de las cinco filas están bajo `changes/P08b-adapters-codex/`. Cada plan limita el cambio a su `resultado.md`; los cinco resultados se comprobaron contra el texto exacto previsto. Las fechas terminales UTC y los resultados DONE están guardados en sus respectivos `runs.jsonl`. Esta evidencia demuestra las cinco corridas y la selección del rol `builder`; no demuestra que el proceso cargara específicamente `~/.codex/agents/builder.toml`.

Las cinco rutas de sesión anteriores se cotejaron contra los nombres devueltos por `rg --files /home/franco/.codex/sessions/2026/11/29 -g '*<hilo>*'`. Las cinco existen y cada archivo contiene el evento `spawn_agent` con `agent_type=builder`.
