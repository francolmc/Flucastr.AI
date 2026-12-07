---
status: done
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/doctor-tres-herramientas
base: main
repos: [.]
executor: builder
segment: 5
continuity: continuous
type: code
memoria: 1
---
# doctor para Claude Code, Codex y Pi

## Goal
`kit doctor` revisa y repara Claude Code, Codex y Pi sin borrar ni pisar nada; `doctor` y `diagnose` dicen la verdad sobre la máquina y el proyecto.

## Request
1. `doctor` revisa Claude Code, Codex y Pi.
2. `--fix` repara las tres sin pisar lo editado.
3. La marca de versión sirve para cualquier herramienta.
4. Corregir los dos fallos de `diagnose`.
5. Los avisos de `diagnose` corresponden a la herramienta usada.
6. El planner ejecuta `doctor` en las tres.
7. Leer `Acceptance:` también en los permisos.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 2 | A1, A2 | done | `tramo-1.md` |
| 1 | A3 | done | `tramo-2.md` |
| 6 | A4 | done | `tramo-2.md`; falta la prueba manual de la persona |
| 2 | A5 | done | `tramo-3.md` |
| 1 | A6 | done | `tramo-4.md` |
| 4 | A7, A8 | done | `tramo-5.md` |
| 5 | A9 | done | `tramo-5.md` |
| 7 | A7 | done | `tramo-5.md` |
| 3 | — marca de proyecto fuera de `.claude/` | pending | segment 6 |

## Exploration
Reproducido en instalaciones aisladas: con el kit solo en Claude y las carpetas de Codex y Pi presentes, `doctor` dice «no instalada». `diagnose` no reconoce `- Acceptance:` (la etiqueta de la plantilla) y avisa que faltan `bwrap` y `socat` estando en `/usr/bin`. El hook de permisos tampoco lee `Acceptance:`. `guardrails/deny-codex.mjs` la ignora igual, pero ahí no cambia ninguna regla.
La revisión a fondo del proyecto y su plan de actualización son otro cambio, posterior.
Superficie:
- Cambia: `runtime/kit-doctor.mjs`, `runtime/doctor/herramientas.mjs`, `core/skills/diagnose/scripts/diagnose.mjs`, `guardrails/permissions-hook.mjs`.
- Puede cambiar: `tests/doctor/**`, `tests/diagnosis-suggests/**`, `tests/permissions-v2.test.mjs`, `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/skills/diagnose/SKILL.md`, `docs/como-funciona.md`.
- No tocar: `guardrails/deny-codex.mjs`, `install.sh`, `uninstall.sh`, `tools/`, `adapters/`, `core/agents/`, `AGENTS.md`, `old/`, `changes/done/`.

## Decisions already taken
- D-02 a D-11 (tramos 1–3), D-12, D-13
Executor: builder, porque no es pequeño y toca permisos; sin credenciales ni despliegue.

## Scope
Producto: las rutas de «Cambia».
Scope ampliable para pruebas: `tests/doctor/**`, `tests/diagnosis-suggests/**`, `tests/permissions-v2.test.mjs`.
Scope ampliable para documentación: `core/skills/doctor/SKILL.md`, `core/contracts/doctor.md`, `core/skills/diagnose/SKILL.md`, `docs/como-funciona.md`.
Scope ampliable para registros del cambio: `changes/doctor-tres-herramientas/**`.
Toda prueba y comando fija `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` temporales. Se agregan casos; las aserciones actuales no se cambian.

## Verification
`./verify` — salida 0 (≈5 min), una vez al final del tramo 5.

## Steps
Excepción de tamaño: dos tramos con bordes de tres herramientas y registro de tres tramos cerrados.

Tramo 1 (done, A1–A2): ver `changes/doctor-tres-herramientas/tramo-1.md`.
Tramo 2 (done, A3–A4): ver `changes/doctor-tres-herramientas/tramo-2.md`.
Tramo 3 (done, A5): ver `changes/doctor-tres-herramientas/tramo-3.md`.
Tramo 4 (done, A6): ver `changes/doctor-tres-herramientas/tramo-4.md`.
Tramo 5 (done, A7–A9): ver `changes/doctor-tres-herramientas/tramo-5.md`.

## Evidence

## Notes
- Evidencia y notas de los tramos 1–5: en `tramo-1.md` a `tramo-5.md`.
- Aislamiento obligatorio: la terminal define `CODEX_HOME` real; fija `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` antes de cualquier prueba o `./verify`.
- Revisión de los tramos 4 y 5: APPROVED (planner). `./verify` Fingerprint 4bb179112d6f vigente; sin líneas quitadas en pruebas; D-14 (builder) amplía D-13 solo para Claude Code.
- Sello retirado al mover los tramos 4 y 5; se sella de nuevo con el sí del tramo 6.
