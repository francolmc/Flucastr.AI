# Tramo 12 — revisión DONE coherente

**APPROVED** — A15. `review-extras.md` remite a `workflow-detail.md` sin mantener la instrucción contradictoria para exit 3. Bajo riesgo conserva comprobación suficiente; alto riesgo conserva validación de huella y nivel.

El builder devolvió dos veces DONE sin retirar el párrafo contradictorio; la segunda devolución además afirmó una corrección inexistente. Conforme a `atascos.md` regla 1, el planner aplicó un parche mínimo en dos archivos: una aserción negativa y la sustitución del párrafo. La aserción falló por la sintaxis real antes de la corrección y pasó después; no se debilitó ninguna prueba.

- A15 y A14: 7/7; regresiones: 58/58.
- `TMPDIR=/var/tmp ./verify`: VERIFY OK, huella `09b033576b4f`, 20 pasos ejecutados y 20 reutilizados. Estado de aceptación contrastado para esa huella.
- `kit check --segment 12`: A15 pasa; `kit close --modo-puerta-tramo`: exit 0.
- Scope: sin archivos fuera; plan no comparable con base por no existir allí, advertencia acumulada de proporción pruebas/producto.
- Limitación: pruebas estáticas no demuestran una sesión real del planner. El plan global sigue parcial con 13 ítems pendientes.
