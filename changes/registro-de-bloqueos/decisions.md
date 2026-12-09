# Decisions — registro-de-bloqueos

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Se registran decisiones deny/ask del hook de permisos y comandos Bash fallidos (PostToolUseFailure, incluye rechazos del sandbox). | La persona eligió la opción recomendada. | 2026-12-09 | active |
| D-02 | El registro es por proyecto en `.flucastr/logs/eventos.jsonl` (ya ignorado por git). | La persona eligió la opción recomendada. | 2026-12-09 | active |
| D-03 | El comando se guarda redactado y truncado a 200 caracteres, con `redactar`/`truncar` ya existentes. | La persona eligió la opción recomendada; evita duplicar la lista de secretos. | 2026-12-09 | active |
| D-04 | Repositorio único: un plan en la raíz de este repo. | La persona lo confirmó. | 2026-12-09 | active |
| D-05 | Las pruebas nuevas van en `tests/kit/registro-*.test.mjs` (las corre el paso 28) y no se edita `verify`. | Evita tocar el contrato de verificación. | 2026-12-09 | active |
| D-06 | El hook de fallos se fija desde `install.sh` con la función `instalar_hook_fallos_claude` (llama a `install-fallo-hook.sh`), sin envoltorio aparte. Su retirada al desinstalar requiere un caso `hook-fallos` en `tools/uninstall/project.sh`, fuera del Scope; hasta entonces `./verify --cambios` paso 6 falla. | El plan lista los archivos de instalación en `install.sh`; sin ese caso el hook queda en `settings.local.json` tras desinstalar. | 2026-12-09 | active |
| D-07 | autónoma: se añade `tools/uninstall/project.sh` al Scope y un paso 2.4 con el caso `hook-fallos)`, copia de `hook-progreso)`. | El builder quedó bloqueado OUT_OF_SCOPE: sin ese caso el hook no se retira al desinstalar (A4) y `./verify --cambios` falla en el paso 6. Reversible y no toca acceso ni datos. | 2026-12-09 | active |
