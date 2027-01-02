# Definición de Flucastr 1.0

Sale de las notas de la persona (2027-01-01, 18 puntos y anexo) contrastadas con el código del kit. Dice **qué debe ser** el kit; lo hecho y lo pendiente, en [`BACKLOG.md`](../BACKLOG.md). Una tarea nueva tiene que servir a un punto de aquí.

## Meta

Trabajo eficaz, eficiente y con un estándar: un **planner** analiza, diseña, planifica y valida; un **builder** implementa. Es un *meta-harness*: una capa sobre Claude Code, Codex y Pi que aporta flujo, estándares, memoria y validación.

Se cumple cuando una tarea pequeña real termina en 1–2 intentos, por menos de US$1 estimado y sin que el kit la detenga sin motivo. Referencia de partida (B65 de Don Financio): 17 encargos, 5 aceptados, unos US$18 de US$20 gastados por el planner.

## Cobertura de las notas

| Punto | Ya existe | Falta | Tarea |
| --- | --- | --- | --- |
| 1 Flujo | Backlog, refinamiento, encargo, validación por comandos, cierre, tres intentos, investigación adjunta, aviso si un encargo toca dos repositorios | `Evals:` | B174 |
| 2 Memoria del proyecto | Git, backlog, `project.md`, `memory.md`, solo en el repositorio general | — | — |
| 3 Entrega | Encargo corto y completo, temporal, dividido si crece | Crearlo con un comando | B174 |
| 4 Plantillas | Backlog, proyecto, memoria, ficha, encargo, informe, archivo, instrucciones, investigación | Nota de memoria, estándar | B177 |
| 5 Memoria local | Un solo archivo con tope | Índice y notas atómicas; búsqueda por palabras y por significado | B177, B180 |
| 6 Diseño y estándares | Guías de producto y de interfaz | Arquitectura, forma de desarrollo, estructura y pruebas; estándares de cada persona | B179, B177 |
| 7–8 Planner y builder | Especificación de cada uno | Guías enlazadas para el builder; relevo al 70 % | B179, B173 |
| 9 Compactación | Solo un aviso | Guardar el estado y compactar | B173 |
| 10 Calidad | Pruebas del proyecto al aceptar | Mutación, complejidad, buenas prácticas | B176 |
| 11 Seguridad | No leer secretos | OWASP Top 10 vigente en cada tarea | B175 |
| 12 Auditoría y costos | Costo por tarea | Promedio por sesión, últimas 10, registro de resultados | B172 |
| 13 Adopción | Doctor de solo lectura | Proyecto nuevo, con código y con kit antiguo; versión registrada | B178 |
| 14 Documentos | Todos, incluida la investigación | — | — |
| 15 Entornos | Solo la regla de acordar Docker | Levantar y bajar todo con un comando | B181 |
| 16 Límites | Avisan; detienen los de la decisión 1 y los errores del encargo | Verlo en uso real | B165 |
| 17 Scripts | Encargo, alcance, estado, costo, doctor | Crear encargo, capturar pantalla, evals | B174 |
| 18 Meta-harness | Un flujo para tres herramientas | Solo es la dirección; no es una tarea | — |
| Anexo 1–3 | Doctor con un plan y una aprobación | Rama aparte, versión del kit, hallazgos al backlog | B178 |
| Anexo 4 | — | Resuelto en «Decisiones» | B171 |

## Decisiones

Donde las notas chocaban entre sí o con lo que se midió. Formato: decisión — motivo — costo si está mal.

