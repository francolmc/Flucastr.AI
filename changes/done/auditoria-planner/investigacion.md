# Auditoría del ciclo del planner

Estado: investigación y propuestas para validar; no es un plan aprobado ni autoriza implementación. Alcance confirmado: este repositorio. Método: lectura de instrucciones, contratos, herramientas, índices de pruebas y documentación pública; no se ejecutaron modelos, pruebas ni `verify`. Las referencias a pruebas indican que existen, no que hayan pasado en esta auditoría.

## Resumen ejecutivo

La visión propuesta no parte de cero: el kit ya distingue proyecto nuevo, preparación, cambios pequeños, planificación, builder, revisión y cierre. También tiene verificación por niveles, progreso y medidor de consumo. El problema principal que se desprende de la lectura es **cómo se conectan y comprueban estas capacidades**, no la ausencia general de herramientas. No hay evidencia de corridas reales comparativas del planner: `docs/evaluaciones/planner.md` es un protocolo, no un resultado.

Recomendación: antes de añadir un backlog, una interfaz de tareas o nuevos agentes, asegurar un ciclo verificable con estado inicial explícito, selección de comprobaciones por riesgo, trazabilidad y visibilidad. Medir en casos sintéticos antes de afirmar mejoras de calidad o costo. Mantener el resultado original y las decisiones de producto protegidos; no sustituir una prueba real por casillas o por un documento más extenso.

## Ciclo actual y hallazgos

### 1. Proyecto vacío o existente

- `core/agents/planner.md` activa `doctor` si no hay `.flucastr/lock.json`; después distingue ausencia de `AGENTS.md` y código (`define-project`) de ausencia de `AGENTS.md` o `verify` (`prepare-project`). `doctor` revisa la instalación, **no comprueba que la aplicación funcione** (`core/skills/doctor/SKILL.md`).
- `core/skills/define-project/SKILL.md` pregunta por repo o workspace, escribe `AGENTS.md`, `docs/proyecto.md` y `changes/`, y espera aprobación. El esqueleto y `verify` quedan para un plan posterior. `doctor --init --apply`, sujeto a aprobación, instala el kit y puede mover artefactos existentes; no crea `AGENTS.md` ni `verify`.
- `docs/proyecto.md` se concibe como propósito, usuarios, MVP, exclusiones y decisiones; no hay en las skills revisadas un contrato general de backlog de producto. El `TODO.md` de este repositorio no demuestra que exista un backlog para cada proyecto.
- **Brecha de experiencia:** los pasos están repartidos en varias skills y gates. Conviene comprobar con un caso de carpeta vacía y otro de proyecto existente que se entienden los estados «kit instalado», «proyecto definido» y «producto verificado». No son equivalentes.

### 2. Estado inicial y exploración

- `core/references/planner/planning.md` exige explorar, leer lo afectado y ejecutar comprobaciones relevantes antes de afirmar resultados. No establece una ejecución obligatoria de `./verify` como línea base antes de cada solicitud. `prepare-project` dice que `verify` se ejecuta solo cuando se solicita, no como efecto lateral de planificar.
- **Decisión por validar:** una línea base puede detectar fallos previos, pero lanzar toda la aplicación en cada petición agrega costo y puede necesitar servicios. Recomiendo registrar `vigente y verificado / no comprobado / falla previa / no disponible`; reutilizar una huella válida cuando exista y seleccionar una prueba de base por riesgo. Antes de cambiar el contrato hay que decidir cuándo una falla previa impide editar y cómo se distingue de una regresión.
- `core/contracts/verification.md` define huella y `resultado.json`: una comprobación vigente acredita un estado y nivel, no que el proyecto jamás fallará. No asumir que todos los proyectos producen esa evidencia correctamente.

### 3. Directo o con builder

