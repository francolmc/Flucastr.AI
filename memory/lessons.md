# Lecciones

Memoria corta del kit: el planner la lee al explorar y la poda al cerrar un cambio. El builder no la lee.

Promover: solo un fallo repetido en 2 o más cambios; cada lección cita la corrida de origen.
Preferir: un hook o una comprobación antes que una regla escrita.
Podar: al cerrar un cambio, quitar las lecciones que ya no se repiten o que un hook cubre.
Formato: una viñeta por lección, con dos líneas sangradas: `corrida: <cambio>/<tramo>@<fecha ISO>` y `repetida en: <cambio>, <cambio>`.
Límite: 30 lecciones. `node tools/check/lecciones.mjs memory/lessons.md` lo comprueba.

## Lecciones
