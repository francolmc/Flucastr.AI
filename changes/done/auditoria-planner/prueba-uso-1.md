# Prueba de uso 1 — cambio sencillo

Prueba sintética autorizada: un solo planner, carpeta temporal `/var/tmp/prueba-planner-zJtNH0`, sin datos personales, sin Git y sin kit inicializado. Petición: cambiar el saludo del programa de «Hola, visitante.» a «Hola, amiga.». Presupuesto acordado: 10 minutos y USD 1 orientativo, sin garantía de corte automático; consumo exacto pendiente de medición.

El planner detectó la ausencia de Git y kit y preguntó si era un solo directorio y si podía omitir la inicialización. El supervisor confirmó ambas respuestas, conocidas por ser una prueba sintética. El planner cambió solo `saludo.py`, reportó el comando y explicó que `saludo.txt` no se usa. El supervisor ejecutó `python3 /var/tmp/prueba-planner-zJtNH0/saludo.py` y obtuvo `Hola, amiga.`; no hay carpeta `.git`.

Esto demuestra un cambio sencillo en un directorio sintético sin Git con una decisión respondida por el supervisor; no demuestra el flujo con Git, verificación compleja, builder o la experiencia de la persona frente al intercambio. Pendiente: la persona valora claridad y utilidad; no ampliar automáticamente la prueba.
