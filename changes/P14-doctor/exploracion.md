# Exploración — P14-doctor

- `install.sh` carga adaptadores y al reinstalar llama a `uninstall.sh --keep-settings`; `tools/install/skills.sh` puede borrar copias marcadas antes de reemplazarlas. `--project` no es inocuo: demostrar seguridad también para archivos globales y otros proyectos. El manifiesto registra acciones realizadas, no todas las expectativas.
- `guardrails/permissions-hook.mjs` exporta `reglasAllowDelProyecto`; `decision` depende de HEAD limpio. `adapters/claude-code/install-progress-hook.sh comprobar` compara entradas actuales. `templates/AGENTS.project.md` define `idioma` y `repos`; `adapters/claude-code/agent-header.mjs` limita solo builder.
- El `verify` del kit no implementa `--help`: ejecutarlo a ciegas dispararía toda la suite (D-05). Faltan `tests/doctor/` y el comando doctor. `scripts/kit.mjs` despacha subcomandos; `tools/install/manifest.sh` registra por tipo y ruta; `tools/uninstall/project.sh` consume registros.
- Base local `main`, estado limpio antes de registros, remoto `origin` sin actualización comprobada. `planner.md` 8106 y `AGENTS.md` 6115 bytes. El manifiesto global incluye instalaciones de Claude, Pi, Codex y configuración del propio kit.
