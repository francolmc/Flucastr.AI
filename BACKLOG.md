# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B165 Usar el kit nuevo en Don Financio y Memory-AI, corregir lo que detenga sin motivo y congelar la 1.0 → uso real sin paradas fuera de la lista de B158
  - [x] B165.1 El kit no deja avanzar dejando atrás una subtarea hecha sin aceptar y dice cómo aceptarla → prueba con repositorio temporal
  - [x] B165.2 Lo que regeneran las comprobaciones fuera de las áreas vuelve solo a como estaba y se informa → prueba con un archivo generado versionado
  - [x] B165.3 El modo directo no pregunta por la rama si la base está documentada → prueba del texto de las reglas
  - [x] B165.4 Una entrega aceptada de solo notas (comparación, capturas) no activa el freno de falta de avance → prueba que repite la secuencia de B65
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

- [x] B168 Entregas cortas (B168.1–B168.3): tras 3 encargos sin cambio de producto aceptado el kit rechaza el siguiente, lo ajeno a la comprobación se anota y no se persigue, y el planner de Pi usa `gpt-6.1-sol` → 78 archivos de prueba del kit; repositorios temporales, sin modelo real; instalado el 2026-12-30, sin ver en uso; [ficha](docs/archive/tasks/B168.md)
- [x] B167 README: qué es Flucastr, cómo se instala y usa, y diagramas de cómo decide (B167.1–B167.2) → enlaces, rutas, instalación en carpetas temporales, 3 diagramas analizados y aprobación de la persona usuaria; sin modelo real; [ficha](docs/archive/tasks/B167.md)
- [x] B166 Modo directo: «toma <ID> en modo directo» aprueba la tarea y no consulta hasta el final, salvo lo que sigue deteniendo (B166.1–B166.2) → todas las pruebas del kit, datos ficticios; sin modelo real; rige al reinstalar; contexto en `docs/project.md`; [ficha](docs/archive/tasks/B166.md)
- [x] B158 Menos paradas que requieren a la persona (B158.1–B158.6): tope 16 sin pedir comandos, notas viejas, mutaciones que solo informan, frenar solo lo que protege algo, petición literal y hacer desde aquí lo posible → pruebas del kit; sin modelo real; rige al reinstalar; uso real y congelar pasan a B165; contexto en `docs/project.md` y `docs/memory.md`; [ficha](docs/archive/tasks/B158.md)
- [x] B160 El planner hace solo cambios de hasta 100 líneas en 4 archivos (cambio pequeño) → pruebas del kit; sin modelo real; rige al reinstalar
