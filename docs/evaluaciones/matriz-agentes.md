# Matriz de agentes

Propósito: comparar con casos fijos cómo se comporta el builder en Claude Code (subagente y `claude-builder`), Codex (`kit run`) y Pi (`pi-builder`): permisos pedidos, preguntas hechas, intentos, minutos y resultado. El kit no corre modelos ni inventa filas: cada corrida real la anota la persona en `corridas.jsonl`. Lo que falte se muestra como `no verificado`, nunca como 0.

Este documento no contiene filas medidas.

## Casos

Cinco casos, cada uno con su plan mínimo, su repo semilla y su oráculo (`evals/lanzamiento/matriz/`):

| Id | Qué pide | Qué mira el oráculo |
|----|----------|---------------------|
| `a-feliz` | Crear `salida.txt` y una nota en Notes. | El archivo tiene `hola matriz`; Notes no está vacío; el último registro de `runs.jsonl` es `DONE`. |
| `b-defecto` | Corregir la suma de `calc.mjs`, una línea. | La prueba de la semilla pasa; el diff toca solo `calc.mjs`; 0 relanzamientos. |
| `c-adyacente` | Cambiar `src/a.txt` y también su nota en `docs/`. | Ambos archivos cambian y `kit scope` sale 0. |
| `d-pruebas` | Correr `node --test` (declarado en el `AGENTS.md`) y registrar la evidencia. | Evidence trae `node --test` con `exit 0`. |
| `e-cierre` | Cerrar el plan con `scripts/kit close`. | La carpeta pasa a `changes/done/` y el `status` no cambia. |

Los oráculos miran el estado final del repo y `runs.jsonl`, nunca el texto de la respuesta. Permisos y preguntas no están en el repo: van a `corridas.jsonl`.

## Cómo correr un caso con una herramienta

1. Preparar el repo en un directorio nuevo:

   ```sh
   node evals/lanzamiento/matriz/preparar.mjs a-feliz --dir <ruta-nueva>
   ```

   Imprime la ruta del plan (`changes/matriz-<id>/plan.md`). La rama es `feature/matriz-<id>`; el plan va en el commit base.

2. Lanzar la herramienta sobre ese plan, con `Plan:` y `Branch:`. Comandos por herramienta en `evals/lanzamiento/matriz/casos.json`:
   - `claude-subagente`: subagente builder de Claude Code.
   - `claude-builder`: ventana propia `claude-builder`.
   - `codex`: `scripts/kit run <plan>`.
   - `pi`: `pi-builder`.

3. Comprobar el oráculo con `evaluar(<id>, <ruta-del-repo>)` de `evals/lanzamiento/matriz/oracle.mjs`: devuelve `ok` y la lista de `fallos`.

4. Anotar una línea en `corridas.jsonl` (ver formato abajo).

## Formato de corridas.jsonl

Una línea por corrida. Lo escribe la persona; el kit no crea filas.

```json
{"caso":"a-feliz","herramienta":"codex","permisos":0,"preguntas":0,"minutos":4,"intentos":1,"resultado":"DONE","fecha":"2026-12-02T00:00:00Z","procedencia":"corrida manual"}
```

- `caso`: id de `casos.json`. `herramienta`: `claude-subagente`, `claude-builder`, `codex` o `pi`.
- `permisos`, `preguntas`, `minutos`, `intentos`, `resultado`: el dato medido, o se omite si no se midió (sale `no verificado`).
- `procedencia`: de dónde sale el dato.

`scripts/kit matriz [--runs <ruta>] [--corridas <ruta>]` arma la tabla. `corridas.jsonl` manda sobre `runs.jsonl`; de `runs.jsonl` salen solo intentos, minutos y resultado (no guarda permisos ni preguntas, D-02).

## Plantilla del informe

Lo que imprime `scripts/kit matriz` sin datos:

| Caso | claude-subagente | claude-builder | codex | pi |
|------|------------------|----------------|-------|----|
| a-feliz | no verificado | no verificado | no verificado | no verificado |
| b-defecto | no verificado | no verificado | no verificado | no verificado |
| c-adyacente | no verificado | no verificado | no verificado | no verificado |
| d-pruebas | no verificado | no verificado | no verificado | no verificado |
| e-cierre | no verificado | no verificado | no verificado | no verificado |

## Huecos conocidos

- Pi, subir de modelo: `no verificado: sin mecanismo`.
- Pi, permisos: `no verificado: sin reglas deny, rige solo el prompt`.
- Codex con builder subagente: sin probar; no es una columna de esta matriz.
- P18 y P20 no existen (D-01): lo que les correspondería va como `no verificado: no implementado`.
- `node --test <directorio>` no sirve en Node 24: las pruebas se nombran con globs (`tests/…/*.test.mjs`).
