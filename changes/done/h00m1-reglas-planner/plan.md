---
status: done
format: 2
cobertura: 1
branch: feature/h00m1-reglas-planner
base: main
repos: [.]
executor: builder
segment: 1
type: docs
approved_hash: b99d8762840cc27b
---
# h00m1-reglas-planner

## Goal
Hacer que el planner resuelva atascos dentro de las autorizaciones existentes y formule solicitudes cerradas con recomendación.

## Request
1. Añadir tres reglas sobre defectos repetidos, alcance inicial y mensajes de detención, con enlace y sin aumentar el tamaño del planner.
2. Mantener presupuestos y confirmaciones de la escalera, registrar la discrepancia y ejecutar los cuatro criterios pedidos.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | Tres reglas y presupuestos (A1) | done | segment 1 |
| 2 | Enlace y tamaño (A2) | done | segment 1 |
| 3 | Pruebas de contratos (A3) | done | segment 1 |
| 4 | Verificación completa y Notes (A4) | done | segment 1 |

## Exploration
`planner.md` pesa 7283 bytes. La búsqueda `rg` identifica las referencias existentes y sus consumidores: `core/agents/planner.md` (reglas y enlace), `core/references/planner/workflow-detail.md`, `paused-and-interrupted.md` y `review-extras.md` (revisión y escalera); `core/skills/plan-change/references/rules.md` (ejecutor), `docs/como-funciona.md` y `docs/kit-run.md` (documentación), `tests/escalera/reglas.test.mjs` (comprobaciones de escalera). Se consultan como contexto; no se editan. `tests/context-size/*.test.mjs` y `tests/contracts/*.test.mjs` comprueban tamaño y contratos. La discrepancia y líneas están en `notes.md` y se conservarán en Notes.

## Decisions already taken
- D-01, D-02, D-03.
- Executor: builder, porque el cambio añade reglas de comportamiento sin prueba rápida que las cubra; criterios, contexto, comprobaciones y límites son accesibles, sin credenciales ni despliegue.

## Scope
- `core/references/planner/atascos.md`: nueva referencia de reglas.
- `core/agents/planner.md`: una sola línea de enlace y compensación de bytes.
- `tests/context-size/*.test.mjs`, `tests/contracts/*.test.mjs`: solo pruebas de tamaño o contrato que citen frases de planner.md, si es necesario para preservar comprobaciones.
- `changes/h00m1-reglas-planner/`: plan, decisiones, notas y evidencia.
- No tocar `builder.md`, `execute-plan`, `review-extras.md`, `workflow-detail.md`, `paused-and-interrupted.md` ni los demás consumidores identificados. No debilitar pruebas.

## Verification
`./verify` — ejecución completa, sin opciones; esperar `VERIFY OK` (duración dependiente del entorno).

## Steps
### Segment 1 — Story: reglas explícitas para resolver atascos
Files: `core/references/planner/atascos.md`, `core/agents/planner.md` (pruebas permitidas solo si hace falta).
WHEN el planner encuentra defectos repetidos, prepara alcance o se detiene THEN aplica las reglas sin rebasar presupuestos ni confirmaciones.
Dependencies: escalera y contratos existentes; no modificar sus archivos. Contracts to keep: límites actuales, confirmaciones exigidas y frases comprobadas por pruebas. Paths likely to change: solo los del Scope; no mover ni archivar. Ejemplo: dos rechazos iguales producen parche mínimo autorizado o solicitud de confirmación recomendada, nunca un relanzamiento idéntico.
Acceptance:
- A1: `atascos.md` tiene máximo 40 líneas y tres reglas numeradas; check `grep -c '^[0-9]\.' core/references/planner/atascos.md`; expect 3 o más.
- A2: `planner.md` apunta a `atascos.md` en una sola línea; check `wc -c core/agents/planner.md`; expect 7283 o menos.
- A3: pruebas de tamaño y contrato; check `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs`; expect exit 0.
- A4: verificación completa; check `./verify`; expect `VERIFY OK`.
TODO:
- [ ] Crear `core/references/planner/atascos.md` en inglés, con línea inicial que preserve dos ejecuciones automáticas por ticket más paso 3c (A1). Check: `wc -l core/references/planner/atascos.md`; expect ≤ 40.
- [ ] En `core/references/planner/atascos.md`, regla 1: dos rechazos consecutivos por el mismo defecto no relanzan igual; nivel superior solo si la escalera lo permite sin preguntar, o parche exacto mínimo con `executor: planner`; si se exige confirmación, respetarla y formularla según regla 3; avisar después en una línea (A1). Check: revisión manual; expect regla completa.
- [ ] En `core/references/planner/atascos.md`, regla 2: antes del plan buscar con grep docs, pruebas y llamadores que mencionen el comportamiento y declarar archivos y motivos en Scope; si faltan a mitad, pedirlos todos juntos (A1). Check: revisión manual; expect regla completa.
- [ ] En `core/references/planner/atascos.md`, regla 3: al detenerse dar en un mensaje fallo, recomendación y respuesta exacta necesaria; nunca A/B sin recomendación (A1). Check: revisión manual; expect regla completa.
- [ ] Añadir una sola línea de referencia en `core/agents/planner.md` y compensar bytes si crece, preservando contratos (A2). Check: `wc -c core/agents/planner.md`; expect ≤ 7283 y enlace por grep.
- [ ] Ejecutar pruebas de `tests/context-size/sizes.test.mjs` y contratos (≈1 min) (A3). Check: `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs`; expect exit 0.
- [ ] Ejecutar `./verify` completo (duración dependiente del entorno); esperar `VERIFY OK` (A4).
Segment verification: `test "$(grep -c '^[0-9]\.' core/references/planner/atascos.md)" -ge 3 && test "$(wc -c < core/agents/planner.md)" -le 7283 && node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` — nivel 1; exit 0; cubre A1, A2 y A3. A4 se verifica al final con `./verify`.

