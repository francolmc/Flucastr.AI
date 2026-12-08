# Decisions — modo-ticket

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | El modo ticket se soporta solo con `kit run`; la ruta de subagentes queda declarada como no soportada. | La persona hará el piloto con Codex. | 2026-12-08 | active |
| D-02 | El alcance del ticket N es la unión de los archivos de los tickets 1..N; las exclusiones valen solo del ticket actual. | Elección de la persona: cambio pequeño, aunque el ticket 2 podría tocar un archivo del 1 sin que la puerta lo marque. | 2026-12-08 | active |
| D-03 | `format: 3` no se arregla ahora; `review-plan` avisa si tiene `tickets/` y el piloto usa `format: 2` con un tramo por ticket. | Elección de la persona: ningún plan usa `format: 3`. | 2026-12-08 | active |
| D-04 | `review-plan` compara los comandos `check with` de cada tramo con el `Acceptance` de su ticket. | Elección de la persona: evita gastar corridas por errores de copia. | 2026-12-08 | active |
| D-05 | De la carpeta `tickets/` el sello cubre solo `ticket-*.md`. | La evidencia y las notas las escribe el builder durante la ejecución. | 2026-12-08 | active |
