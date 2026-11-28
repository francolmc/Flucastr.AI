# Decisions — P08a-adapters-claude-code

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Usar un plan completo con tres tramos y ejecutor builder. | Solicitud explícita de la persona usuaria. | 2026-11-28 | active |
| D-02 | Dejar el modo predeterminado sin agregar variables; documentar la alternativa y dejar A3 manual, y si falla se agrega la variable en otro cambio. | Elegido por la persona; la evidencia de P01 está vacía. | 2026-11-28 | active |
| D-03 | El builder generado para Claude Code lleva maxTurns 150. | Elegido por la persona. | 2026-11-28 | active |
| D-04 | timeoutMs sale del agente generado para Claude Code y queda solo en Pi; core/agents/builder.md no cambia. | Pedido explícito de la persona usuaria. | 2026-11-28 | active |
