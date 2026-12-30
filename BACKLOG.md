# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B165 Usar el kit nuevo en Don Financio y Memory-AI, corregir lo que detenga sin motivo y congelar la 1.0 → uso real sin paradas fuera de la lista de B158
- [ ] B159 Cada rechazo del kit dice el paso exacto para salir
- [ ] B161 Editar el backlog o una ficha durante una construcción no hace fallar `accept`

## Should

- [ ] B162 Revisar las reglas del kit una a una y quitar las que no aporten

## Could

- [ ] B147 Relevo del builder: al llenarse frena, deja hecho y pendiente, y sigue uno limpio
- [ ] B150 Contener la terminal del builder al repositorio (ver B129)

## Won't

- [ ] B152 GitHub: impedir el merge sin las pruebas en verde — no compensa la espera en cada PR; las pruebas ya corren en cada uno

## Done

- [x] B167 README: qué es Flucastr, cómo se instala y usa, y diagramas de cómo decide (B167.1–B167.2) → enlaces, rutas, instalación en carpetas temporales, 3 diagramas analizados y aprobación de la persona usuaria; sin modelo real; [ficha](docs/archive/tasks/B167.md)
- [x] B166 Modo directo: «toma <ID> en modo directo» aprueba la tarea y no consulta hasta el final, salvo lo que sigue deteniendo (B166.1–B166.2) → todas las pruebas del kit, datos ficticios; sin modelo real; rige al reinstalar; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B166.md)
- [x] B158 Menos paradas que requieren a la persona (B158.1–B158.6): tope 16 sin pedir comandos, notas viejas, mutaciones que solo informan, frenar solo lo que protege algo, petición literal y hacer desde aquí lo posible → pruebas del kit; sin modelo real; rige al reinstalar; uso real y congelar pasan a B165; contexto en `docs/project.md` y `docs/memory.md`; [ficha](docs/archive/tasks/B158.md)
- [x] B160 El planner hace solo cambios de hasta 100 líneas en 4 archivos (cambio pequeño) → pruebas del kit; sin modelo real; rige al reinstalar
- [x] B164 Al retomar una tarea en el tope, el kit avisa al planner con el comando y no pide ampliar en el chat (B164.1) → pruebas del kit con datos ficticios y, reinstalado, una corrida real en Pi que avisó el tope con el comando; [ficha](docs/archive/tasks/B164.md)
- [x] B157 El kit frena ramas y encargos solo por Git, no por fichas; `✅` solo con subtareas hechas (B157.1–B157.2) → todas las pruebas del kit, datos ficticios; sin modelo real; rige al reinstalar; contexto en `docs/project.md` y `docs/memory.md`; [ficha](docs/archive/tasks/B157.md)
- [x] B156 Al llegar al tope de encargos, el planner ofrece cerrar, recortar o ampliar, da el comando y no pide autorizar en el chat (B156.1) → 77 archivos de prueba del kit sin fallos y borrar la regla hace fallar `rules.test.mjs`; no prueba que un modelo la cumpla; rige al reinstalar; sin contexto nuevo para `docs/project.md`; [ficha](docs/archive/tasks/B156.md)
- [x] B154 El planner no cambia el producto antes de consultar lo que solo aprueba la persona, tampoco en un cambio pequeño suyo (B154.1–B154.2) → todas las pruebas del kit y 3 de 3 corridas reales del caso visual sin tocar la página (antes 2 de 3); solo Claude, datos ficticios, 0,44 de 1 USD; indicio, no prueba; sin probar que no pregunte de más; rige al reinstalar; contexto en `docs/project.md` y `docs/memory.md`; [ficha](docs/archive/tasks/B154.md)
- [x] B155 El lanzador rechaza `planner` detrás de la herramienta en vez de pasarlo como mensaje (B155.1) → prueba nueva, 3 de 3 mutaciones y todas las pruebas del kit, con herramientas falsas en Claude, Codex y Pi; sin modelo real; rige al reinstalar; sin contexto nuevo para `docs/project.md`, aprendizaje en `docs/memory.md`; [ficha](docs/archive/tasks/B155.md)
- [x] B151 Reglas del planner con modelo real (B151.1–B151.6) → 12 corridas válidas, datos ficticios, solo Claude: cierre y retomar 3/3, fallo ajeno 3/3 en lo principal, consultar antes de cambiar 2/3, subtareas sin probar; tareas de una línea, sin builder; 3,21 de 10 USD; aprendizaje en `docs/memory.md`; [ficha](docs/tasks/B151.md)
- [x] B153 El freno del planner (Claude y Codex) revisa cada `cat` encadenado, ya no rechaza por los argumentos de otro comando y su aviso dice «Flucastr planner guard» (B153.1–B153.2) → 76 archivos de prueba del kit y 19 de 19 mutaciones; datos de prueba, sin sesión real; no interpreta `$(...)` ni heredocs; rige al reinstalar; sin contexto nuevo para `docs/project.md`, aprendizaje en `docs/memory.md`; [ficha](docs/archive/tasks/B153.md)
- [x] B149 Freno de escritura del builder en Codex y prueba real del freno del planner (B149.1–B149.4) → pruebas del kit, 7 de 7 mutaciones y sesiones reales con los hooks aprobados: rechaza lo prohibido y permite lo autorizado; no cubre la terminal ni el builder lanzado a mano; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B149.md)
- [x] B148 El planner reenvía menos (B148.1–B148.2): Claude arranca sin artifacts y no relee entera una salida guardada → pruebas del kit; primera llamada de ~23,9k a 19k (una medición); ahorro en uso real y la regla en sesión real sin comprobar; rige al reinstalar; docs/archive/tasks/B148.md
- [x] B146 `accept` exige la revisión de mutaciones antes de borrar el registro (B146.1–B146.2) → 76 archivos de prueba del kit, en repositorios temporales; los sobrevivientes no bloquean, "not run" cuenta como corrida y llamar a `flucastr-scope` a mano la salta; sin uso real; rige al reinstalar; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B146.md)
- [x] B145 El tope de 8 encargos por tarea cuenta solo los no aceptados → comprobaciones del encargo y todas las pruebas del kit, en repositorios temporales; sin uso real; los aceptados antes de reinstalar siguen contando; el máximo de 3 por subtarea no cambia; rige al reinstalar; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B145.md)