1. **Qué detiene.** Solo: leer secretos; commit, push, PR o despliegue; escribir fuera del proyecto; algo irreversible o que toque datos reales o dinero; aceptar con una comprobación fallida; y empezar una tarea con código sin commit de otra. Lo demás avisa — es el punto 16; lo último evita mezclar dos tareas en una PR — algún error se ve más tarde, al revisar.
2. **Tres intentos:** builder, builder de reintento con más contexto y modelo, y el planner, que termina lo que falta o lo divide. Si falla el tercero, para y explica — son los 3 de las notas sin repetir lo mismo tres veces — un intento más de gasto.
3. **Tarea pequeña:** la resuelve el planner con rama y pruebas, **sin encargo**: escribirse uno a sí mismo es gasto sin control nuevo. Se mantiene el tope de 4 archivos y 100 líneas, y nunca si toca datos, seguridad, dinero o contratos — las notas dicen 1 o 2 archivos; cada encargo costó unos 46 pasos del planner — se puede bajar a 2.
4. **Umbrales de contexto:** 60 % (planner) y 70 % (builder) **o** el tope de tokens de `models.conf`, lo que ocurra primero — en un modelo con ventana de un millón, el 60 % serían 600.000 tokens en cada paso — compactar de más.
5. **Compactación:** se usa la de cada herramienta, con instrucciones y estado del kit; no se escribe un compactador. En Pi el kit puede lanzarla; en Claude Code se fija el porcentaje y se añaden instrucciones, pero un hook no puede lanzarla; en Codex sigue el aviso.
6. **Memoria:** dentro del kit, en Markdown. Primero búsqueda por palabras (BM25) en un script sin dependencias. La búsqueda por significado necesita un modelo local: se suma después, opcional, y sin ella todo sigue funcionando. No depende de Memory-AI.
7. **Estándares de la persona:** en `~/.flucastr/memory/`, fuera de lo que reemplaza el instalador. Uno entra solo si la persona lo confirma.
8. **Mutación y complejidad:** con herramientas que ya existen para cada lenguaje, sobre lo que cambió, una vez por tarea y como aviso. La versión propia (651 líneas) se quitó en B169.10 por lenta y por frenar; no vuelve.
9. **Registro de auditoría:** resultados del trabajo (intento, causa, aceptado, costo), no eventos técnicos; por eso no es el `dev-events` que se quitó. Local, sin texto de conversaciones, secretos ni datos personales.
10. **Herramientas:** la lógica va en scripts comunes a las tres. Lo que dependa de la herramienta se hace primero en Pi y luego en Claude Code; Codex conserva lo que tiene. No se quita ninguna.
11. **Tamaño:** el arranque del planner no pasa de 19.700 bytes. Lo nuevo se lee solo cuando aplica, y cada tarea elimina lo que reemplaza.

## Detalle por tarea

- **B171 Flujo y límites (hecho, 2027-01-01).** Fuera de lo encargado se acepta con motivo; encargo grande, con muchos escenarios o de dos repositorios avisa; investigación en `docs/research/<ID>.md`.
- **B172 Auditoría y costos.** Promedio por sesión y últimas 10 contra ese promedio, en `flucastr-usage`. Una línea por intento en `~/.flucastr/audit/`. Con eso: aceptadas al primer intento, causas de rechazo y costo por tarea aceptada. Va antes que lo demás para comparar antes y después.
- **B173 Contexto.** Antes de compactar quedan guardados decisiones, estado y pendientes. El builder, al llegar al umbral, deja hecho, pendiente y comprobado para uno limpio; el relevo no cuenta como intento fallido. En Claude Code falta saber si el kit puede ver el contexto del builder mientras trabaja: se investiga primero.
- **B174 Scripts.** `flucastr-handoff new <ID>` desde la plantilla; `flucastr-capture` con el Playwright del proyecto; línea `Evals:` en `AGENTS.md`, que se corre al aceptar igual que `Tests:`.
- **B175 Seguridad.** Guía corta con OWASP Top 10 vigente. En cada tarea el planner anota qué puntos aplican o por qué ninguno; solo esos van al encargo, con una prueba cuando se pueda.
- **B176 Calidad.** Línea `Quality:` en `AGENTS.md` con las herramientas del proyecto; el doctor propone cuáles. Guía corta de buenas prácticas para el builder.
- **B177 Memoria y estándares.** Índice central, una nota por hecho y `flucastr-memory search`. Estándares reutilizables que se proponen al empezar otro proyecto.
- **B178 Adopción.** `kit/VERSION` y la versión en cada proyecto. Nuevo: crea la estructura. Con código: audita y propone hallazgos al backlog. Con kit antiguo: informe, una aprobación y rama aparte.
- **B179 Diseño de solución.** Guías que se leen cuando aplican: arquitectura de backend y de frontend, diseño atómico y módulos, estructura y estrategia de pruebas.
- **B180 Búsqueda por significado.** Modelo local opcional, combinado con BM25. Se queda solo si encuentra notas que BM25 no encuentra.
- **B181 Entornos.** Plantilla de Docker Compose en el repositorio base y comandos para levantar, comprobar y bajar; solo datos ficticios.
- **B165 Uso real y 1.0.** Tres tareas pequeñas reales que cumplan la meta; son también la comprobación que B169 (ya retirada) dejó sin hacer. Después se congela.
