# Backlog

Reglas: `kit/directives/backlog.md`; qué debe ser el kit y detalle de cada tarea: `docs/definition.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B174 Scripts para lo repetido: crear encargo, capturar pantalla y `Evals:` → pruebas con proyecto ficticio
- [ ] B175 Seguridad: OWASP Top 10 vigente en cada tarea → prueba de reglas y un encargo de ejemplo
- [ ] B176 Calidad: mutación y complejidad con herramientas del proyecto → proyecto ficticio con una prueba débil detectada
- [ ] B177 Memoria con índice, notas atómicas y búsqueda, y estándares reutilizables → búsquedas con respuesta conocida
- [ ] B178 Adopción: proyecto nuevo, con código o con kit antiguo → un proyecto ficticio de cada tipo
- [ ] B165 Usar el kit en proyectos reales y congelar la 1.0 → tres tareas pequeñas en 1–2 intentos, menos de US$1 y sin paradas del kit

## Should

- [ ] B179 Guías de arquitectura, forma de desarrollo y pruebas para planner y builder → lectura solo cuando aplican
- [ ] B180 Búsqueda de memoria por significado, opcional → encuentra notas que la búsqueda por palabras no
- [ ] B181 Entornos de prueba completos con Docker Compose → levantar, comprobar y bajar un proyecto ficticio

## Could

- [ ] B150 Contener la terminal del builder al repositorio (ver B129)

## Won't

## Done

- [x] B182 Reintento: las pruebas que dejó rotas un intento sin aceptar (bloqueado, interrumpido o relevado) ya no cuentan como "ya fallaban antes" → proyecto ficticio que rechaza el reintento y todas las pruebas del kit, sin modelo real; no cubre subtareas nuevas tras dividir ni un registro borrado con `clear`; rige al reinstalar; contexto en `docs/project.md`
- [x] B173 Contexto (B173.1–B173.6): el planner guarda el estado y compacta (Pi y Claude Code), y el builder pasa el relevo sin contar como fallo → pruebas del kit y sesiones reales en Pi (compactación y relevo vistos) con datos ficticios y topes bajados; en Claude Code solo se vio llegar el aviso al builder; Codex sigue con el aviso; rige al reinstalar; contexto en `docs/project.md` y `docs/memory.md`
- [x] B172 Auditoría y costos (B172.1–B172.3): promedio por sesión y últimas 10, registro de intentos, aceptadas al primer intento, causas y costo por tarea aceptada; corrige que los builders de Pi no se contaban → pruebas con datos ficticios y una corrida de solo lectura sobre registros reales; el registro empieza al instalar; contexto en `docs/project.md` y `docs/memory.md`
- [x] B171 Un solo flujo y límites que avisan (B171.1–B171.5): lo escrito fuera de lo encargado se acepta con motivo, los encargos grandes avisan, tres intentos y plantilla de investigación → todas las pruebas del kit, datos ficticios; sin modelo real; rige al reinstalar; contexto en `docs/project.md` y `docs/memory.md`
Lo cerrado y lo descartado: [`docs/backlog-archive.md`](docs/backlog-archive.md).
