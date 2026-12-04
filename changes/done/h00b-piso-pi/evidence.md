# Evidencia — h00b-piso-pi

- Ticket 1, prueba previa: `node --test tests/compaction/piso-kit.test.mjs` → exit 1 esperado: el caso de éxito devolvió 2 antes de existir el subcomando.
- Ticket 1: `node --test tests/compaction/piso-kit.test.mjs tests/structure/wrappers.test.mjs` → 8/8, exit 0; `node --test tests/kit/kit.test.mjs` → 22/22, exit 0.
- Antes de añadir el caso de variable ausente: `./verify --cambios` → `VERIFY OK`, fingerprint `3aadd0d37321`; dejó de corresponder al árbol al añadir ese test.
- `sha256sum` de los dos archivos previos coincide con `notes.md`. Revisión A4/A6: cumple D-03, D-04 y D-07.
- Ticket 2, A1/A2/A3: revisión manual de `notes.md` y `docs/investigaciones/piso-pi.md`, D-01/D-02; Pi 1.8.0, planner 6833, builder 5616 tokens de entrada en primera llamada; sin herramientas ni compactación. Procedimientos distinguen ambas mediciones.
- A5: stdout de `node scripts/resolver.mjs ventanas` SHA-256 `de6f2441b35dd1be68e167f30f5008554318ef9adacf276ed81c8e9caeb4c3c2`, exit 1 por avisos; coincide con línea base. `./verify --cambios` y `./verify`: exit 0, `VERIFY OK`, Fingerprint `7d0cc035b2d5`.
- A6: las dos huellas coinciden con `notes.md` después de ambas verificaciones; `git diff --check` exit 0. No se editaron `models.json`, reservas ni ventanas.
