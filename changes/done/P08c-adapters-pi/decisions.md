# Decisions — P08c-adapters-pi

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El alcance es un único repositorio. | Confirmación de la persona usuaria. | 2026-11-29 | active |
| D-02 | Una medición real inconcluyente detiene el trabajo sin interpretarla como fallo. | Confirmación de la persona usuaria. | 2026-11-29 | active |
| D-03 | Ante un retorno inválido la compuerta solicita una sola corrección; si sigue inválido permite el cierre y registra INVALIDO. | Evita un bucle y conserva el contrato de término. | 2026-11-29 | active |
| D-04 | El planner lanza y controla el builder instrumentado; el builder prepara la sonda sin lanzar subagentes anidados. | El lanzamiento real desde el planner está disponible y evita exigir anidamiento. | 2026-11-29 | active |
