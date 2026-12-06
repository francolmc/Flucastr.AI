# Clasificación de TODO y fricciones — 2026-12-06

Revisión de cada entrada de `TODO.md` y `friction.md`, sin ejecutar modelos, leer proyectos externos ni reescribir historia. «Sin verificar» significa que esta revisión no encontró evidencia suficiente, no que se haya demostrado falso. Las condiciones de adopción o eliminación siguen requiriendo decisión de la persona.

## TODO.md

| Entrada | Clasificación y evidencia / siguiente paso |
|---|---|
| Dolor: builder se pega y tarda | Vigente como hipótesis de uso; el detector existe (`docs/kit-run.md`), pero no prueba que desaparezca el dolor. Medir en sesiones comparables. |
| Dolor: entregas con defectos | Hipótesis vigente; los regresos del tramo 5 son un caso, no una tasa. Medir sin extrapolar. |
| Ciclo completado cuatro veces | Afirmación histórica; `changes/done/` contiene planes, pero aquí no se reconstruyeron esas cuatro sesiones. Conservar fecha y fuente. |
| Builder Haiku y solo plan/rama | Configuración histórica; no asumir configuración actual. Contrastar `models.json` y lanzador concreto antes de actualizar. |
| Verify falla en seis escalones | Evidencia histórica declarada; no repetir sin identificar pruebas y versión. La suite verde actual no acredita la mutación histórica. |
| 12 deny con Claude real | Evidencia histórica declarada; límites actuales en `docs/reglas-deny.md`. No repetir con gasto sin autorización. |
| Proyecto real web/API/BD y primera verificación | Condición de adopción dependiente de proyectos externos; no hay evidencia completa aquí. Preguntar a la persona. |
| Hipótesis express en PC de trabajo | Sin verificar; depende de repositorio y equipo externos. No leerlos sin autorización. |
| Migración de proyecto real | Pendiente de confirmar; prueba sobre copia no equivale a migración real. La persona ejecuta en el proyecto. |
| Pi básico | Histórico declarado; no confundir subagente Pi con `kit run --herramienta pi`. Contrastar evidencia específica. |
| Pi plan de varios archivos | No concluido: el tramo 5 usó builder Pi y varios archivos, pero falta contrastar contrato exacto y evidencia antes de cerrarlo. |
| Pi PARCIAL | No demostrado en esta revisión; requiere evidencia del retorno y flujo correspondiente. |
| Pi sin deny | Límite vigente del kit documentado en `docs/reglas-deny.md`; no supone barrera de seguridad. |
| `inheritProjectContext` en Pi | Sin verificar el efecto exacto; no inferirlo solo de un resultado satisfactorio. |
| Instalación remota real en equipo de trabajo | Sin verificar; requiere decisión y evidencia de la persona. |
| Usar en 2 o 3 proyectos antes de retirar v1 | Condición y decisión humana; el encabezado afirma uso real, no acredita cada condición. No borrar `old/`. |
| Ordenar repo y movimiento de v1 | Hechos históricos declarados; conservar. No inspeccionar el registro protegido. |
| Borrar `old/` | Pendiente condicionado y reservado a decisión explícita. |
| Limpiar `pruebas/.temporales/` | Pendiente reservado a la persona; tamaño histórico no se vuelve a afirmar. No mover ni borrar. |
| Merge de feature a main | Hecho histórico declarado; no es autorización de merge ahora. |
| Pegar evidencia manual de deny | Pendiente documental declarado; localizar fuente verificable sin fabricar evidencia. |
| Estados antiguos `hecho` | Historia, conservar según la propia entrada. |
| Atribuciones incorrectas de pruebas | Pendiente de localizar casos concretos y fuente antes de corregirlos. |
| Verify remoto en despliegue y correo | Pendiente real externo; `docs/como-funciona.md` describe el modo, no prueba despliegue real. Lo ejecuta la persona. |
| Sesión Codex real / lanzador / selección manual | Pendiente de contrastar evidencia por recorrido; falsos o generación no prueban modelos reales. |
| Aviso background server de Codex | Observación histórica atribuida a la persona; alternativa no probada. No cambiar configuración sin pedido. |
| `define-project` real | Pendiente declarado; fixture aislado no demuestra uso real. |
| Deny no cubre scripts que leen secretos | Límite de seguridad documentado; conservar, no intentar pruebas con secretos. |
| `sudo` y `env` no probados | No verificado; no concluir cobertura ni intentar bypass. |
| Herencia de deny y permissionMode | No verificado literalmente en esta auditoría; conservar como riesgo. |
| `bash -c` prohibido | Regla intencional de `AGENTS.md`; vigente. |
| Settings Claude compartido y commits de persona bloqueados | Riesgo histórico; revisar configuración documentada sin leer credenciales antes de actualizar. |
| Línea base evals no sirve para A/B | Decisión histórica D-43 citada; conservar y consultar fuente antes de reutilizar. |
| Pendientes evals builder | No verificados individualmente; comparar con `evals/builder/README.md` antes de cerrar. |
| Medir coste/calidad Haiku frente a medio | Idea pendiente; requiere diseño de gasto y autorización, no inferir de casos aislados. |
| Tamaño de planes y falta de herramienta | Parcialmente obsoleto: `scripts/review-plan.mjs:31,80–93` mide y limita a 8192 bytes con excepción hasta 12288; orientación de 5 KB sigue en `core/skills/plan-change/references/rules.md`. La necesidad de más datos sigue abierta. |
| Revisión con subagente nuevo | Idea; existen revisiones de flujo, no se comprobó equivalencia exacta con la propuesta. |
| Prueba deny automática con Claude real | Idea pendiente y con coste; no incorporarla a verify sin autorización. |
| Lugar para evidencia del principal | Idea histórica; revisar plantillas actuales y caso concreto antes de considerarla resuelta. |
| Declarar dependencia de cambios en mismo archivo | Idea histórica; las historias admiten dependencias (`core/skills/plan-change/references/segments.md`), pero no se comprobó declaración automática entre planes. |
| Escalón 5 de verify y dry-run | Observación histórica; contrastar implementación si se decide cambiar la cobertura. |
| Soporte Codex real | Mismo pendiente de sesión real anterior; evitar duplicar trabajo. |
| Fricciones de avisos y web | Remite a `friction.md`; siguen sin evidencia de resolución en esta revisión. |
| Codex permisos tras reinstalación | Pendiente de sesión real en proyecto pertinente; no ejecutar comandos de red sin autorización. |

