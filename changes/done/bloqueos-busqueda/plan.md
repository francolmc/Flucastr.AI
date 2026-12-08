---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/bloqueos-busqueda
base: main
repos: [.]
executor: builder
segment: 1
type: code
memoria: 1
approved_hash: ded95ce0fb820cce
---
# Secretos en rutas de Git e historia para el builder

## Goal
El hook bloquea leer un secreto como `rev:ruta` y el builder puede usar `git log` y `git show`. La excepción de búsquedas se abandona: todo lo demás queda como en `main`.

## Request
1. Quitar los bloqueos por palabras sueltas del kit (hook y reglas deny).
2. Permitir `git log` y `git show` al builder.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | A1, A2, A4, A5 | dropped | D-13, aprobado por la persona |
| 1 | A3 | done | segment 1 |
| 2 | A6 | done | segment 2 |

## Exploration
Superficie:
- Cambia: `guardrails/permissions-hook.mjs`.
- Puede cambiar: los archivos que vuelven a `main` (ver *Scope*).
- No tocar: `core/`, `changes/kit-run/runs.jsonl`.

## Decisions already taken
- D-13
- Executor: builder, because no es un cambio pequeño (toca seguridad).

## Scope
- Vuelven exactamente a `HEAD`: `guardrails/hook-decidir.mjs`, `guardrails/deny-claude.mjs`, `adapters/claude-code/install-rules.sh`, `tests/permissions-v2.test.mjs`, `tests/verify-niveles/reglas-deny.test.mjs`, `tools/verify/migration.sh`, `tools/verify/project-permissions.sh`, `docs/reglas-deny.md`, `AGENTS.md`.
- Quedan como `HEAD` más A3: `guardrails/permissions-hook.mjs`, `tests/permissions-contract/hook-decision.test.mjs`.
- Ya construido, sin tocar: `core/agents/builder.md`, `core/contracts/scope.md`, `tests/contracts/coherence.test.mjs`.

## Verification
`./verify` — sale 0 (≈7 min).

## Steps
### Segment 1 — Story: solo queda la mejora de secretos
Context: `guardrails/permissions-hook.mjs:155` (`esSecreto`). El árbol tiene sin commit una excepción de búsquedas rechazada dos veces (`changes/bloqueos-busqueda/historial.md`). Para devolver un archivo, escribe sobre él la salida de `git show HEAD:<ruta>`; no uses `restore`, `checkout` ni `stash`. Empieza por `guardrails/hook-decidir.mjs`: es el hook activo de este repo.
Edge cases: `git show HEAD:.env` y `git diff HEAD~1:.env` → `deny`; `git show HEAD:README.md` → `normal`; `git log --grep "merge"` vuelve a `deny`.
Contracts to keep: ningún caso de prueba que exista en `HEAD` cambia (C3 incluido); la única diferencia en `guardrails/` es el ancla de `esSecreto`, que acepta `:`.
Concrete example of the expected result: `git diff --stat HEAD -- guardrails/` muestra un archivo y una línea.
Do not touch: `core/`, `tests/contracts/coherence.test.mjs`, `changes/kit-run/runs.jsonl`.
Files: `guardrails/permissions-hook.mjs`
WHEN un agente intenta leer un secreto de la historia por su ruta THEN el hook lo bloquea (A3).
Acceptance:
- A3: `git show HEAD:.env` y `git diff HEAD~1:.env` dan `deny`; check with `node --test tests/permissions-contract/hook-decision.test.mjs`; expect exit 0. Falla antes: `node --test tests/permissions-contract/hook-decision.test.mjs`; esperado exit distinto de 0
TODO:
- [ ] 1.1 Devuelve a `HEAD` los once archivos de *Scope*, incluidos `guardrails/permissions-hook.mjs` y su prueba. Check: `git status --short`; expect solo quedan los tres de `core/` y su prueba, y `runs.jsonl`.
- [ ] 1.2 Añade el caso A3 en `tests/permissions-contract/hook-decision.test.mjs`; pega el fallo en Notes. Check: `node --test tests/permissions-contract/hook-decision.test.mjs`; expect exit distinto de 0.
- [ ] 1.3 En `guardrails/permissions-hook.mjs`, `esSecreto` reconoce la ruta tras `:` (A3). Check: `node --test tests/permissions-contract/hook-decision.test.mjs`; expect exit 0.
Segment verification: `node --test tests/permissions-contract/hook-decision.test.mjs tests/permissions-contract/hook-shell.test.mjs tests/permissions-contract/hook.test.mjs tests/permissions-v2.test.mjs` — level 1; exit 0; covers A3.