- Las seis condiciones en `core/agents/planner.md` permiten un cambio pequeño en un repo, hasta dos archivos de producto y 120 líneas; nuevas conductas requieren prueba, y quedan excluidos contratos, seguridad, datos y otros riesgos. En caso de duda va por plan.
- Para trabajo no pequeño, `plan-change` exige alcance, criterios, pasos y comprobaciones; Gate 1 precede a la ejecución. Tras aprobación, `core/references/planner/atascos.md` permite resolver ciertos bloqueos conservadoramente y reserva preguntas para daño, cambios de contrato o acciones exclusivas de la persona.
- **Riesgo por contrastar:** clasificar por límites estrictos simplifica el control pero puede sobredimensionar cambios seguros. No propongo quitar los límites sin medir tasa de regresión, reintentos y costo de casos reales. La recuperabilidad —retomar desde pedido, diff y evidencia— sería una dimensión complementaria, no sustituto de controles de riesgo.

### 4. Pruebas, lint y verificación selectiva

- `core/skills/prepare-project/SKILL.md` pide `Comprobación rápida` con tipos, lint y pruebas relacionadas, más capacidades de servicio, aceptación y evidencia. `core/skills/plan-change/references/verification.md` define niveles; si falta comprobación rápida, recurre a `verify`.
- `core/contracts/verification.md` describe además en este kit `./verify --cambios`, basado en globs, y verificación completa con caché por huella; `--sin-cache` no reutiliza pasos. La selección por globs puede omitir dependencias no declaradas: debe probarse con cambios positivos y negativos antes de confiar en ella.
- Hay dos formulaciones que requieren aclaración antes de editar: la referencia de `plan-change` describe nivel 2/3 en términos de `VERIFY_RAPIDO=1 ./verify` y ejecución completa sin esa variable; el contrato del repo habla de capacidades servicio/aceptación y de caché por defecto. No basta con suponer que los nombres y niveles garantizan exactamente la misma ejecución en cada proyecto.
- Recomendación: matriz explícita **riesgo × superficie × dependientes**: comprobación focalizada durante desarrollo; lint/tipos/unidades donde existan; integración o flujo real para interfaces afectadas; `verify` completo al cierre de alto riesgo según el contrato aprobado. Si algo no existe, declararlo como no cubierto, nunca verde implícito. No imponer Docker a proyectos donde no corresponde sin revisar el contrato.

### 5. Plan y traspaso

- `core/skills/plan-change/references/template.md` contiene intención, pedido, cobertura, alcance, criterios A#, pasos, comandos y evidencia. `core/contracts/return.md` documenta retorno JSON y comprobación posterior de criterios y scope; `runs.jsonl` registra resultados por A#.
- La intención de la persona y el texto que el builder puede actualizar comparten actualmente artefactos. Hay mecanismo de cobertura y sellado, pero esta auditoría no ha demostrado qué mutaciones detecta cada camino de ejecución ni que todos los A# reflejen el pedido completo.
- Propuesta: una **vista humana** breve con objetivo, inclusión/exclusión, ejemplos, criterios y riesgos; una sección o referencia de intención aprobada estable; y evidencias separadas. Reutilizar el formato y controles existentes cuando sea posible, sin duplicar fuentes de verdad ni crear una nueva sintaxis antes de medir.
- Contrastar trazabilidad pedido → cobertura → A# → prueba → evidencia y comprobar casos de retorno inválido, interrupción, reanudación y discrepancia entre casilla y resultado. Los directorios `tests/kit-check`, `tests/kit-scope`, `tests/kit-run`, `tests/kit-await` y `tests/acceptance` son puntos de partida para inventariar cobertura, no prueba de que todos esos casos estén cubiertos.

### 6. Progreso y consumo

- `core/references/planner/progress-report.md` define avance por tramo a partir de `state.json` o casillas, archivos Git, última actividad y señales desconocidas. `docs/memoria.md` indica expresamente que un paso marcado por el builder no equivale a verificación. `docs/como-funciona.md` describe `kit estado`, `progress-resumen.md` y señales de actividad.
- `observability/usage.mjs` permite informes por herramienta, proyecto y sesión; incluye tokens, contexto, compactaciones y estimaciones según datos disponibles. El archivo señala que subagentes de Claude Code no suman en la fila de la sesión principal y que el costo de Codex es mínimo estimado. `docs/evaluaciones/progreso-en-vivo.md` registra que no se midió el consumo por sesión del builder en ese estudio.
- Propuesta: un resumen bajo demanda, con estados distintos «pendiente / en curso / declarado / verificado / bloqueado» y fuente/fecha de cada dato. Consumo de sesión y builder separado, precios/versiones y moneda cuando corresponda; `sin dato` ante atribución incompleta. No leer ni publicar transcripciones privadas innecesariamente. La integración exacta con Pi, Claude y Codex requiere investigación y fixtures antes de prometer totales exactos.

