# Backlog

Reglas: `kit/directives/backlog.md`; mapa: `docs/workflow.md`.

## Must

- [ ] B169 Recortar el kit: lleva el control sin trabar; cada entrega se analiza juntos y elimina lo que reemplaza → tres tareas pequeñas de Don Financio, cada una en 1–2 intentos, menos de US$1 estimado y sin paradas del kit
  - [x] B169.7 Borrar archivos ya cerrados y que el cierre no los vuelva a acumular → menos de 170 archivos versionados, pruebas del kit en verde y sin enlaces rotos
  - [x] B169.1 Un solo freno: tras dos fallos el líder para, explica y propone dividir, sin comandos para la persona → prueba que repite las secuencias de B65; los frenos por conteo ya no están
  - [x] B169.2 Cada encargo pide una sola cosa en lenguaje claro y el reintento conoce el informe anterior → prueba: un encargo de 4 escenarios se rechaza y el reintento nombra el informe anterior (datos ficticios)
  - [x] B169.3 Anotar en el backlog o la ficha durante la construcción no rechaza la entrega → prueba con registros editados durante la construcción
  - [x] B169.8 Aceptar sin exigir la revisión de mutaciones, que queda opcional → prueba: aceptar sin haberla corrido
  - [x] B169.9 El tope de tamaño avisa y no rechaza; fuera el comando de terminal → prueba con una entrega grande ficticia
  - [x] B169.4 Lo visual: una captura y decide la persona, sin comparaciones exhaustivas → una revisión real en Don Financio
  - [x] B169.5 Memoria corta: la ficha y el contexto del proyecto se reescriben, con tope que avisa → prueba con una ficha y un `project.md` pasados de tamaño que muestran el aviso (datos ficticios)
  - [x] B169.6 Quitar el registro de eventos (`dev-events`) → no quedan sus archivos ni su activación y las pruebas pasan
  - [x] B169.10 Quitar `flucastr-quality` (mutaciones y duplicados) y sus reglas → pruebas en verde, sin referencias y medida antes y después
  - [x] B169.11 Pedir el commit y la rama en una sola parada → prueba del texto de la regla
  - [x] B169.12 El cierre borra las capturas de la tarea → prueba con un repositorio temporal
- [ ] B165 Usar el kit nuevo en Don Financio y Memory-AI, corregir lo que detenga sin motivo y congelar la 1.0 → uso real sin paradas fuera de la lista de B158
  - [x] B165.1 El kit no deja avanzar dejando atrás una subtarea hecha sin aceptar y dice cómo aceptarla → prueba con repositorio temporal
  - [x] B165.2 Lo que regeneran las comprobaciones fuera de las áreas vuelve solo a como estaba y se informa → prueba con un archivo generado versionado
  - [x] B165.3 El modo directo no pregunta por la rama si la base está documentada → prueba del texto de las reglas
  - [x] B165.4 Una entrega aceptada de solo notas (comparación, capturas) no activa el freno de falta de avance → prueba que repite la secuencia de B65

## Should


## Could

- [ ] B147 Relevo del builder: al llenarse frena, deja hecho y pendiente, y sigue uno limpio
- [ ] B150 Contener la terminal del builder al repositorio (ver B129)

## Won't

- [ ] B170 La revisión de mutaciones no deja procesos encendidos — la revisión se quitó (B169.10)
- [ ] B152 GitHub: impedir el merge sin las pruebas en verde — no compensa la espera en cada PR; las pruebas ya corren en cada uno
- [ ] B159 Cada rechazo dice cómo salir — dentro de B169.1
- [ ] B161 Editar registros no hace fallar `accept` — dentro de B169.3
- [ ] B162 Revisar y quitar reglas — dentro de B169.6

## Done

- [x] B168 Entregas cortas (B168.1–B168.3): tras 3 encargos sin cambio de producto aceptado el kit rechaza el siguiente, lo ajeno a la comprobación se anota y no se persigue, y el planner de Pi usa `gpt-6.1-sol` → 78 archivos de prueba del kit; repositorios temporales, sin modelo real; instalado el 2026-12-30, sin ver en uso
- [x] B167 README: qué es Flucastr, cómo se instala y usa, y diagramas de cómo decide (B167.1–B167.2) → enlaces, rutas, instalación en carpetas temporales, 3 diagramas analizados y aprobación de la persona usuaria; sin modelo real
- [x] B166 Modo directo: «toma <ID> en modo directo» aprueba la tarea y no consulta hasta el final, salvo lo que sigue deteniendo (B166.1–B166.2) → todas las pruebas del kit, datos ficticios; sin modelo real; rige al reinstalar; contexto en `docs/project.md`
- [x] B158 Menos paradas que requieren a la persona (B158.1–B158.6): tope 16 sin pedir comandos, notas viejas, mutaciones que solo informan, frenar solo lo que protege algo, petición literal y hacer desde aquí lo posible → pruebas del kit; sin modelo real; rige al reinstalar; uso real y congelar pasan a B165; contexto en `docs/project.md` y `docs/memory.md`
- [x] B160 El planner hace solo cambios de hasta 100 líneas en 4 archivos (cambio pequeño) → pruebas del kit; sin modelo real; rige al reinstalar
