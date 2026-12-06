# Pruebas de lanzador inconsistentes con límite actual

Resuelta en `changes/done/conciliar-lanzador/plan.md`: 18 pruebas del lanzador pasan, el paso 13 las ejecuta y `./verify --sin-cache` pasó con fingerprint ab6cd1b1f920. Se conserva a continuación el diagnóstico histórico.

Durante la comprobación de la política D-06, `node --test tests/kit-run/lanzador.test.mjs` salió 1: 16 pasan y 2 fallan. No se ejecutaron modelos reales.

- `tests/kit-run/lanzador.test.mjs:250`: espera tres corridas de un builder inactivo; el registro muestra dos (una inicial y un relanzamiento).
- `tests/kit-run/lanzador.test.mjs:309`: espera `builder-1-3.log`; el resultado usa `builder-1-2.log` tras las dos corridas actuales.
- `tools/run/escalera.mjs` fija `MAX_RELANZAMIENTOS = 1`; `tests/escalera/reintentos.test.mjs` verifica explícitamente dos corridas y ninguna tercera. No se modificaron ni las pruebas fallidas ni el producto al detectar el fallo.
- La verificación completa anterior pasó, pero no basta para afirmar que esta ejecución explícita de las pruebas del lanzador pasa. Investigar cobertura real del paso de verify sin inferirla.
- `docs/kit-run.md` aún contiene `< 2` en el diagrama y «máximo dos en total» en la explicación; contrastar la escalera y paso 3 antes de corregir para no borrar la distinción entre relanzamientos automáticos y la escalada aprobada.

Siguiente: plan con alcance explícito para conciliar contrato, expectativas y documentación; conservar cobertura y sensibilidad, sin debilitar pruebas de aceptación. No cerrar `changes/limpieza-kit/` hasta resolver y verificar.
