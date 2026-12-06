# Decisions — h02a-reconstruir-caso

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Usar `git archive` y `git init` en el script nuevo, sin `git worktree` ni llamar a `prepararCopia`. | Evitar cambios en el `.git` fuente y respetar el Scope. | 2026-12-02 | active |
| D-02 | Exigir destino existente vacío, marcador con hash completo y limpieza sin seguir enlaces. | Proteger los datos preexistentes y conservar trazabilidad. | 2026-12-02 | active |
