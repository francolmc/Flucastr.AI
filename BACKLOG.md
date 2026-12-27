# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

## Should

- [ ] B127 Compactar `docs/workflow.md` y archivar fichas cerradas → `flucastr-doctor --docs` sin hallazgos

## Could

- [ ] B129 Evaluar el aislamiento de la terminal del builder → informe con intento de escritura fuera de Areas
- [ ] B130 Nota de tropiezos al cerrar cada tarea → prueba del kit

## Won't

## Done

- [x] B137 Medir el efecto de B124 → sin ahorro demostrado: planner 2,9M (B125), 4,4M (B126), 0,3M (B138) y 1,0M (B128), contra 1,5–4M; tareas de tamaños distintos; por llamada, de ~112k a ~92k, pero el arranque bajó 18k por B136
- [x] B128 GitHub corre las pruebas del kit en cada PR → corrida en verde en la PR #341 (2 min; terminó después del merge) y en local el mismo comando falla con una prueba rota; en GitHub no se probó el rojo y nada impide mergear sin esperar la corrida
- [x] B138 Al agregar, cambiar o cerrar una tarea, el planner dice si conviene repriorizar (con propuesta) o si el orden queda igual, sin moverlo sin un sí → regla en la directiva de backlog, prueba nueva y 73 pruebas del kit; comprueba el texto, no que un modelo lo cumpla; rige al reinstalar
- [x] B126 Banco de 4 casos con modelo real para el builder de Claude, `medium` contra `high` (B126.1–B126.3) → 24 de 24 aceptadas, 0,15 USD; `medium` ~15 % más barato; casos demasiado fáciles para distinguirlos; el builder sigue en `high`; docs/tasks/B126.md
- [x] B125 Tras un fallo comprobado, `prepare` avisa y el reintento usa un builder más capaz: Sonnet en Claude, `gpt-6.1-terra` en Codex y Pi (B125.1, B125.2) → lanzadores y repositorios simulados, pruebas del kit; sin modelo real ni efecto medido en éxito o costo; rige al reinstalar; docs/archive/tasks/B125.md
- [x] B136 Planner y builder de Claude arrancan sin la lista de skills ni los conectores (`FLUCASTR_FULL=1` los recupera) → 70 pruebas del kit y sesión real: primera llamada del planner de 32.520 a 17.729 tokens; una medición, sin encargo real a un builder; también quedan fuera los MCP del proyecto; rige al reinstalar; docs/archive/tasks/B136.md
- [x] B124 El aviso de contexto usa un tope por modelo y el planner recibe la instrucción de juntar lecturas y sugerir sesión nueva (B124.1, B124.2) → pruebas del kit (69 archivos) y mutaciones 2 de 2; sin modelo real; ahorro sin medir (B137); rige al reinstalar; docs/archive/tasks/B124.md
- [x] B134 `flucastr-usage` cambia de tarea solo con señales de trabajo (comandos del encargo, escribir el handoff, crear la rama) → registros ficticios en los tres arneses, suite del kit e informe real sin `T1`–`T9`; la exploración previa al encargo queda en `-` o en la tarea anterior; comandos del kit en carpetas de prueba sí cuentan; rige al reinstalar; docs/archive/tasks/B134.md
- [x] B135 La revisión de mutaciones prueba cada cambio con el `## Check` del encargo y usa la batería completa solo para los que sobreviven → batería ficticia y revisión real de este cambio: 11 de 11 detectados en 299 s, todos sin la batería completa (caso favorable: cada sobreviviente suma unos 2 min); instalada; docs/archive/tasks/B135.md
- [x] B123 `flucastr-usage` muestra el costo por tarea, con los intentos fallidos, y si quedó aceptada (B123.1, B123.2) → registros ficticios en los tres arneses y suite del kit; estimación a tarifa estándar, no factura; el reparto por tarea sigue las menciones; sin contraste con una factura; rige al reinstalar; docs/archive/tasks/B123.md
- [x] B133 Al vencer el tiempo o recibir Ctrl+C, SIGTERM o cierre de terminal, la revisión de mutaciones corta todo el grupo de procesos de la suite (2 s de margen ante señales) → suites ficticias y pruebas del kit; mutantes 4 de 7 y luego un caso más; sin suite real colgada ni macOS; quedan vivos lo que la suite separe en otra sesión y, si termina bien, un proceso con la salida redirigida; rige al reinstalar
- [x] B132 La revisión de mutaciones sale con 2 si no corre ninguna y admite suites lentas, con 10 min por pasada y 25 en total (B132.1, B132.2) → suite ficticia de 70 s puntuada sin variables, suite rota con 2 y 65 pruebas del kit; sin modelo real; rige al reinstalar; el límite por pasada no corta los procesos hijos; docs/archive/tasks/B132.md
- [x] B131 Límites de alcance que el kit hace cumplir: `## Areas` fija tras `prepare`, 8 archivos y 300 líneas por encargo, subtareas nuevas visibles y tope del builder (B131.1–B131.4) → 65 pruebas del kit y mutaciones (16 de 20); sin modelo real; rige al reinstalar; Codex sin tope; docs/archive/tasks/B131.md
- [x] B122 El kit ejecuta las comprobaciones antes de aceptar un encargo y lo rechaza si fallan (B122.1–B122.3) → 62 pruebas del kit, mutación y un caso de punta a punta; sin modelo real; rige al reinstalar; un builder con terminal aún podría tocar `.git`; docs/archive/tasks/B122.md
- [x] B119 No empezar otra tarea con código sin commit de la anterior (`prepare` lo rechaza) → 61 pruebas del kit y 7 roturas deliberadas; sin modelo real, mutación automática ni reinstalar; los cambios pequeños no pasan por el freno; docs/archive/tasks/B119.md
