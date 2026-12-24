# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

## Should
- [ ] B91 Informe nunca `completed` con un escenario fallido; el builder corrige su comprobación y anota sus decisiones; docs/tasks/B90.md
- [ ] B92 El planner corre `flucastr-quality mutate` al validar y trata sobrevivientes; docs/tasks/B90.md
- [ ] B93 Cambios pequeños sin builder, con límites; docs/tasks/B90.md
- [ ] B88 Compactar `docs/project.md` (14 KB, sobre el umbral de 12 KB): decidir con la persona qué se conserva, mueve o archiva, sin perder información; docs/tasks/B88.md

## Could

- [ ] B94 Escenarios de aceptación ejecutables cuando haya comando de pruebas; docs/tasks/B90.md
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

- [x] B90 Una aprobación por tarea → `autonomy.md`: el planner corrige y sigue (≤2 reintentos por causa), anota sus `Ruling` y solo pregunta en 4 casos; solo pruebas textuales; docs/tasks/B90.md
- [x] B89 Alcance en workspaces → `flucastr-scope` y `flucastr-quality` leen la raíz y cada repo hijo directo; Areas es una ruta por línea, sin etiquetas; antes daba aprobado falso (visto en Don Financio). Sin repos anidados más abajo e ignorados ni raíz sin Git; guard del builder no probado en workspace; docs/tasks/B89.md
- [x] B65 Rutas especiales en instalador y lanzadores → `install.sh` escapa `\`, `&` y `|` antes de `sed` y `flucastr` cita el reemplazo de `{{KIT}}`; prueba con `&`, `|`, `\`, espacio y comilla; sin salto de línea ni Windows ni otras versiones de Bash; docs/tasks/B65.md
- [x] B87 Mejoras del doctor → `proyecto.md` existente pasa a `mover`, `legacy-dir` lista los `.md` del primer nivel (tope 8 y «+N more» si hay más) y se revisa `.codex/hooks.json` (formato no verificado con Codex real; Pi sin cubrir); DASH releído en solo lectura sin cambios; docs/tasks/B87.md