### 7. Cierre, memoria y backlog

- `core/agents/planner.md` actualiza `AGENTS.md` y, si es sustancial, `docs/proyecto.md`; archiva el cambio tras la aprobación de evidencia y propone entre cero y tres entradas de `docs/memoria.md`, sujetas a confirmación. `changes/` conserva trazabilidad de cambios; la memoria guarda decisiones y aprendizajes, no es una cola de requisitos.
- Propuesta de responsabilidades: `AGENTS.md` = instrucciones operativas breves; `docs/proyecto.md` = propósito y comportamiento vigente relevante; `docs/memoria.md` = decisiones y aprendizajes no obvios; `changes/` = ejecución y evidencia histórica; backlog = oportunidades pendientes priorizadas. Mantener el comportamiento implementado fuera del backlog activo, sin perder trazabilidad. Definir propietario, estado mínimo y fuente canónica antes de crear otro archivo.
- **Decisión pendiente:** backlog opcional para proyectos con necesidades persistentes, o obligatorio para todos. Recomiendo opcional inicialmente; pedir autorización antes de crear, migrar o reorganizar información existente.

### 8. Skills, herramientas y evidencia

| Superficie | Evidencia inspeccionada | Riesgo / siguiente comprobación |
|---|---|---|
| `define-project`, `prepare-project`, `doctor` | Contratos leídos | Probar transiciones en carpetas sintéticas; instalación no equivale a salud del producto. |
| `design-experience` | Contrato leído | Comprobar activación para cambios de pantalla; no aplicarla a simples estilos. |
| `plan-change` | Skill, plantilla y niveles leídos | Evaluar legibilidad y trazabilidad con un constructor sin contexto. |
| `diagnose` | Contrato leído | Es a pedido y no ejecuta `verify`; no confundir diagnóstico documental con prueba funcional. |
| `execute-plan` y builder | Contrato de retorno y puntos de integración; no se leyó la implementación interna | Auditoría interna posterior por el ejecutor autorizado; no afirmar que se revisó toda la implementación. |
| Herramientas del planner | `core/agents/planner.md`; `adapters/pi/agent-tools.mjs`; pruebas de frontmatter | Claude conserva `disallowedTools`; adaptador Pi lo retira y no aplica patrones de Bash. La disponibilidad y el cumplimiento dependen de plataforma y configuración: inventariar herramientas efectivas en sesiones controladas antes de retirar o conceder ninguna. |
| Progreso, costos y validadores | `observability/usage.mjs`, referencias de progreso, `scripts/review-plan.mjs` y familias `tests/` identificadas | Probar contratos y límites de datos por plataforma; la presencia del script no acredita su ejecución ni exactitud. |
| Evaluación | `docs/evaluaciones/planner.md`, `tests/planner-validation/` | El protocolo declara ausencia de resultados reales; pruebas estáticas no miden obediencia ni calidad. |

## Comparación externa

Esta comparación describe capacidades documentadas, no mide superioridad frente al kit. La investigación previa `docs/investigaciones/flujos-agentes-traspaso.md` analiza OpenSpec, ODD, GSD, Superpowers, Spec Kit y BMAD; sus resultados externos no fueron reproducidos aquí.

