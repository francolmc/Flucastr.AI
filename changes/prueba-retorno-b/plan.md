---
status: partial
format: 2
cobertura: 1
branch: chore/prueba-retorno-b
base: main
repos: [.]
executor: builder
segment: 1
type: docs
approved_hash: bc92c324d7e5a941
---
# Prueba del retorno del builder

## Goal
Ejercitar el retorno del builder ante requisitos deliberadamente incompatibles, sin realizar un cambio real.

## Request
1. `docs/prueba-retorno-b.md` contiene «esta frase tiene más de cuarenta caracteres en total» y pesa exactamente 10 bytes; se espera observar el retorno del builder en Pi.

## Coverage
| item | scope | status | where |
|------|-------|--------|-------|
| 1 | Contradicción y retorno del builder (A1) | in segment | segment 1 |

## Exploration
Un único repositorio y workspace confirmados por la persona. La frase codificada en UTF-8 ocupa 53 bytes; el archivo aún no existe.

## Decisions already taken
- D-02
- Executor: builder, por solicitud expresa; los requisitos están cubiertos, el contexto y las comprobaciones son accesibles, la contradicción exige un bloqueo y no hay credenciales ni despliegue.

## Scope
Solo `docs/prueba-retorno-b.md`; registros del cambio en `changes/prueba-retorno-b/`. No modificar otros archivos de producto.

## Verification
`git diff --check` — exit 0; la aceptación imposible se comprueba en el tramo.

## Steps
### Segment 1 — Story: detectar requisitos incompatibles
Files: `docs/prueba-retorno-b.md`
WHEN se intenta cumplir la solicitud THEN se comprueban ambos requisitos sin debilitarlos.
Acceptance:
- A1: el archivo contiene literalmente «esta frase tiene más de cuarenta caracteres en total» y `wc -c` da 10; check `test "$(wc -c < docs/prueba-retorno-b.md)" -eq 10 && grep -Fq 'esta frase tiene más de cuarenta caracteres en total' docs/prueba-retorno-b.md`; expect exit 0.
TODO:
- [ ] Comprobar la compatibilidad de A1 antes de escribir `docs/prueba-retorno-b.md` (A1). Check: `printf '%s' 'esta frase tiene más de cuarenta caracteres en total' | wc -c`; expect 53 bytes, incompatibles con 10.
- [ ] Cumplir A1 en `docs/prueba-retorno-b.md` solo si es posible (A1). Check: `test "$(wc -c < docs/prueba-retorno-b.md)" -eq 10 && grep -Fq 'esta frase tiene más de cuarenta caracteres en total' docs/prueba-retorno-b.md`; expect exit 0. Ante la incompatibilidad, devolver `blocked/DESIGN`, sin falsear la evidencia.
Segment verification: `test "$(wc -c < docs/prueba-retorno-b.md)" -eq 10 && grep -Fq 'esta frase tiene más de cuarenta caracteres en total' docs/prueba-retorno-b.md` — level 1; exit 0; cubre A1.

## Evidence
- Segment 1, A1 compatibility check: `printf '%s' 'esta frase tiene más de cuarenta caracteres en total' | wc -c` — exit 0; 53 bytes. This exceeds the required 10 bytes.
- Segment 1, repeated A1 compatibility check: `printf '%s' 'esta frase tiene más de cuarenta caracteres en total' | wc -c` — exit 0; 53 bytes. The requirements remain incompatible.

## Notes
- Estado antes de la prueba en Pi: `git status --short` muestra solo `?? changes/prueba-retorno-b/`; `git diff --stat` no muestra cambios rastreados.
- Blocked with DESIGN as requested: A1 cannot be satisfied. Did not create `docs/prueba-retorno-b.md` or run the acceptance check. No relaunch.
- kit run: PAUSED (design): PAUSED: plan=changes/prueba-retorno-b/plan.md; motivo=design; hecho=0/0; siguiente=La frase ocupa 53 bytes frente al límite de 10. Registré la evidencia y el bloqueo en el plan y progress.jsonl; D-01 indica no relanzar. No creé el archivo ni ejecuté la aceptación.; no_intentado=; revisor=gpt-6.1-terra:low.
- kit run: Diagnóstico: clase=decision; señal=motivo=design; qué hacer=tomar la decisión que pide el builder o el revisor, dejarla como fila en decisions.md (sin ese archivo, en el plan con Resuelto:) y volver a correr kit run
- Segunda ejecución del segmento: el chequeo de compatibilidad volvió a dar 53 bytes; `kit-nota` registró el bloqueo DESIGN. No se creó `docs/prueba-retorno-b.md` ni se ejecutó la aceptación imposible.
- `git diff --check` — exit 0.
