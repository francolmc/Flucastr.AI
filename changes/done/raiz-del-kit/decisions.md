# Decisions — raiz-del-kit

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Las instrucciones invocan `"<kit-root>/scripts/…"`; no se instala un lanzador `kit`. | Convención ya usada, sin depender del PATH; aprobado por la persona. | 2026-12-08 | active |
| D-02 | `kit run` y `kit-escalera` sin `--root` ni `--raiz` usan la carpeta actual. | Hoy usan la raíz del kit y no encuentran el plan del proyecto; aprobado por la persona. | 2026-12-08 | active |
| D-03 | Un fallo de `kit-nota` no detiene al builder, pero queda en Notes y en `note`. | El avance no debe perderse sin aviso; aprobado por la persona. | 2026-12-08 | active |
| D-04 | Primero los scripts; después instrucciones y prueba, con un tramo mecánico de más de tres archivos. | Unos 20 archivos de producto; aprobado por la persona. | 2026-12-08 | active |
| D-05 | Las dos entregas de D-04 viven en este mismo plan.md; la segunda queda `pending` en Coverage. | `cobertura.md` prohíbe un segundo plan; mismo orden y contenido. | 2026-12-08 | active |
| D-06 | El test del tramo 3 usa un plan que pasa review-plan sin avisos, para que el «Siguiente» impreso sea el del sello; la aserción de `tests/kit-run/preflight.test.mjs` pasa a la forma entre comillas. | Sin avisos de plan, preflight no imprime el «Siguiente» de sello; `tests/kit-run/**` está en el Scope ampliable. | 2026-12-08 | active |
