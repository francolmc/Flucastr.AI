# Tramo 1 — revisión

- A1 y A2: prueba focalizada ejecuta el 5d real y confirma regresión en copia sin aislamiento; 1 prueba, 0 fallos (D-01, D-02).
- A3: `TMPDIR=/tmp ./verify --sin-cache`: 40 pasos, exit 0; `Fingerprint: 5380bf65c22f` (D-02). `kit-verificado estado --nivel aceptacion`: huella coincidente.
- Revisión: el diff de producto queda en Scope; no se cambiaron pruebas existentes. La regresión nueva se ejecuta por separado; `TMPDIR` dentro de Git aún falla en paso 13.
