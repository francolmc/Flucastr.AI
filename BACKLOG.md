# Backlog

Reglas: `kit/directives/backlog.md`; qué debe ser el kit y detalle de cada tarea: `docs/definition.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B172 Auditoría y costos: saber si el kit cumple → informe con registros locales existentes y ficticios
  - [ ] B172.1 Promedio por sesión y últimas 10 contra el promedio → prueba con sesiones ficticias de las tres herramientas
  - [ ] B172.2 Registro local de cada intento y su resultado, sin textos ni secretos → prueba con rechazo, aceptación y cierre
  - [ ] B172.3 Resumen: aceptadas al primer intento, causas y costo por tarea → prueba con registro ficticio
- [ ] B173 Contexto: compactar al 60 % o al cerrar, y relevo del builder al 70 % → pruebas sin modelo y una sesión real en Pi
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

- [x] B171 Un solo flujo y límites que avisan (B171.1–B171.5): lo escrito fuera de lo encargado se acepta con motivo, los encargos grandes avisan, tres intentos y plantilla de investigación → todas las pruebas del kit, datos ficticios; sin modelo real; rige al reinstalar; contexto en `docs/project.md` y `docs/memory.md`
Lo cerrado y lo descartado: [`docs/backlog-archive.md`](docs/backlog-archive.md).
