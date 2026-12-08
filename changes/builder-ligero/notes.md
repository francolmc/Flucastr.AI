# Notas — builder-ligero

- Código revisado y APPROVED en `feature/builder-ligero`, sin commit.
- Antes de instalar: 4 corridas del 2026-12-08 (Claude Code 2.1.339, Flucastr.AI) arrancan en 35630 tokens de mediana, con `skill_listing` de 31761 caracteres.
- La persona usuaria reinstala con `bash install.sh --project "/home/franco/Codes/flucastr/Flucastr.AI"` y reinicia Claude Code.

## Prueba real (la hace el planner)
Lanzar el subagente `builder` con `Plan: changes/builder-ligero/plan.md` y `Branch: feature/builder-ligero` (el plan ya está `done`: debe volver enseguida sin cambiar nada). En su `.jsonl` de `~/.claude/projects/<proyecto>/<sesión>/subagents/`, mirando solo tipos y tamaños:
1. devuelve su línea JSON (`done` o `blocked`);
2. no hay adjunto `skill_listing`;
3. tiene el procedimiento `execute-plan`;
4. arranca por debajo de 35630 tokens.
Si falla algo, no se hace commit y se revierte. Esa corrida es deliberada: no cuenta en las 30.

- 2026-12-07: reinstalado. Primera corrida sin reiniciar: no concluyente. Devolvió `blocked` y tenía `execute-plan`, pero la lista de herramientas diferidas era la misma de antes (126, con WebFetch y WebSearch), señal de que la sesión seguía con la definición antigua. Arranque 35780.

## Next action
Evidencia aprobada y memoria anotada. Falta el commit y PR de la persona usuaria. Tras unas 30 corridas: `node scripts/usage.mjs --builder --since 2026-12-09` contra `linea-base.md`.
Memoria: anotada
