# Decisions — verify-aislamiento-5d

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Aislar Git en 5d y conservar los cambios y exclusiones existentes. | La persona confirmó el enfoque propuesto y se evita alterar datos previos. | 2026-12-06 | active |
| D-02 | Ejecutar 5d real bajo Git temporal y verify completo con TMPDIR fuera de Git. | Las pruebas del paso 13 presuponen un temporal sin repositorio padre y la regresión debe probar el bloque real. | 2026-12-06 | active |
