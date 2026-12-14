# Decisions — lock-preflight-verificado

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Trabajar solo en la copia limpia y no acceder a Don Financio. | La persona limitó el alcance y actualizó esta copia tras integrar el margen. | 2026-12-14 | active |
| D-02 | Permitir con aviso solo marca regular nueva o modificada sin preparar, sin modificarla; bloquear staging, borrado, cambio de tipo, renombrado y otros archivos. | Comportamiento acordado previamente para B14. | 2026-12-14 | active |
| D-03 | Conservar los intentos y cambios parciales anteriores sin alterarlos; comprobar nuevamente la implementación sobre la base integrada. | No ocultar el atasco y evitar reinicios opacos. | 2026-12-14 | active |
