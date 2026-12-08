# Exploración: observador de término en Claude Code

Pruebas: `node --test changes/observador-termino/repro/observador.test.mjs` (2026-12-08: 8 fallan, 1 control pasa).

## Causas
- S1: `ticket` absoluto no coincide con la ruta relativa (Claude y Pi).
- S2: el JSON con ruta de plan no trae tramo; `subagent-stop-hook.mjs` lo compara con `segment:`. Falla también con ruta relativa (agent-ae4cc663, 13:38:17).
- S3 y S4: el informe viaja en `SubagentHandback({message})`; el hook lee solo `last_assistant_message` (vacío). Sin plan declarado usa el único plan activo (`kit-run`, `partial`) o no registra nada.
- S4 real: `bymaweudx` y `bjnw7dbjm` imprimieron `EN_CURSO ... 570 s`; sus builders habían entregado a las 13:06:39 y 13:10:40.
- S5 (nuevo): el builder cierra turno mientras espera `./verify` en segundo plano; el hook lo trata como retorno. Hoy lo tapa la ambigüedad entre planes.
- S6 (nuevo): un mismo lanzamiento para varias veces; dos términos hacen que `kit-await` diga INVALIDO.

## Datos de la documentación (resumen de un lector, no cita verificada)
`SubagentStop` trae `agent_transcript_path`; con `SubagentHandback`, `last_assistant_message` no es el informe; `background_tasks` es de la sesión padre.

## Sin comprobar
No se capturó un payload real de `SubagentStop`; las transcripciones de las pruebas imitan la forma observada.

## Diseño propuesto
1. Plan y tramo salen del marcador `FLUCASTR-LAUNCH` (el primero de la transcripción, D-04); se elimina la búsqueda del «único plan activo».
2. El retorno es el último `SubagentHandback` posterior al marcador; si no hay, `last_assistant_message`.
3. Ruta absoluta dentro del proyecto equivale a la relativa; fuera, INVALIDO.
4. Un término por lanzamiento: gana la primera entrega.
5. Texto inválido con procesos propios pendientes: no bloquea ni registra.
6. Handback inválido: INVALIDO sin pedir corrección (la entrega ya cerró).

## Las tres herramientas
`node --test changes/observador-termino/repro/codex-pi.test.mjs` (3 fallan, 1 pasa).
- Codex con `kit run`: sin hook y sin comparar ruta ni tramo (lectura de `runtime/kit-run.mjs`); no le afectan.
- Codex con subagente (`scripts/kit-termino-codex.mjs`): fallan S1 y S2 («identidad incorrecta», sin registro). Se suma al arreglo: una sola regla de identidad en `tools/run/termination.mjs` para los tres adaptadores.
- Pi: falla S1; S2 pasa. El código permite dos términos (S6); no consta que Pi cierre dos veces.
- Sin lanzamientos reales en Pi ni Codex.

## Pendiente
Nada: decisiones en `decisions.md`; el plan manda sobre esta exploración.
