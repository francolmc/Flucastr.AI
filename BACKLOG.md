# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

## Should

- [ ] B133 Al vencer el tiempo, la revisión de mutaciones corta también los procesos de la suite → suite ficticia con un proceso hijo: termina en el límite y no quedan procesos
- [ ] B123 `flucastr-usage` muestra el costo por tarea aceptada, con los intentos fallidos → registros ficticios dan la cifra esperada
- [ ] B124 Tope de contexto por modelo, una sesión de planner por tarea y lecturas juntas en un paso → el aviso salta con cada tope (pruebas) y menos contexto por llamada en uso real
- [ ] B125 Tras un fallo comprobado, reintentar con más esfuerzo o un modelo mayor (después de B122) → lanzador simulado
- [ ] B126 Banco de 3–5 casos con modelo real (incluye dato faltante y contexto de sobra): éxito, costo y vueltas, para comparar esfuerzos y quitar reglas → informe; gasta tokens

## Could

- [ ] B127 Compactar `docs/workflow.md` y archivar fichas cerradas → `flucastr-doctor --docs` sin hallazgos
- [ ] B128 GitHub corre las pruebas del kit en cada PR → una prueba rota sale en rojo
- [ ] B129 Evaluar el aislamiento de la terminal del builder → informe con intento de escritura fuera de Areas
- [ ] B130 Nota de tropiezos al cerrar cada tarea → prueba del kit

## Won't

## Done

- [x] B132 La revisión de mutaciones sale con 2 si no corre ninguna y admite suites lentas, con 10 min por pasada y 25 en total (B132.1, B132.2) → suite ficticia de 70 s puntuada sin variables, suite rota con 2 y 65 pruebas del kit; sin modelo real; rige al reinstalar; el límite por pasada no corta los procesos hijos; docs/archive/tasks/B132.md
- [x] B131 Límites de alcance que el kit hace cumplir: `## Areas` fija tras `prepare`, 8 archivos y 300 líneas por encargo, subtareas nuevas visibles y tope del builder (B131.1–B131.4) → 65 pruebas del kit y mutaciones (16 de 20); sin modelo real; rige al reinstalar; Codex sin tope; docs/archive/tasks/B131.md
- [x] B122 El kit ejecuta las comprobaciones antes de aceptar un encargo y lo rechaza si fallan (B122.1–B122.3) → 62 pruebas del kit, mutación y un caso de punta a punta; sin modelo real; rige al reinstalar; un builder con terminal aún podría tocar `.git`; docs/archive/tasks/B122.md
- [x] B119 No empezar otra tarea con código sin commit de la anterior (`prepare` lo rechaza) → 61 pruebas del kit y 7 roturas deliberadas; sin modelo real, mutación automática ni reinstalar; los cambios pequeños no pasan por el freno; docs/archive/tasks/B119.md
- [x] B118 Un fallo ajeno a la tarea se anota aparte, no se persigue y se propone como tarea → 60 archivos de prueba del kit; solo texto, sin freno en código ni modelo real; docs/archive/tasks/B118.md
- [x] B121 Al cerrar una tarea sus encargos se borran (`flucastr-handoff close`) y su ficha se archiva (B121.1–B121.3) → 59 pruebas del kit y roturas deliberadas; sin modelo real ni reinstalar; que el planner lo ejecute sigue siendo texto; docs/archive/tasks/B121.md
- [x] B120 Partes pequeñas visibles en el backlog: un encargo solo usa un ID abierto, máximo 3 por subtarea (sustituye el freno de 3 sin validar) y subtareas escritas antes del primero (B120.1–B120.3) → 57 pruebas del kit y 11 roturas deliberadas; sin modelo real ni reinstalar; docs/archive/tasks/B120.md
- [x] B117 Tope de 8 encargos por tarea; solo la persona lo amplía, desde su terminal (B117.1–B117.3) → 55 pruebas del kit y 5 roturas deliberadas; sin modelo real ni reinstalar; docs/archive/tasks/B117.md
- [x] B116 Reinstalar borra lo que dejó la v2 fuera del kit (enlaces, agentes y comandos sin editar) → previous-version.test y ensayo sobre una copia
- [x] B115 El builder corre con el modelo y nivel de `models.conf` en Claude Code y Codex → builder-launch.test y ambas herramientas con modelo simulado
- [x] B114 En Pi el builder corre con el nivel configurado, el comando de encargos se encuentra y un cambio propio fuera de alcance no se consulta → handoff-command.test
- [x] B113 Menos tokens: medir consumo, menos pasos por encargo y aviso de sesión larga; ahorro sin medir en uso real; docs/archive/tasks/B113.md
  - [x] B113.1 `flucastr-usage` → cifras iguales a las medidas en Pi
  - [x] B113.2 `flucastr-handoff`, builder en primer plano → handoff-command.test
  - [x] B113.3 Aviso de sesión larga (no verificado en Codex) → context-notice.test
- [x] B112 Solo se deja una tarea sin terminar si la persona lo pide o está bloqueada por algo externo, anotando en su ficha qué falta; es texto, sin freno en código
- [x] B111 El planner se detiene menos: tras tres encargos sin validar cambia de enfoque solo, arregla lo pequeño y el kit le devuelve una vez el cierre si hubo trabajo del builder (falta verlo con un modelo real); docs/archive/tasks/B111.md
  - [x] B111.1 Freno sin aprobación de la persona → scope-strategy.test
  - [x] B111.2 `directives/delegating.md` y triage antes del primer encargo → pruebas del kit
  - [x] B111.3 Devolución única tras trabajo del builder → turn-handover.test y herramientas reales con modelo simulado
- [x] B110 Antes de aprobar una tarea, el planner dice qué se podrá probar, cuándo está terminada y qué puede impedir cerrarla (`directives/triage.md`; falta verlo con un modelo real); docs/archive/tasks/B110.md