## friction.md

| Entrada | Clasificación y evidencia / siguiente paso |
|---|---|
| Docker y loopback | Hipótesis no reproducida; `docs/investigaciones/auditoria-codex-permisos-esperas/hallazgo.md`; no imponer candado. |
| Estados sin vocabulario | Histórica; hoy `scripts/kit-status.mjs` y planes usan estados actuales. No demuestra que todas las variantes históricas se hayan migrado. |
| Prueba negativa antes de existir | Riesgo de planificación; `prueba-primero: 1` en plantilla y revisor exige fallo previo, pero no elimina por sí mismo el problema de secuencia. |
| Borrador contradictorio | Caso histórico; `review-plan` es heurístico y no reemplaza revisión semántica (`docs/como-funciona.md`). |
| Límite 5 KB sin medir | Parcialmente superado: el revisor mide bytes y tiene límites actuales; conservar que el incidente ocurrió. |
| Docs oficiales truncadas | Sin verificación de resolución; no afirmar herencia deny. |
| Avisos duplicados al cerrar | Sin verificación de resolución; depende del harness y versión. |
| `legacy/` y paso 3 sin lista | Incidente histórico; no atribuir vigencia a la frase retirada. |
| Evidencia manual dependiente de código futuro | Riesgo histórico y pendiente de evidencia; no inventar resultado ni ejecutar Claude. |
| Dos planes que editan `AGENTS.md` | Caso histórico; no demuestra que haya coordinación automática entre planes. |
| Estado `hecho` manual | Histórico: preservar archivos y vocabulario originales. |

## Propuesta documental

En `docs/decisions/estructura-objetivo.md`, etiquetar la tabla como **fotografía histórica al redactar el mapa**, sin inventar fecha; sustituir «estado actual» por «estado al elaborar el mapa» y enlazar a `AGENTS.md` para orientación vigente. No modificar celdas históricas ni prometer que `AGENTS.md` es un inventario exhaustivo. Antes de escribir, revisar consumidores y pedir aprobación del alcance y ejecutor según el flujo del kit.
