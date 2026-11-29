# Sonda: `agent_before_settle` en un builder Pi real

## Estado

**Medición A3 positiva en dos builders reales; continuación automática aún no verificada.** Pi-subagents 1.5.2 descubrió el perfil de proyecto `.pi/agents/builder.md`, que replicaba el instalado y agregaba únicamente la extensión de medición. No se requirieron variables nuevas del proceso padre, no se cambió el perfil global ni Claude/Codex. La evidencia acredita carga y `agent_before_settle` en esos dos hijos/configuración; no verifica una continuación correctiva real ni cobertura general de instalaciones, proveedores o versiones.

El perfil temporal `.pi/agents/builder.md` se creó solo tras confirmar que no existía. Su cuerpo y frontmatter copiaban `/home/franco/.pi/agent/agents/builder.md`; la única diferencia intencional eran las rutas en `extensions` para la sonda. La comparación antes de retirarlo confirmó igualdad de frontmatter/cuerpo ignorando esa lista y mantuvo `skills: execute-plan`, `inheritProjectContext: true`, `timeoutMs: 3600000`, `thinking: high`, `model: openai/gpt-6-luna` y la extensión de término. Tras confirmar esa propiedad se retiró el perfil temporal y el directorio `.pi/agents`; no se hallaron perfiles ajenos ni log temporal.

La extensión se carga directamente en la sesión del hijo builder. Genera eventos con `sessionId`, detecta el token en el mensaje assistant final y registra solo resúmenes, nunca transcripción. Por defecto escribe `changes/P08c-adapters-pi/sonda-events.jsonl`; no exige variables de entorno. La extensión conserva `FLUCASTR_PI_PROBE_LOG` solo como override opcional de destino, no requerido. No se ejecutó el tool `subagent` en esta preparación ni se considera comprobada una sesión real.

## Protocolo para el planner (control externo)

1. Confirmar que el perfil no es un archivo preexistente de la persona y que el checkout es el esperado. La sonda instaló `.pi/agents/builder.md` solo porque la ruta estaba ausente. Si el planner había reemplazado/editado esa ruta, no borrarla ni sobrescribirla; guardar cualquier evidencia pendiente y detenerse.
2. En la sesión Pi del planner ya abierta, ejecutar `/reload` para que pi-subagents vuelva a descubrir perfiles de proyecto, sin reiniciar ni cambiar el entorno del proceso padre. Si el comando no está disponible/no logra refrescar agentes, clasificar inconcluyente. Antes de lanzar, confirmar que `builder` resuelve al perfil de proyecto y que el frontmatter mantiene las propiedades comparadas arriba, especialmente `timeoutMs` y `skills`.
3. Desde esa misma sesión, lanzar con el tool nativo `subagent` un builder `agent: "builder"`, `cwd` en la raíz del repo y sin override de `timeoutMs`, `skills`, ni runner/modelo. Pi-subagents debe devolver un identificador de run/hijo; anótalo. Pedir una frase inocua que incluya un token único con formato `P08C-A3-<UUID-MAYUSCULA>`, y la frase `P08C builder completed`. No usar un hijo anidado, un Pi directo con rol en prompt ni proveedor faux. El perfil añade la sonda al hijo real sin modificar el timeout ni las skills.
4. Esperar el estado terminal y retorno del tool. En el mismo run correlacionar el run id devuelto, `sessionId` del evento `extension-loaded`, eventos del hijo y token retornado. El log puede contener corridas anteriores; filtrar por `sessionId` y token, nunca atribuir líneas sin esa correlación. Confirmar que el resultado del tool contiene el token. No copiar la transcripción completa al log.
5. Lanzar un control positivo separado con otro token único en el mismo formato, también mediante el mismo tool y builder; confirmar sesión `extension-loaded`, salida del tool y señal `agent_before_settle` con el token. Si el retorno del tool no expone identidad atribuible o falla el control, clasificar inconcluyente.
6. Al acabar la medición, revisar las líneas correlacionadas y completar abajo el registro. Retirar el perfil temporal con `rm .pi/agents/builder.md` **solo si** sigue siendo el archivo temporal creado aquí y la persona/planner no lo ha cambiado. Luego, si `.pi/agents/` está vacío y fue creado para esta sonda, retirarlo con `rmdir .pi/agents` (no usar `rm -r`); preservar cualquier otro archivo. El log `sonda-events.jsonl` es salida efímera local: tras registrar evidencia resumida, borrarlo si sigue siendo el log de esta prueba; no se versiona ni se conserva transcripción. Si no puede determinarse la propiedad del archivo, no retirarlo y dejarlo reportado para decisión humana.
7. Clasificar como inconcluyente fallo de refresco/carga, hijo no iniciado, runner remoto/no Pi, aborto/timeout, retorno ausente/desconocido, control positivo fallido o correlación incompleta. No inferir interrupción de timeout ni compatibilidad/incompatibilidad. Medición positiva requiere el mismo token en retorno del tool y último assistant de `agent_before_settle`; negativa concluyente requiere además carga y control positivo válidos y retorno conocido en ejecución normal.