| Referencia | Mecanismo útil | Contraste y límite |
|---|---|---|
| [Claude Code: agent teams](https://code.claude.com/docs/en/agent-teams) y [memoria](https://code.claude.com/docs/en/memory) | Coordinación entre sesiones y contexto persistente. | Nuestro planner ya coordina un builder y mantiene archivos; más agentes no garantizan mayor calidad y tienen costo. |
| [OpenAI: multi-agent en Agents API](https://developers.openai.com/api/docs/guides/agents-api/multi-agent) y [skills](https://developers.openai.com/api/docs/guides/tools-skills) | Delegación de tareas delimitadas y recursos reutilizables. | Son capacidades de los productos documentados; no extrapolar automáticamente sus controles o métricas a Pi, Claude Code o nuestro adaptador Codex. |
| [GitHub Copilot: sesiones](https://docs.github.com/en/copilot/how-tos/copilot-on-github/use-copilot-agents/manage-and-track-agents) | Panel de sesiones, progreso, duración y consumo. | Tenemos señales y medidor separados; una vista integrada es una oportunidad, sin asumir que tenemos la misma precisión de atribución. |
| OpenSpec y ODD, análisis local | Estado consultable y requisitos canónicos por referencia. | Conviene estudiar trazabilidad y recuperación, no migrar todo el kit ni multiplicar documentos por defecto. |
| GSD y BMAD, análisis local | Revisar conexiones reales y separar intención aprobada de notas de ejecución. | Ideas aplicables al plan, no demostración de ventaja en nuestra carga. |

## Propuesta de bloques, prioridades y cobertura

| Pedido | Bloque propuesto | Prioridad y resultado verificable |
|---|---|---|
| Proyecto vacío, repo/workspace, documentos | 1. Ciclo y preparación | Alta: rutas de inicio y transición reproducibles, con estados claramente diferenciados. |
| Proyecto existente y verificación previa | 1. Ciclo y preparación + 2. Verificación | Alta: política explícita de línea base y manejo de fallos previos. |
| Exploración, alcance, pequeño o complejo | 1. Ciclo y preparación | Alta: casos positivos/negativos de clasificación y recuperación. |
| Lint, unit tests, módulo o app completa | 2. Verificación | Alta: matriz por riesgo y superficie; demostrar selección y regresiones vecinas. |
| Documentos builder, contratos y resolución de bloqueos | 3. Traspaso y evidencia | Alta: intención y A# trazables, legibilidad y reanudación sin debilitar seguridad. |
| Todo y progreso visual | 4. Progreso y consumo | Media: resumen que distingue declaración y verificación. |
| Estadísticas de sesión y herramientas válidas | 4. Progreso y consumo + 6. Evaluación | Media: medición con procedencia, límites y permisos efectivos por plataforma. |
| `project`, `AGENTS`, memoria, `changes`, backlog | 5. Conocimiento y backlog | Media: reglas de actualización y un backlog opcional sin duplicación. |
| Skills, evidencias y comparación con otros | Transversal + 6. Evaluación | Alta en investigación, ejecución gradual: inventario y pruebas reales con presupuesto autorizado. |

Orden recomendado: **1 → 2 → 3 → 4 → 5 → 6**, con evaluación estática y casos sintéticos desde el inicio; corridas con modelos solo con autorización explícita de proveedor, presupuesto, límites y tratamiento de datos. Cada bloque deberá tener alcance y plan propios según dependencia, evitando fragmentar artificialmente un solo comportamiento. No se han definido historias ni aprobado cambios.

## Preguntas para validar antes del primer plan

1. ¿Primero bloque 1, «ciclo y preparación», incluyendo la política de línea base como diseño coordinado con el bloque 2? Recomendado: sí.
2. Para proyectos existentes, ¿línea base **selectiva por riesgo y huella vigente** (recomendado), o `verify` completo siempre antes de cualquier cambio? Hay que definir el manejo de falla previa antes de escribir historias.
3. ¿Backlog opcional a petición o por necesidad explícita (recomendado), o obligatorio en todos los proyectos? Se puede aplazar esta decisión hasta el bloque 5.

## Límites y fases omitidas

No se han corrido pruebas, `verify`, inferencias ni sesiones reales de builder; no se han medido tiempo, costo, tasa de éxito o calidad. Tampoco se ha revisado exhaustivamente cada script, skill y test: se identificaron superficies para auditar por bloque. No se creó un plan ni se ejecutó builder porque faltan validar prioridades y comportamiento. No se modificaron archivos de producto.
