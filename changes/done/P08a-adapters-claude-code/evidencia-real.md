# Evidencia de lanzamientos reales — P08a

Pendiente de ejecución y datos de la persona usuaria. Las pruebas automáticas no sustituyen estos lanzamientos. Capturar `desde` antes de cada lanzamiento, ejecutar el plan aprobado y esperar con `kit-await`, repitiendo solo EN_CURSO con la misma marca. Registrar si llegó al resultado sin pedir «continúa», junto con el registro y la salida observados.

## A3: lanzamientos reales en modo predeterminado (Claude Code)

Cinco lanzamientos con el modo predeterminado (sin `CLAUDE_CODE_FORK_SUBAGENT`). El planner debe continuar solo en los cinco.

| Lanzamiento | Plan/tramo y desde | Resultado y evidencia | ¿Continuó sin «continúa»? | Intervención |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## Filas opcionales: primer plano

Solo si se prueba la alternativa `"env": { "CLAUDE_CODE_FORK_SUBAGENT": "0" }` en `.claude/settings.local.json`. No es requisito para DONE.

| Lanzamiento | Plan/tramo y desde | Resultado y evidencia | ¿Continuó sin «continúa»? | Intervención |
|---|---|---|---|---|
| P1 | | | | |

## A6: tope bajo temporal y SubagentStop

Con un `maxTurns` bajo temporal (no se deja en el repo), anotar si `SubagentStop` registra el término y qué ve el planner.

| Prueba | ¿SubagentStop registró? | ¿Qué vio el planner? | Observaciones |
|---|---|---|---|
| A6 | | | |

## Instrucciones

- Una celda vacía no equivale a aprobación.
- A3 y A6 son revisión manual de la persona usuaria; no bloquean DONE.
- Si A3 falla en el modo predeterminado, la alternativa de primer plano se agrega en otro cambio (D-02).
