# Decisions — P16-permisos-y-sandbox

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Trabajar solo en el repositorio actual. | La persona aceptó la opción recomendada. | 2026-12-01 | active |
| D-02 | Simplificar la rama allow del hook eliminando la dependencia incondicional de `verificacion/rapida.mjs`, conservando la comprobación de los scripts identificables contra HEAD. | El archivo no lo crea el kit y su exigencia impide autorizar comandos legítimos; la persona aceptó la recomendación. | 2026-12-01 | active |
| D-03 | Generar únicamente reglas de comandos declarados sin añadir comodines de argumentos por runner. | Evita ampliar permisos a argumentos potencialmente peligrosos; la persona aceptó la recomendación. | 2026-12-01 | active |
| D-04 | Ejecutar `./verify` completo una sola vez, al final, dentro de la sesión real de Claude con sandbox. | Resuelve la contradicción entre pedir verify en el primer tramo y reservar una sola ejecución para el final. | 2026-12-01 | superseded by D-05 |
| D-05 | Autorizar una segunda ejecución completa de `./verify` dentro del sandbox real de Claude, tras corregir el fallo de la primera. | La persona dio su autorización expresa tras conocer el fallo del paso 5c y la corrección parcial. | 2026-12-01 | superseded by D-07 |
| D-06 | Ampliar el Scope a `tools/run/tree-fingerprint.mjs` y sus pruebas, y relanzar al builder para corregir el fallo. | La huella lee el árbol anfitrión y la exclusión del proyecto simulado no arregla el EACCES observado; la persona autorizó la ampliación. | 2026-12-01 | active |
| D-07 | Autorizar una tercera ejecución completa de `./verify` en sandbox, tras preparar y comprobar el entorno de prueba. | La persona autorizó expresamente otra ejecución y pidió hacerla bien. | 2026-12-01 | superseded by D-08 |
| D-08 | Autorizar una cuarta ejecución completa de `./verify` en sandbox tras corregir el fallo del paso 6. | La persona dio autorización expresa después de la prueba focal del escenario 8. | 2026-12-01 | superseded by D-09 |
| D-09 | El planner ejecuta directamente la validación pendiente y una quinta ejecución completa de `./verify` en sandbox. | La persona respondió «resuélvelo tú, no se lo pases al builder» a la propuesta de validación y quinta ejecución. | 2026-12-01 | active |
| D-10 | Aceptar para A5 la evidencia de sesiones separadas y cerrar con la limitación documentada. | La persona aprobó expresamente la excepción tras revisar el resultado. | 2026-12-01 | active |
