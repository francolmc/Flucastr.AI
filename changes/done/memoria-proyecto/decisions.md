# Decisions — memoria-proyecto

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | La memoria vive en `docs/memoria.md` de cada proyecto, versionada; se crea en la primera anotación, sin rellenar historia. | Opción A elegida por la persona; funciona sin servidor. | 2026-12-07 | active |
| D-02 | Dos tipos, `decision` y `aprendizaje`; una línea de hasta 200 caracteres; hasta 30 entradas y 3 por cambio. | Propuesta del planner para que releerla cueste poco. | 2026-12-07 | active |
| D-03 | Al cerrar, el planner propone de 0 a 3 entradas, la persona confirma y queda registrado en `notes.md` del cambio, también si no hay ninguna. | Opción A; «nada que guardar» debe distinguirse de un paso olvidado. | 2026-12-07 | active |
| D-04 | El olvido genera una advertencia en el preflight, nunca un bloqueo, y solo para planes marcados `memoria: 1` al sellarse. | El kit solo bloquea por cuatro causas; los cambios antiguos no deben avisar. | 2026-12-07 | active |
| D-05 | El builder no lee la memoria; `memory/lessons.md` y Memory-AI no cambian. | Alcance de la opción A. | 2026-12-07 | active |
| D-06 | `anotar` con tipo desconocido o texto que no se puede anotar (vacío, varias líneas, más de 200 caracteres, con secreto) sale 1 sin escribir; cambio no válido o uso sale 2. | Criterio A2 del plan: cada rechazo de Edge cases sale 1. | 2026-12-07 | active |
| D-07 | Repetir una entrada ya anotada para el mismo cambio sale 0, no duplica y deja la marca `anotada`. | Edge case del plan: repetir no duplica. | 2026-12-07 | active |
| D-08 | `sellarPlan` pone `memoria: 1` una sola vez en cada sello; el frontmatter no entra en `approved_hash`. | Criterio A4 del plan; `memoria: 1` marca los planes que avisan si se cierran sin registro. | 2026-12-07 | active |
