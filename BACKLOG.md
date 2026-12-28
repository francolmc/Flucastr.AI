# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

## Should

- [ ] B147 Relevo del builder: al llenarse frena, deja hecho y pendiente, y sigue uno limpio
- [ ] B148 Bajar el contexto del planner en sesiones largas (110k–127k por llamada)
- [ ] B149 Codex: freno de escritura del builder y prueba real del freno del planner

## Could

- [ ] B150 Contener la terminal del builder al repositorio (ver B129)
- [ ] B151 Comprobar con modelo real lo probado solo como texto (B117–B121, B140–B144)
- [ ] B152 GitHub: impedir el merge sin las pruebas en verde (ajuste que hace la persona)

## Won't

## Done

- [x] B146 `accept` exige la revisión de mutaciones antes de borrar el registro (B146.1–B146.2) → 76 archivos de prueba del kit, en repositorios temporales; los sobrevivientes no bloquean, "not run" cuenta como corrida y llamar a `flucastr-scope` a mano la salta; sin uso real; rige al reinstalar; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B146.md)
- [x] B145 El tope de 8 encargos por tarea cuenta solo los no aceptados → comprobaciones del encargo y todas las pruebas del kit, en repositorios temporales; sin uso real; los aceptados antes de reinstalar siguen contando; el máximo de 3 por subtarea no cambia; rige al reinstalar; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B145.md)
- [x] B144 Lo que solo aprueba la persona se decide antes de delegar (B144.1–B144.3) → una comparación y consulta antes de corregir, subtareas de una sola comprobación y nunca `pass` con diferencias pendientes; 75 pruebas del kit y borrar cada regla nueva hace fallar la prueba; no prueba que un modelo cumpla; rige al reinstalar; docs/archive/tasks/B144.md
- [x] B143 Órdenes claras para los agentes (B143.1–B143.7) → reglas con identificador (reescribirlas no rompe pruebas, borrar una sí), una frase por regla, agente del planner como índice, arranque de 19.700 a 16.746 bytes y topes en una sola prueba; 75 pruebas del kit y las tres herramientas con modelo simulado; no prueba que un modelo cumpla; plantillas sin identificador; rige al reinstalar; contexto en `docs/project.md` y `docs/memory.md`; docs/archive/tasks/B143.md
- [x] B142 Retomar y ordenar un flujo desordenado (B142.1–B142.2) → la rama se crea antes de cualquier cambio y se lleva lo pendiente sin ofrecer descartarlo; el planner recibe al arrancar el estado de Git y el paso siguiente; tope de `directives/planner.md` a 6 KB; 75 pruebas del kit y, en un repo ficticio, el caso reportado; no prueba que un modelo lo cumpla ni reconoce integraciones por squash; rige al reinstalar; docs/archive/tasks/B142.md
- [x] B141 El planner no se pausa en falso ni deja tareas a medias (B141.1–B141.4) → 76 pruebas del kit, el caso de memory-ai rechazado (ficticio y, en lectura, en el proyecto real) y las tres herramientas cargan el kit con modelo simulado; no prueba que un modelo cumpla ni el rechazo en sesión real; en Codex `⏳` sigue sin comprobarse; rige al reinstalar; docs/archive/tasks/B141.md
- [x] B140 El doctor le entrega al planner qué hacer (B140.1–B140.2) → su salida trae la instrucción de cada hallazgo y los pasos, con una sola aprobación; 74 pruebas del kit y, en un proyecto ficticio, sin hallazgos corregibles tras aplicarlos; no prueba que un modelo las cumpla; rige al reinstalar; docs/archive/tasks/B140.md
- [x] B130 Nota de tropiezos al cerrar cada tarea → regla en la directiva de documentos, prueba nueva y 74 pruebas del kit; comprueba el texto, no que un modelo lo cumpla; rige al reinstalar
- [x] B139 El guard de escritura actúa también con el builder como subagente, en Claude y Pi (B139.1–B139.3) → 73 pruebas del kit y una sesión real por herramienta: escribió el archivo permitido, se le rechazó el otro y el planner siguió escribiendo; no cubre terminal ni Codex; rige al reinstalar; docs/archive/tasks/B139.md
- [x] B129 Evaluar el aislamiento de la terminal del builder (B129.1–B129.3) → no conviene aislar por Areas: Claude y Codex no permiten «solo estos archivos»; contener al repo sí se puede; en WSL2 `bwrap` solo se escapa vía Windows; el guard de B78 no actúa con el builder como subagente (según el código); repo ficticio, sin probar macOS ni red; docs/archive/tasks/B129.md
- [x] B127 Compactar la documentación → `flucastr-doctor --docs` sin hallazgos (antes 2), `docs/workflow.md` de 22 KB a 8 KB con copia íntegra en el historial, frase falsa sobre la v2 corregida y 73 pruebas del kit; las 4 fichas con código se quedan en `docs/tasks/`; no se revisó que los diagramas se dibujen
- [x] B137 Medir el efecto de B124 → sin ahorro demostrado: planner 2,9M (B125), 4,4M (B126), 0,3M (B138) y 1,0M (B128), contra 1,5–4M; tareas de tamaños distintos; por llamada, de ~112k a ~92k, pero el arranque bajó 18k por B136
- [x] B128 GitHub corre las pruebas del kit en cada PR → corrida en verde en la PR #341 (2 min; terminó después del merge) y en local el mismo comando falla con una prueba rota; en GitHub no se probó el rojo y nada impide mergear sin esperar la corrida
- [x] B138 Al agregar, cambiar o cerrar una tarea, el planner dice si conviene repriorizar (con propuesta) o si el orden queda igual, sin moverlo sin un sí → regla en la directiva de backlog, prueba nueva y 73 pruebas del kit; comprueba el texto, no que un modelo lo cumpla; rige al reinstalar
- [x] B126 Banco de 4 casos con modelo real para el builder de Claude, `medium` contra `high` (B126.1–B126.3) → 24 de 24 aceptadas, 0,15 USD; `medium` ~15 % más barato; casos demasiado fáciles para distinguirlos; el builder sigue en `high`; docs/tasks/B126.md
