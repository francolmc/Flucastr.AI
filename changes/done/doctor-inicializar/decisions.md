# Decisions — doctor-inicializar

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | `--inicializar` (alias `--init`) solo muestra el plan; `--aplicar` (alias `--apply`) lo ejecuta, y `--fix` nunca mueve archivos. | La persona eligió ver el plan antes; el script no puede preguntar por stdin. | 2026-12-08 | active |
| D-02 | Se limpian solo OpenSpec y el kit v1; otros kits se añaden cuando aparezcan. | Elegido por la persona. | 2026-12-08 | active |
| D-03 | Si falta `verify`, la skill deja un plan borrador; la inicialización no lo construye. | Elegido por la persona. | 2026-12-08 | active |
| D-04 | Con `repos:` declarados en la raíz, el informe sigue por sección y no usa SIN INICIALIZAR. | La prueba A5 de `tests/doctor/doctor.test.mjs` exige sección por repo y salida 0 sin editarla; una raíz de espacio de trabajo no es un proyecto sin kit. | 2026-12-08 | active |
| D-05 | Un enlace simbólico en la ruta de un resto se informa como DUDOSO y no se sigue; `openspec/` sin firma y kit v1 con una carpeta sin firma también salen DUDOSO. | Lo pide el catálogo (sin seguir enlaces; las tres carpetas de v1 salen DUDOSO). | 2026-12-08 | active |
| D-06 | SIN INICIALIZAR reemplaza solo los hallazgos del proyecto de Claude Code y Codex; los globales, las líneas por herramienta y el código 3 se mantienen. | autónoma: es lo que ya piden A1 y los contratos a conservar. | 2026-12-08 | active |
| D-07 | En un proyecto sin el kit, el siguiente paso es siempre `--inicializar`, también con un EDITADO global; el código es 3 si queda un EDITADO y 1 si no. | autónoma: SIN INICIALIZAR es un hallazgo corregible; `--inicializar` no sobrescribe EDITADO, así que el código 3 sigue avisando. | 2026-12-08 | active |
| D-08 | `--inicializar --aplicar` instala el kit y crea `changes/.gitkeep`; no crea `AGENTS.md` ni `verify`, que completa la skill. | autónoma: el ejemplo del plan no los pide, y `verify` lo deja un plan borrador (D-03). | 2026-12-08 | active |
| D-09 | Los destinos en `old/` se validan antes de escribir (ruta madre enlace o no carpeta, destino existente, `old/v1` existente) y los restos se mueven por renombrado; v1 va por `install.sh --migrate`. | autónoma: rechazar sin cambios es lo que piden A5; `--migrate` ya hace la migración v1. | 2026-12-08 | active |
| D-10 | Con el proyecto ya inicializado y sin restos, `--aplicar` no instala y responde «nada que inicializar». | autónoma: repetir no cambia nada (A4). | 2026-12-08 | active |
| D-11 | La skill quita «el bloque OpenSpec» de `AGENTS.md` solo con aprobación de la persona; la carpeta `openspec/` ya está en `old/` por el script. | autónoma: el plan no dice dónde está el bloque; el único sitio que el script no toca y la skill sí puede editar es `AGENTS.md`. | 2026-12-08 | superseded by D-12 |
| D-12 | El agente ejecuta --inicializar, muestra el plan y solo con el sí de la persona ejecuta --aplicar; el bloque OpenSpec se quita, con aprobación, de AGENTS.md y de CLAUDE.md. | autónoma: es lo aprobado en A6, D-01 y el catálogo. | 2026-12-08 | active |
| D-13 | El planner corrige la frase «The planner does not run either» y la prueba nueva que la exigía (regla 1 de atascos). | autónoma: dos rechazos del mismo defecto; dos archivos en Scope, prueba vista fallar y verify completo. | 2026-12-08 | active |
