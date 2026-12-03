# Decisions — verify-reglas-deny-cache

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Definir los arrays de reglas deny fuera de `if paso 6` en vez de repetirlos en el paso 7. | Una sola fuente, sin tocar `migration.sh` ni los pasos que ya funcionan. | 2026-12-02 | active |
