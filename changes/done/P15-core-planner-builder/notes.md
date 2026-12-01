# P15-core-planner-builder

## Done
- Tramos 1–12 cerrados y cambio archivado. `./verify` externo OK (38 pasos, Fingerprint: ec1e344fb652).
- Después de ese `./verify`: una ruta corregida en `docs/como-funciona.md`; suites focalizadas en exit 0.

## Pending
- Para otro cambio: el redactor compartido no oculta `--client-secret`, `--access-token`, contraseñas en JSON, `Authorization: token x` ni lo que sigue al espacio en `clave=a b`. D-20: mediciones de `luna-reviewer` no comparables. El hook registró en otro plan (`changes/kit-run/`).
- `tests/kit-evidence/` fuera de `./verify`. Sin confirmar: los cuatro defectos frecuentes de `core/contracts/return.md`.
- Menores: tramos 2–6; tramo 8 (`docs/kit-run.md:74`); tramos 8–9 (`kit check` sin comandos por tramo); `kit-await` `PEGADO` falso; informe rechaza 26 líneas de terminación; A11 espera tres tramos reales.

## Next action
- La persona hace commit, push y PR hacia `main`.
