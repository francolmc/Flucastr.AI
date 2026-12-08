# Decisions — huella-contenido

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | La huella suma el contenido confirmado en HEAD sin changes/, no el identificador del commit. | La persona lo eligió: un merge sin cambios o un commit de solo planes no obliga a repetir verify. | 2026-12-08 | active |
| D-02 | tools/run/tree-fingerprint.mjs queda fuera de este cambio. | Es otra huella, usada dentro de una corrida de kit run, no para decidir si verify ya pasó. | 2026-12-08 | active |
