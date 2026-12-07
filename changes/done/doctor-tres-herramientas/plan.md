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
segment: 6
continuity: continuous
type: code
memoria: 1
---
# doctor para Claude Code, Codex y Pi

## Goal
`kit doctor` revisa y repara Claude Code, Codex y Pi sin borrar ni pisar nada; `doctor` y `diagnose` dicen la verdad sobre la máquina y el proyecto.

## En simple
| tramo | qué entrega | estado |
|---|---|---|
| 1 | Reparar ya no borra Codex ni Pi | hecho |
| 2 | `doctor` revisa las tres herramientas | hecho |
| 3 | Reparar las tres sin pisar lo editado | hecho |
| 4 | Avisa si una herramienta no tiene el kit | hecho |
| 5 | `diagnose` informa bien | hecho |
| 6 | La marca de versión del proyecto sale de la carpeta de Claude | hecho |

Marca de versión: archivo pequeño que el kit deja en cada proyecto para saber qué instaló y distinguir lo antiguo de lo editado.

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
| 3 | A10 | done | `tramo-6.md` |

## Exploration
La marca está en `.claude/flucastr.lock.json`. La escribe `tools/install/lock.sh`, la lee y reescribe `runtime/kit-doctor.mjs` y la borra `tools/uninstall/project.sh`. La usa `tests/doctor/ayudas.mjs`.
La revisión a fondo del proyecto y su plan de actualización son otro cambio, posterior.
Superficie:
- Cambia: `runtime/kit-doctor.mjs`, `tools/install/lock.sh`, `tools/uninstall/project.sh`.
- Puede cambiar: `tests/doctor/**`, `core/contracts/doctor.md`.
- No tocar: `install.sh`, `uninstall.sh`, `guardrails/`, `adapters/`, `core/agents/`, `AGENTS.md`, `old/`, `changes/done/`.

## Decisions already taken
- D-02 a D-14 (tramos 1–5), D-15, D-16
Executor: builder, porque toca instalación y desinstalación; sin credenciales ni despliegue.

## Scope
Producto: las rutas de «Cambia».
Scope ampliable para pruebas: `tests/doctor/**`.
Scope ampliable para documentación: `core/contracts/doctor.md`.
Scope ampliable para registros del cambio: `changes/doctor-tres-herramientas/**`.
Toda prueba y comando fija `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` temporales. En las pruebas actuales solo cambia la ruta de la marca (`tests/doctor/ayudas.mjs` y el texto de su mensaje); ninguna comprobación se quita ni se relaja.

## Verification
`./verify` — salida 0 (≈5 min), una vez al final del tramo 6.

## Steps
Tramo 1 (done, A1–A2): ver `changes/done/doctor-tres-herramientas/tramo-1.md`.
Tramo 2 (done, A3–A4): ver `changes/done/doctor-tres-herramientas/tramo-2.md`.
Tramo 3 (done, A5): ver `changes/done/doctor-tres-herramientas/tramo-3.md`.
Tramo 4 (done, A6): ver `changes/done/doctor-tres-herramientas/tramo-4.md`.
Tramo 5 (done, A7–A9): ver `changes/done/doctor-tres-herramientas/tramo-5.md`.

Tramo 6 (done, A10): ver `changes/done/doctor-tres-herramientas/tramo-6.md`.

## Evidence

## Notes
- Evidencia y notas de los tramos 1–6: en `tramo-1.md` a `tramo-6.md`.
- Aislamiento obligatorio: la terminal define `CODEX_HOME` real; fija `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` antes de cualquier prueba o `./verify`.
- Revisión de los tramos 4 y 5: APPROVED (planner). `./verify` Fingerprint 4bb179112d6f vigente; sin líneas quitadas en pruebas; D-14 (builder) amplía D-13 solo para Claude Code.
- Revisión del tramo 6 y final: APPROVED (planner). `./verify` Fingerprint beb7d0d4d5a8; en pruebas previas solo cambió la ruta de la marca; migración y desinstalación comprobadas en carpetas aisladas. Menor, sin corregir: si la marca antigua es ilegible y no hay nueva, el mensaje nombra la ruta nueva.
