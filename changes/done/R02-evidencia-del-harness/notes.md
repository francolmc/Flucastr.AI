# Notes — R02-evidencia-del-harness

## Estado
Revisión del planner: APPROVED, a la espera de Gate 2. ./verify del planner: exit 0, Fingerprint f27624af7388 (kit-verificado: ya verificado).
- A1: kit run y kit-escalera (DONE con puerta roja → devuelto, puerta_a con comando y exit) — tests/kit-run/run.mjs, tests/escalera/cli.test.mjs, 147/147 pasan.
- A2: builder+execute-plan = 11868 B (antes 13379, −1511); `kit.mjs close` 0 veces.
- A3: ./verify exit 0. A4: tests/kit-run/evidencia.test.mjs pasa.

## Hallazgos menores
- Fuera de Scope: core/contracts/states.md y tests/contracts/coherence.test.mjs (sincronizan frases citadas de execute-plan reescritas para ahorrar bytes).
- El comando de A1 del plan (`node --test <dir>/`) falla en Node 24 (trata el directorio como módulo); equivale a `node --test tests/escalera/*.test.mjs tests/kit-run/*.test.mjs tests/acceptance/kit-run.test.mjs`.
- El test CLI de DONE en kit-escalera acepta puerta|devuelto (débil pero cubre ambos casos).
- La línea `resultado: "puerta"` no altera `historial` (paso/relanzamientos null).
