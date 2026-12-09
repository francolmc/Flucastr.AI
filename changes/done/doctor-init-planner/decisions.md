# Decisions — doctor-init-planner

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El doctor acepta solo `--init` y `--apply`, sin alias en español; sustituye la D-01 de doctor-inicializar. | La persona lo aprobó; es el estándar de `estandarizar-ingles`. | 2026-12-08 | active |
| D-02 | Sin `.flucastr/lock.json` el planner carga `doctor`; ante `SIN INICIALIZAR` ofrece inicializar. | La persona pidió que el planner use el doctor. | 2026-12-08 | active |
| D-03 | El agente aplica `--init --apply` solo tras el sí; si el sandbox lo niega, entrega el comando completo. | La persona lo aprobó. | 2026-12-08 | active |
| D-04 | Las demás opciones en español y los nombres de archivos y funciones quedan para otro cambio; `AGENTS.md` y `docs/memoria.md` los corrige el planner al cierre. | Cambiarlas toca comandos en uso; el builder no edita esos documentos. | 2026-12-08 | active |
| D-05 | Los `Falla antes` pasan a búsquedas de texto que fallan antes de editar; las pruebas nuevas se ven fallar en 1.1 y 2.1. | autónoma: las pruebas ya existían y pasaban antes de editar, así que el comando original no podía fallar. | 2026-12-08 | active |
