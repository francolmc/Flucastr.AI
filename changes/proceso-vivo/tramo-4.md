# Segment 4 — Total de tramos sin información falsa

A4: `kit estado` y `avance.md` muestran total para secciones consecutivas desde 1 que incluyen el activo; en otro caso muestran «total sin dato». Alcance: `observability/progress/{avance,linea}.mjs` y `tests/progress/{avance,linea}.test.mjs`.

## Evidence
- Primer intento devuelto: el extractor no reconocía `segment:`; la persona preservó el punto de control en f757345.
- Segundo intento devuelto: el extractor reconocía `segment:` fuera del frontmatter. Registros y revisiones en `plan.md`, `runs.jsonl` y `revision-tramo-4-{1,2}.txt`.
- Rescate mínimo 3a por planner: regresión reprodujo el fallo antes de usar el parser compartido de frontmatter. Pruebas del tramo 31/31; `TMPDIR=/tmp ./verify` pasó con huella f28f84a973d7 (17 pasos ejecutados, 23 reutilizados).
- Revisión APPROVED del tramo. No acredita evaluación en sesión real; B15.6 permanece pendiente.
