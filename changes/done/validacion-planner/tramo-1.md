# Tramo 1 — revisión

A1: aprobado. El cierre solicita a la persona abrir el PR; `define-project` y `prepare-project` solicitan `git init` y esperan confirmación.

Evidencia: prueba de regresión falló antes de la corrección; `node --test tests/planner-validation/git-pr.test.mjs tests/context-size/sizes.test.mjs` pasó 12/12; `./verify --cambios` pasó 40 pasos, fingerprint `f92b56f76ab1`.
