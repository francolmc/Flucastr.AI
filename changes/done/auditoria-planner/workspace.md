# Exploración: preparación de workspace

## Hallazgos contrastados

- `core/skills/define-project/SKILL.md` pregunta siempre repo o workspace y conserva el propósito en `docs/proyecto.md`, junto con público, MVP, exclusiones, decisiones y repos; `templates/proyecto.md` contiene esas secciones. No se ha demostrado una sesión real.
- La misma skill prohíbe crear repos hijos en la definición, pero su apartado de workspace condiciona la pregunta de raíz propia a una raíz sin `.git` **con** hijos `.git`. Un workspace declarado nuevo, todavía sin hijos, queda sin instrucción explícita para decidir la raíz; no se deduce que deba convertirse en repo ni ejecutar `git init`.
- `core/skills/prepare-project/SKILL.md` define workspace como raíz sin `.git` y también permite que la persona inicialice allí un repo. Esa definición puede dejar de identificar el mismo workspace después de la inicialización. Debe distinguirse el tipo declarado de la presencia de Git en la raíz; la detección es evidencia, no autorización ni elección del tipo.
- Las skills ya exigen preguntar antes de Git, delegar `git init` a la persona y preservar repos hijos. `prepare-project` indica que la raíz enlaza sus instrucciones y no las mueve ni reescribe. No debe cambiarse eso.
- Línea base focalizada: `node --test tests/planner-validation/empty-project.test.mjs tests/planner-validation/git-pr.test.mjs tests/doctor/skill-inicializar.test.mjs`: 16/16 pasan. Son pruebas estáticas, no una sesión real.

## Evaluación

A. **Recomendada:** aclarar el flujo para workspace declarado incluso sin hijos, distinguir raíz con o sin Git, y conservar decisión explícita de la persona. Tras `git init` solo la persona lo ejecuta; los hijos se excluyen de la raíz cuando corresponda y sin sobrescribir reglas existentes. Proteger con pruebas y preservar aprobación de definición e inicialización. No crear repos hijos automáticamente ni cambiar el CLI de doctor.

B. Mantener las instrucciones actuales y documentar la ambigüedad. Menor costo inmediato, pero deja una transición sin guía y una definición contradictoria.

C. Cambiar detección o inicialización automática. Mayor alcance y riesgo, y podría sustituir decisiones del usuario; no se recomienda.

Los requisitos de respaldo del propósito en `docs/proyecto.md` ya están expresados; esta exploración no afirma que todo el ciclo de documentación esté resuelto. Backlog, verificación multirrepo y evaluación real continúan pendientes.
