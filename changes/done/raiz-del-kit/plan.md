---
status: in progress
format: 2
cobertura: 1
avance: 1
tramo-listo: 1
prueba-primero: 1
branch: fix/raiz-del-kit
base: main
repos: [.]
executor: builder
segment: 3
continuity: continuous
type: code
approved_hash: fb3e329f7d3ab016
memoria: 1
---

# Los comandos del kit funcionan desde otro proyecto

Excepción de tamaño: tres tramos con pruebas nuevas más las filas de la segunda entrega.
Revisión: fin de historia

## Goal

Entrega 1 (scripts): invocados por su ruta completa desde otro proyecto, también con espacios en la ruta del kit, los comandos responden y usan ese proyecto. Las instrucciones y su prueba son la entrega 2.

## Request

1. Reproducir el fallo desde un proyecto fuera del kit y decir qué no se reproduce.
2. Que funcione igual en Claude Code, Codex y Pi, para planner y builder.
3. Una prueba que falle si una instrucción invoca un script sin raíz, dentro de `./verify`.
4. Comprobar que permisos, hooks y reglas deny aceptan la ruta completa, sin relajarlos.
5. Comparar opciones y recomendar.
6. Que funcione con espacios en la ruta del kit.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | reproducción | done | inventario.md |
| 2 | scripts: A3, A4 | done | tramo-2.md, tramo-3.md |
| 2 | instrucciones con `<kit-root>`, aviso de kit-nota (D-03) | dropped | decisión de la persona: archivar sin segunda entrega |
| 3 | prueba de invocaciones sin raíz | dropped | decisión de la persona: archivar sin segunda entrega |
| 4 | control con ruta completa, incluidos negativos | dropped | decisión de la persona: archivar sin segunda entrega |
| 5 | comparación | done | inventario.md y D-01 |
| 6 | A1, A2 | done | tramo-1.md |

## Exploration

Detalle: `inventario.md`. Base en `main` 7515b33: `./verify` exit 0 (15 s con caché); `node --test` de kit-await, compaction/kit-run y verify-niveles exit 0 (39 pruebas, 17 s).

Superficie:
- Cambia: los archivos de *Scope*.
- Puede cambiar: pruebas que dependan del valor por defecto antiguo.
- No tocar: `core/**`, `guardrails/**`, `adapters/**`, `install.sh`, `tools/install/**`, `AGENTS.md`.

## Decisions already taken
- D-01, D-02, D-03, D-04, D-05

## Scope

`scripts/kit-verificado.mjs`, `scripts/kit-termino-codex.mjs`, `runtime/kit-doctor.mjs`, `runtime/kit-run.mjs`, `runtime/kit-escalera.mjs`, `tools/run/preflight.mjs`, `tools/run/prompts.mjs`, `tools/verify/areas.json`, `docs/kit-run.md`, `tests/kit-run/ticket.test.mjs`, `tests/kit/fuera-del-kit.test.mjs`, `tests/kit/raiz-proyecto.test.mjs`, `tests/kit/comandos-impresos.test.mjs`, `tests/doctor/espacios.test.mjs`.
Scope ampliable para pruebas: `tests/kit/**`, `tests/doctor/**`, `tests/kit-run/**`, `tests/escalera/**`, `tests/verify-niveles/**`

## Verification

`./verify && node --test tests/kit-await/*.test.mjs tests/compaction/kit-run.test.mjs tests/verify-niveles/*.test.mjs`

Reglas de las pruebas nuevas: procesos con `tools/spawn/sync-seguro.mjs`; temporales borrados también al fallar; `HOME`, `CODEX_HOME` y `PI_CODING_AGENT_DIR` temporales; sin modelos ni red. Copia con espacios y enlace: como `prepararCopia` de `tests/kit/instalacion.test.mjs`.

## Steps

Entrega 1, terminada y aprobada:

- [tramo-1.md](tramo-1.md) — desde tu proyecto, los comandos del kit funcionan: done.
- [tramo-2.md](tramo-2.md) — kit run y kit-escalera usan tu carpeta: done.
- [tramo-3.md](tramo-3.md) — los comandos que el kit imprime funcionan al pegarlos: done.

## Evidence

