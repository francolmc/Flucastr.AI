# Flucastr.AI

Harness que corre sobre Claude Code, Codex y Pi. Reinicio desde cero (v3); la v2 está en `main` y en el tag `kit-v1`. Detalle y decisiones: `docs/project.md`.

## Reglas

- La conducta del planner (qué archivos puede editar, qué registra y cuándo confirma) está en `kit/directives/planner.md`; el backlog, en `kit/directives/backlog.md`; los topes de tamaño y los modelos, en `kit/directives/budget.md` y `kit/models.conf`. Las reglas de abajo son las de este proyecto.
- Los agentes no hacen commit, push, PR, merge ni despliegue: lo hace la persona usuaria.
- No se leen `.env`, llaves ni credenciales (`.env.example` sí).
- Git permitido: crear la rama del cambio con `git switch -c <prefijo>/<nombre>` (`feature/`, `fix/`, `chore/`, `docs/`).
- Dos clases de archivos: lo del kit va dentro de `kit/` (se instala y vale para cualquier proyecto); lo de la raíz (`BACKLOG.md`, `AGENTS.md`, `docs/`) es el control de este proyecto. No mezclarlos; `kit/` no puede depender de los archivos de la raíz.
- `docs/handoffs/` no se versiona (`.gitignore`): handoffs e informes son locales y el planner los borra al cerrar la tarea, sin commit ni rama aparte. Lo duradero va a la ficha y al backlog.
- Mantener el proyecto pequeño: no añadir estructura, reglas ni pruebas hasta que hagan falta.
- Al iniciar una sesión de planner, leer «Dónde estamos» en `docs/workflow.md`; al cambiar o cerrar una tarea que figure ahí, actualizarlo.
- Validación de integraciones: priorizar pruebas deterministas sin modelo ni credenciales para la lógica y su conexión con cada herramienta, por igual. No exigir pruebas reales por defecto; hacerlas cuando haya una razón concreta y declarar los límites de lo comprobado.
- Idioma: nombres de archivos y carpetas siempre en inglés; la lógica del kit (agentes, directivas, scripts) en inglés; el contenido que lee la persona (backlog, `docs/`) en el idioma de la persona usuaria (aquí, español).

Tests: for f in kit/tests/*.test.mjs; do node "$f" || exit 1; done
Docs: docs/workflow.md