## Registro de medición — planner

Resultado positivo en Pi 1.5.2 el 2026-11-29, en dos builders reales lanzados por el planner mediante `subagent` con retorno PAUSED visible. Run `21b7683f-37ee-4cc9-bdc0-cabc82867ba3`, sesión `01a2276e-12fe-7040-a929-36ebf8380a08`: se registró `extension-loaded`, `agent_before_settle` con token `P08C-A3-40FEA86B-1998-4F07-A0A7-D41328A93302`, y `agent_settled` sin aborto; el retorno PAUSED visible contenía el mismo token. Control independiente run `78f4e816-a182-4ec4-9ee6-63d4c9f04362`, sesión `01a2276e-ec3d-7692-8f89-da7335ab74d8`: los mismos eventos y token `P08C-A3-0AA7D0C8-9B49-4FEA-A80B-4D279781AC10` coincidente con el retorno visible. El planner corroboró las correlaciones. Ambos conservaron configuración del builder, incluido `timeoutMs`.

Límite: son dos positivos bajo Pi 1.5.2 y un perfil de proyecto temporal representativo, no verificación de instalaciones arbitrarias ni de `continue: true` con corrección. `kit-await` devolvió INVALIDO mientras los retornos visibles eran PAUSED; los intentos visibles en `runs.jsonl` guardan INVALIDO con `retorno de builder no cumple el contrato`. No se inspeccionó ni cambió `kit-await` fuera del Scope y no se aisló la causa del desacuerdo. Perfil y directorio temporal retirados tras comparar con el perfil global; no se encontró log temporal que borrar.

## Plantilla de medición

- Fecha UTC / entorno:
- Versión Pi y ruta del ejecutable:
- Proveedor y modelo (sin credenciales):
- Perfil de proyecto resuelto / confirmación de `/reload`:
- Frontmatter preservado (`timeoutMs`, `skills`, `inheritProjectContext`, modelo y thinking):
- Run id devuelto / sessionId de hijo / estado terminal:
- Confirmación `extension-loaded` en log del hijo:
- Token único (puede omitirse en informes externos; conservar correlación local):
- Retorno final del tool contiene token (sí/no):
- Eventos observados (`agent_before_settle`, `agent_end`, `agent_settled`):
- `matchingProbeToken` en `agent_before_settle` y `agent_end`:
- Control positivo (resultado y correlación):
- Clasificación (positiva / negativa concluyente / inconcluyente):
- Retirada de perfil y log temporal:
- Límites y evidencia revisada por el planner:

## API real y señales

Pi 1.5.2 local documenta la extensión `.pi/agents/` del proyecto y el orden de precedencia; la documentación local de pi-subagents confirma descubrimiento de agentes en el directorio estándar y prioridad de agente de proyecto sobre usuario. La sonda escucha `agent_before_settle`, `agent_end` y `agent_settled` del propio builder. `agent_before_settle` no contiene la respuesta como `event.message`; `event.entries` son propuestas de frontera, no el retorno. La sonda busca el token `P08C-A3-...` en el último mensaje assistant de `event.context.contextMessages`; `agent_end.messages` es señal complementaria. El planner coteja ambos con retorno externo del tool `subagent` y run id. La API/configuración instalada no demuestra resultado real de sesión.

## Clasificación y límites

- **Positiva:** hijo Pi builder instrumentado, carga confirmada, ejecución normal, control positivo válido; el planner confirmó en dos sesiones que el último assistant en `agent_before_settle` contiene el token del mismo retorno final PAUSED devuelto por el tool `subagent`.
- **Negativa concluyente:** extensión cargada en hijo, builder termina normalmente con retorno final conocido, control positivo detecta el marcador, captura completa, y el assistant/contexto de `agent_before_settle` no contiene el token aunque el resultado del tool sí lo contiene.
- **Inconcluyente:** fallo de carga/refresco, hijo no iniciado, runner remoto/no Pi, aborto/timeout, retorno ausente/desconocido, control positivo fallido o correlación incompleta; detenerse conforme a D-02.
- La sonda registra conteos, sessionId y token detectado, no texto de conversación. El control demuestra observación para una sola sesión/configuración, no todos los proveedores/versiones/escenarios. La sesión no cubre abortos ni runners no Pi locales.
- A3 quedó positivo con dos correlaciones revisadas por el planner. Esto no demuestra que una continuación solicitada se ejecute correctamente, ni los resultados de aborto, proveedor distinto, runner remoto, otras versiones o instalaciones sin el perfil temporal. La compuerta pide una sola corrección usando `continue: true`; la continuación real sigue pendiente de una validación aparte.
