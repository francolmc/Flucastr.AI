---
status: in progress
format: 2
branch: feature/P21-prueba
repos: [.]
executor: builder
segment: 1
continuity: continuous
type: code
---
# Prueba de línea de estado (fixture)

## Steps
### Segment 1 — Story: prueba
- [ ] Primer paso. Check: `node uno.mjs`; expect exit 0 (A1).
- [ ] Segundo paso. Check: `node dos.mjs`; expect exit 0 (A1, A2).
- [ ] Tercer paso. Check: `./verify --cambios`; expect exit 0 (A2).
### Segment 2 — Story: otra
- [ ] Paso del segundo tramo. Check: `node tres.mjs`; expect exit 0 (A3).