### Segment 2 — Story: el builder lee historia (hecho)
Context: `core/agents/builder.md:19`; ya revisado.
Edge cases: ninguna escritura nueva.
Contracts to keep: la frase coincide con el contrato.
Concrete example of the expected result: la regla 3 nombra `log` y `show`.
Do not touch: todo; el tramo está cerrado.
Files: `core/agents/builder.md`
Acceptance:
- A6: la regla 3 incluye `log` y `show` y coincide con el contrato; check with `node --test tests/contracts/coherence.test.mjs`; expect exit 0. Falla antes: `node --test tests/contracts/coherence.test.mjs`; esperado exit distinto de 0
TODO:
- [x] 2.1 Actualiza `core/agents/builder.md`. Check: `node --test tests/contracts/coherence.test.mjs`; expect exit 0.
Segment verification: `node --test tests/contracts/coherence.test.mjs tests/context-size/sizes.test.mjs` — level 1; exit 0; covers A6.

## Evidence
- 1.1: `git status --short` → quedan solo `core/agents/builder.md`, `core/contracts/scope.md`, `tests/contracts/coherence.test.mjs`, `changes/kit-run/runs.jsonl` y `changes/bloqueos-busqueda/`; `git --no-pager diff --stat HEAD` de los once archivos de *Scope* vacío.
- 1.2: `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 1 (distinto de 0, como se esperaba); salida en Notes.
- 1.3: `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 0, pass 23, fail 0.
- Segment verification: `node --test tests/permissions-contract/hook-decision.test.mjs tests/permissions-contract/hook-shell.test.mjs tests/permissions-contract/hook.test.mjs tests/permissions-v2.test.mjs` → exit 0, tests 69, pass 69, fail 0 (cubre A3).
- Verification del plan: `./verify` → exit 0, VERIFY OK, 40 pasos, `Fingerprint: cef092494898`.

## Notes
- Falla antes de A3 (tras 1.2, antes de 1.3): `node --test tests/permissions-contract/hook-decision.test.mjs` → exit 1; pass 22, fail 1: «A3: rutas secretas tras ':' en comandos de Git dan deny», `AssertionError`, `false !== true` en `esSecreto("HEAD:.env")`.
- Método: la *Context* pide `git show HEAD:<ruta>`, y el builder no tiene `show` entre sus lecturas de Git. Los once archivos se devolvieron a `HEAD` aplicando la inversa de cada tramo de `git diff HEAD` con la herramienta de edición; comprobado con `git diff HEAD` vacío. Copia previa de los once: `/tmp/claude-1000/bloqueos-respaldo`.
- Orden: `kit-nota start 1.1` se anotó después de ejecutar el paso 1.1.
- Checkpoint segmento 1: archivos cambiados: `guardrails/permissions-hook.mjs` (`esSecreto`: ancla `(^|\/)` → `(^|[\/:])`, una línea) y `tests/permissions-contract/hook-decision.test.mjs` (caso A3 al final, +7 líneas). `git --no-pager diff --stat HEAD -- guardrails/` muestra un archivo y una línea. Check de segmento: exit 0, 69/69. Rutas fuera de Scope: ninguna. Decisiones nuevas: ninguna; se aplica D-13.
- Se corrió `./verify --cambios` antes (VERIFY OK) como comprobación previa; la Verification declarada es `./verify`, y ya se corrió completa con exit 0 (ver Evidence).
- `changes/kit-run/runs.jsonl` sigue modificado como al inicio; el builder no lo editó a mano. Segmento 2 no tocado.
- Revisión final del planner: APPROVED. `guardrails/` difiere de `main` en una línea que solo amplía lo bloqueado; sin hallazgos que devuelvan A3 o A6. Verificación citada: `Fingerprint: cef092494898`. Sin tercera revisión independiente.
