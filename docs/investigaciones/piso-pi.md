# Piso de contexto en Pi

Hay dos mediciones distintas. El **piso de arranque aproximado** es la entrada de la primera llamada de una sesión nueva con un mensaje mínimo. El **piso tras compactar** es la entrada de la primera llamada después de compactar una sesión con trabajo: es este último el comparable con el piso usado por la regla de ventanas. No se puede sustituir uno por otro.

## Medición de arranque

Medido el 2026-12-04 en este repositorio con Pi 1.8.0, configuración y herramientas normales, sesión nueva por agente. Se usaron las instrucciones generadas por `node scripts/resolver.mjs cuerpo core/agents/<agente>.md`, modelo y esfuerzo de `node scripts/resolver.mjs modelo-esfuerzo <agente> pi`, y el mensaje «Responde con una sola palabra. No uses herramientas.». No hubo llamadas de herramientas. Se ejecutó `pi --mode json --print --session-dir <temporal> --model <modelo:esfuerzo> --append-system-prompt <instrucciones> <mensaje>`; se leyeron únicamente los contadores del primer `message_end` del asistente y se eliminó la sesión temporal.

| Agente | Modelo y esfuerzo | input | cacheRead | cacheWrite | piso de arranque aproximado |
| --- | --- | ---: | ---: | ---: | ---: |
| planner | `openai/gpt-6.1-terra:medium` | 6833 | 0 | 0 | 6833 |
| builder | `openai/gpt-6-luna:high` | 5616 | 0 | 0 | 5616 |

El número es `input + cacheRead + cacheWrite` reportado por el proveedor para esa primera respuesta, no el acumulado de la sesión; no incluye los tokens de salida. Incluye el mensaje mínimo, las instrucciones, contexto y definiciones de herramientas que Pi envió en esa llamada y la contabilización del proveedor. No incluye tareas posteriores, resultados de herramientas ni el resumen o mensajes retenidos tras compactar. Modelo, proyecto, recursos instalados, herramientas, caché y proveedor pueden cambiarlo; no es un conteo aislado de las instrucciones fijas. No se leyó ni imprimió la conversación.

Para repetirlo interactivamente desde la raíz del proyecto, usa `pi-planner` y `pi-builder` en **sesiones nuevas separadas**, con las mismas opciones y recursos instalados. En cada una envía exactamente el mensaje mínimo anterior; cuando responda, ejecuta en Pi:

```text
! scripts/kit piso --herramienta pi
```

El comando lee los contadores de la primera respuesta de `PI_SESSION_FILE` y muestra siempre `piso de arranque aproximado: N`; no imprime el contenido. Si falta la sesión persistida, la primera respuesta o un uso válido, falla: no interpretes el error o un cero como medición. Las sesiones `--no-session` no tienen ese archivo. Registrar fecha, versión (`pi --version`), modelo, esfuerzo, proyecto, mensaje, herramientas y valores; repetir en un entorno comparable. No compartir el JSONL: puede contener datos sensibles.

## Procedimiento para el piso tras compactar (pendiente; no ejecutado aquí)

1. En una sesión nueva y persistida de `pi-planner`, realizar trabajo real representativo, con la configuración y herramientas habituales. Registrar versión de Pi, proveedor, modelo/esfuerzo, proyecto y revisión, recursos y herramientas activos, fecha y descripción general del trabajo, sin guardar secretos. Una sola sesión lineal sin `/tree` facilita identificar la compactación.
2. En esa sesión ejecutar `/compact` y comprobar que termina correctamente. Se necesita proveedor disponible y contexto suficiente; si falla o no compacta, no registrar un valor. La compactación consume cuota y puede retener mensajes además del resumen.
3. Enviar una continuación breve y leer la **primera respuesta del asistente posterior** a la compactación. La entrada de esa llamada incluye el contexto reconstruido y el mensaje de continuación; calcular `input + cacheRead + cacheWrite` de su `usage`, excluyendo `output`. No usar el comando `scripts/kit piso`: siempre lee la primera respuesta de la sesión, no la posterior a compactar. `get_session_stats` devuelve uso de contexto estimado y puede ser `null` inmediatamente después de compactar; no es el contador exacto de entrada de esa primera llamada.
4. En una sesión lineal, después de la respuesta, el siguiente comando de Pi lee solo los contadores de la primera respuesta posterior a la última entrada `compaction`, sin mostrar el JSONL. Si hubo una segunda compactación, error, datos inválidos o se cambió de rama de sesión, repetir la medición y documentarlo:

```text
! node -e 'try { const fs=require("fs"); const a=fs.readFileSync(process.env.PI_SESSION_FILE,"utf8").trim().split("\n").map(JSON.parse); const i=a.findLastIndex(x=>x.type==="compaction"); if(i<0) throw 0; const m=a.slice(i+1).find(x=>x.type==="message"&&x.message?.role==="assistant")?.message; if(!m||["error","aborted"].includes(m.stopReason)) throw 0; const v=[m.usage?.input,m.usage?.cacheRead,m.usage?.cacheWrite]; if(!v.every(x=>Number.isSafeInteger(x)&&x>=0)) throw 0; const n=v.reduce((x,y)=>x+y,0); if(!Number.isSafeInteger(n)||n<=0) throw 0; console.log("piso tras compactar: "+n); } catch { console.error("piso tras compactar: datos no disponibles o inválidos"); process.exitCode=1; }'
```

Para repetibilidad, anotar además si la compactación fue manual o automática, el número de muestras, distribución y criterio de selección, la continuación y las características del contexto retenido; no exportar el contenido sensible de la sesión. Una muestra no establece el peor caso. Repetir con builder en condiciones representativas antes de proponer su valor.

En un cambio futuro y previa decisión de la persona, se podrían registrar enteros medidos tras compactar en `models.json`, dentro de `compaction.floors.pi`, con claves `planner` y `builder`. No registrar allí los valores de arranque de esta página. Este cambio no modifica esos campos, ventanas ni reservas.