- A1: `node --test tests/kit/fuera-del-kit.test.mjs` exit 0, 3/3 pruebas (copia directa y por enlace, con espacios).
- A2: `node --test tests/doctor/espacios.test.mjs` exit 0, 2/2; `node --test tests/doctor/*.test.mjs` exit 0, 41/41.
- A3: `node --test tests/kit/raiz-proyecto.test.mjs` exit 0, 6/6.
- A4: `node --test tests/kit/comandos-impresos.test.mjs` exit 0, 3/3.
- Segment verification (tramos 1 a 3): `node --test tests/kit-run/*.test.mjs` exit 0, 118/118; `node --test tests/kit/*.test.mjs tests/doctor/*.test.mjs tests/kit-run/ticket.test.mjs tests/kit-run/fuera-sandbox.test.mjs` exit 0, 102/102.
- Verification: `./verify` exit 0, «VERIFY OK», Fingerprint: eec283662710.
- Verification: `node --test tests/kit-await/*.test.mjs tests/compaction/kit-run.test.mjs tests/verify-niveles/*.test.mjs` exit 0, 39/39.
- Cierre de tramo 3: `./verify --cambios` exit 0, «VERIFY OK».

## Notes

- Archivo autorizado por la persona: los tres pendientes de la entrega 2 se descartan de este plan sin afirmar que estén implementados. Se conserva el estado histórico `in progress`.

- Tramo 1 (A1, A2): guarda por `realpath` en `scripts/kit-verificado.mjs`, `scripts/kit-termino-codex.mjs` y `runtime/kit-doctor.mjs`; `faltantesDelComando` lee las rutas entre comillas enteras. Diseño de A2: la instalación de referencia se construye desde la copia, así que el caso ROTO reescribe la ruta del hook a una carpeta inexistente en vez de borrar el script.
- Tramo 2 (A3): `runtime/kit-run.mjs` y `runtime/kit-escalera.mjs` toman `process.cwd()` por defecto; `docs/kit-run.md` y paso 28 de `tools/verify/areas.json` actualizados. Corrección de expectativa en `tests/kit/raiz-proyecto.test.mjs`: sin plan, `kit-escalera` sale con 2 (contrato de A3), no con 1.
- Tramo 3 (A4): imprimen la ruta entre comillas `tools/run/preflight.mjs` (Siguiente de sello), `runtime/kit-run.mjs` (error de sello y `comando_pendiente` = `"<kit>/scripts/kit" run --root "<proyecto>" <plan>`) y `tools/run/prompts.mjs` (línea `Kit root:`). Actualizadas las aserciones literales `tests/kit-run/ticket.test.mjs` y `tests/kit-run/preflight.test.mjs` (dentro del Scope ampliable `tests/kit-run/**`). Falla antes de editar: 3 de 3 fallan por las rutas sin comillas; salida en `$TMPDIR/falla-3-1b.txt`.
- `./verify` intermedio falló en dos sitios, ambos corregidos: paso 13 (aserción de preflight sin comillas) y paso 24 (temporal de `comandos-impresos.test.mjs` sin `rm` directo; corregido con `rmSync(base)` en el `catch` de `prepararCaso`). El paso 13 se reutilizó desde caché hasta el último cambio; la corrida final de `./verify` no usó caché para esos archivos.
- Una `SubagentHandback` anterior marcó `blocked`/`ENV` antes de tiempo; queda superada por este informe.
- Pendiente fuera de los pasos: la entrega 2 de Coverage (instrucciones con `<kit-root>`, aviso de kit-nota, prueba de invocaciones sin raíz, control de permisos) no forma parte de los tramos 1 a 3. El plan queda `in progress` para el planner.
- Revisión final del planner (entrega 1): APPROVED. Falla antes sobre `main` 7515b33: fuera-del-kit 2 de 3, espacios 2 de 2, raiz-proyecto 2 de 6, comandos-impresos 3 de 3. A2 con el script realmente borrado: exit 1, ROTO con ruta completa. A4 ejecutando el comando impreso: sella.
- Menores cerrados: `RAIZ_KIT` sin uso en `runtime/kit-escalera.mjs`; `doctor` ya no mira rutas dentro de una cadena entre comillas que no empieza por `/` (ningún hook del kit la usa); la cabecera `Kit root:` quedó entre comillas, distinto de *Contracts to keep* del tramo 3.
