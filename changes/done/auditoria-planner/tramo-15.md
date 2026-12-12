# Tramo 15 — fuentes del progreso

**APPROVED** — A18 y D-22. La guía distingue los pasos declarados en avance/eventos, el estado registrado por tramo y la señal de kit-status; una casilla o comando no demuestra aceptación. Se preservan límites de reporte y no sondeo.

El primer builder devolvió DONE sin implementar; se devolvió. En el segundo intento implementó A18. La revisión detectó que «estado revisado por el harness» atribuía indebidamente revisión independiente a state.json: el planner corrigió dos líneas dentro de Scope (paso 3a), sin debilitar pruebas.

- Regresiones: 73/73; `TMPDIR=/var/tmp ./verify`: VERIFY OK, huella `8cdea5bfbc76`, 21 pasos ejecutados y 19 reutilizados; estado de aceptación contrastado.
- `kit check --segment 15`: A18 pasa; `kit close --modo-puerta-tramo`: exit 0.
- Las pruebas son estáticas y no demuestran todavía una sesión real. El resto del plan continúa parcial; antes de otro tramo se acuerda un corte orientado a resultados y un presupuesto de prueba.
