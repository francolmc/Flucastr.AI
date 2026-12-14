# Notes — registros-proporcionales

## Historial del tramo 1
- La persona aplicó la corrección manual; A1 revisado contra el diff y evidencia, sin defectos de alcance; `kit-verificado` confirma fingerprint e0c4be0f5154. Las pruebas son estáticas, no acreditan sesión real. Escalera registra resolución del segmento 1.
- 3a (D-03): dos ejecuciones del builder fallaron por tamaño; el ajuste mínimo redujo SKILL.md de 6149 a 6140 bytes, pero el test de frase literal falló (30/31). `TMPDIR=/tmp ./verify` falló paso 8: falta «external dependencies and their reason» en skill; fingerprint 95193dbef97e. En ese momento A1 y A2 sin aceptación; Pi no ofrece escalada 3c.
- Falla antes 1.1: `node --test tests/planner-validation/decisiones-opcionales.test.mjs` — exit 1, 4/4 failed because both guides lacked the optional no-ID rule and registry-record requirement.
- Checkpoint segment 1: modified only `core/skills/plan-change/SKILL.md`, `core/skills/plan-change/references/records.md`, and the new English regression test; scope limited to segment 1.
- Step 1.3 blocked: its declared check failed twice due to `core/skills/plan-change/SKILL.md` exceeding 6144 bytes (6148, then 6149 after edits). Latest check had 25/26 tests pass; `sizes.test.mjs` reports 6149 bytes. No segment 2 work or Don Financio access.

## Historial tramo 2
- Primer intento: Verification falló dos veces en paso 17 por no terminar `Scope ampliable` con el placeholder; además faltaba el campo literal de ejemplo.
- Falla antes 2.3: `node --test tests/planner-validation/plantillas-decisiones-opcionales.test.mjs` tras añadir aserción nueva — exit 1, falló `/Concrete example of the expected result:/` sobre ambas plantillas; no fue por archivo o idioma ausente.
- Restaurados placeholder `<...>` y campo literal; comprobación 2.4 pasó 72/72, ambas plantillas 3064 bytes. Sin cambios del tramo 1 ni pruebas anteriores.
- Verification reintentado tras corrección falló dos veces en paso 23: falta `one line per class`; la frase actual `one per class` no satisface la prueba. Después del intento las plantillas idénticas miden 3072 bytes. Fingerprint e8bd48c4c023.

## Next action
La persona autorizó corrección mínima del planner (D-04); no cambiar backlog ni consultar Don Financio.
Memoria: ninguna
