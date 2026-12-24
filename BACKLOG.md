# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

## Should
- [ ] B88 Compactar `docs/project.md` (14 KB, sobre el umbral de 12 KB): decidir con la persona qué se conserva, mueve o archiva, sin perder información; docs/tasks/B88.md

## Could

- [ ] B67 Comandos preexistentes al instalar (reproducido 23-12: `ln -sf` reemplaza en silencio un archivo ajeno; riesgo bajo, los nombres son del kit)
- [ ] B41 Evaluar con un caso real si el diagnóstico y corrección de bugs necesita una adaptación mínima

## Won't

- [ ] B82.2 Triage del planner y búsqueda previa del builder («el código es memoria») — sin evidencia (18 de 18 en un turno, 16 de 16 en cadena); se reabre con un caso real del fallo (handoff, repo y modelo); docs/tasks/B82.md
- [ ] B61 Continuidad planner–builders — interrumpida sin validar; superada por B72–B78; evidencia: docs/tasks/B61.md (subtareas B61.1–B61.9 allí)
- [ ] B64.2–B64.5 Regresión por trazas y mutaciones — sobredimensionada; ver docs/tasks/B64.md
- [ ] B56 Registrar consumo/costo de sesiones y builders de Claude: datos reales, estimados y ausentes — sin necesidad concreta; el consumo no importa por ahora (decisión de la persona, 24-12-2026)
- [ ] B57 Evaluar consumo y costo disponibles en Codex e incorporar registro equivalente si es posible — sin necesidad concreta; el consumo no importa por ahora (decisión de la persona, 24-12-2026)
- [ ] B58 Atribuir consumo con precisión a tareas y calcular diferencias entre referencias (antes B51.3) — sin necesidad concreta; el consumo no importa por ahora (decisión de la persona, 24-12-2026)
- [ ] B14 Planner: builders en paralelo — sin necesidad concreta; se reactiva si aparece
- [ ] B59 Resumen diario de consumo (antes B51.4) — sin necesidad concreta
- [ ] B9 Reintentos automáticos del builder — contradice builder-blockers
- [ ] B10 Verificación integral y observabilidad: fuera del mínimo por ahora (validación por tarea B18; memoria B19)
- [ ] B31 Resolver el aviso de Codex — cancelada por la persona
  - [x] B31.1 Roles y guard en servidor temporal compartido → comprobado con proveedor y Git simulados
  - [ ] B31.2 Conectar interfaz al servidor compartido → cancelada por la persona
- [ ] B32 Delegación del builder como subagente en Codex — cancelada por la persona
- [ ] B33 Investigar la baja productividad de Codex — cancelada por la persona

## Done

- [x] B89 Alcance en workspaces → `flucastr-scope` y `flucastr-quality` leen la raíz y cada repo hijo directo; Areas es una ruta por línea, sin etiquetas; antes daba aprobado falso (visto en Don Financio). Sin repos anidados más abajo e ignorados ni raíz sin Git; guard del builder no probado en workspace; docs/tasks/B89.md
- [x] B65 Rutas especiales en instalador y lanzadores → `install.sh` escapa `\`, `&` y `|` antes de `sed` y `flucastr` cita el reemplazo de `{{KIT}}`; prueba con `&`, `|`, `\`, espacio y comilla; sin salto de línea ni Windows ni otras versiones de Bash; docs/tasks/B65.md
- [x] B87 Mejoras del doctor → `proyecto.md` existente pasa a `mover`, `legacy-dir` lista los `.md` del primer nivel (tope 8 y «+N more» si hay más) y se revisa `.codex/hooks.json` (formato no verificado con Codex real; Pi sin cubrir); DASH releído en solo lectura sin cambios; docs/tasks/B87.md
- [x] B86.5 Doctor sobre proyectos reales (Don Financio y DASH, solo lectura, árbol sin cambios) → encontró lo visto a mano y mostró 3 mejoras posibles; sin proyectos ajenos ni aplicar; docs/tasks/B86.md
- [x] B86 Doctor general → `flucastr-doctor` (solo lectura, 14 chequeos: control, topes, `Tests:`, marcas de la v2, hooks rotos, carpetas antiguas, handoffs, cachés, repos, kit), `doctor.md` (proponer, aprobar una por una, builder con Areas exactas, archivar a `docs/archive/`) y puntero en `health.md`; 3 pruebas con mutaciones muertas y 9 escenarios ficticios; no se corrió sobre proyectos reales, heurísticas con listas fijas, solo `.claude/settings*.json`, aplicar lo simula la prueba; docs/tasks/B86.md
- [x] B85 Cierre de tarea en una sola rama → `docs/handoffs/` entra en `.gitignore` (handoffs e informes nunca van a un commit; el planner los borra al cerrar; sin rama `chore/`); `builder-blockers.md` ya no promete que el historial los conserve; regla en `AGENTS.md`; no quedan en el historial de git, solo lo duradero en la ficha y el backlog; docs/tasks/B85.md
- [x] B70 Instalación privada de `~/.flucastr` → `install.sh` deja la carpeta en 700 si es la por defecto o si la crea; una personalizada preexistente solo avisa por stderr; `install-private.test.mjs` (4 casos, más una personalizada ya privada, y el `usage-store.mjs` instalado guarda y lista una instantánea ficticia; mutaciones muertas salvo equivalentes); B56–B58 pasan a `Won't`; solo Linux, sin Pi real ni datos de sesión; docs/tasks/B70.md
- [x] B66 Conservar el kit previo si falla la reinstalación → `install.sh` arma `kit.new.$$`, intercambia solo si todo salió bien y restaura el viejo si falla el segundo `mv`; `install-failure.test.mjs` (fallos de `sed`, `cp` y `mv`, y reinstalación buena; mutaciones muertas salvo una equivalente); no atómico entre los dos `mv`, agente Pi y enlaces después del intercambio, kit real sin reinstalar con el instalador nuevo; docs/tasks/B66.md
- [x] B68 Destino de handoffs interrumpidos y tope de reintentos → sección `Handoff files and retries` en `builder-blockers.md` (se quedan mientras la tarea siga abierta, reintento con ID nuevo, se borran al pasar a `Done` o `Won't`, nunca en automático; tras 2 handoffs sin validar se replantea) y 3 frases pinchadas en `planner-blockers.test.mjs`; es una regla escrita, no una barrera técnica ni se probó con un modelo; los `B61.*` se borran en un `chore/` aparte; docs/tasks/B68.md