## Evidence
- TODO 1: `wc -l core/references/planner/atascos.md` → 5 (≤ 40); first line preserves two automatic runs per ticket and conditional step 3c.
- TODO 2: revisión manual de la regla 1 confirma que impide relanzar sin cambios, respeta escalera/confirmaciones y limita al parche exacto con `executor: planner` autorizado; incluye aviso en una línea.
- TODO 3: revisión manual de la regla 2 confirma búsqueda de docs, pruebas y callers con declaración de archivos/motivos en Scope y solicitud conjunta de omisiones.
- TODO 4: revisión manual de la regla 3 confirma fallo, recomendación y respuesta exacta en un mensaje; prohíbe opciones A/B sin recomendación.
- TODO 5: `test "$(wc -c < core/agents/planner.md)" -le 7283 && grep -n 'atascos.md' core/agents/planner.md` → pasó; `planner.md` mide 7235 bytes y la línea 12 ordena seguir `core/references/planner/atascos.md`.
- TODO 6 (A3): `node --test tests/context-size/*.test.mjs tests/contracts/*.test.mjs` → pasó, 14/14; verificación de segmento pasó: grep ≥ 3, `planner.md` ≤ 7283 bytes y 14/14.
- TODO 7 (A4): `./verify` → `VERIFY OK`; Fingerprint: c4c8cdb8ada7.

## Notes
- APPROVED: A1–A4 revisados; D-01–D-03 respetadas. Evidencia y decisión de cierre pendientes de revisión de la persona.
- Devuelto: defecto — tramo 1 — core/agents/planner.md:11, A2: la referencia no identifica la ruta ni ordena aplicar las reglas.
- Revisión solicitó precisar A2: la referencia previa no indicaba ruta ni obligaba a aplicar las reglas. Se corrigió la línea 12 para seguir `core/references/planner/atascos.md`; se compactó la lista de referencias preservando `Mejora sugerida` y los nombres de referencias para respetar el límite.
- `./verify --cambios` falló inicialmente en 8t porque la compactación omitió `Mejora sugerida`; se restauró esa frase y la repetición pasó. No se alteraron contratos ni comprobaciones.
- `core/agents/planner.md:53` y `core/references/planner/workflow-detail.md:13` limitan a dos ejecuciones automáticas por ticket; la segunda es el único relanzamiento automático.
- `core/references/planner/paused-and-interrupted.md:17`, :27–41 mantiene ese presupuesto y permite un paso 3c adicional condicionado.
- `core/references/planner/review-extras.md:9` indica hasta dos relanzamientos, discrepando de los tres archivos anteriores; fuera de Scope.
- Checkpoint segmento 1: creados `core/references/planner/atascos.md`, enlace compacto y compensación de bytes en `core/agents/planner.md`; `./verify --cambios`, verificación del segmento y `./verify` pasaron. La discrepancia existente queda documentada y sin cambios.
