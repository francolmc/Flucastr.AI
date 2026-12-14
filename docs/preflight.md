# Preflight, sello y skills instaladas

Tres piezas que reemplazan reglas que antes vivían solo en prosa.

## `kit-preflight` (antes de lanzar al builder)

```
node scripts/kit-preflight.mjs <plan.md> [--root <dir>]
node scripts/kit-preflight.mjs sellar <plan.md>
```

Revisa en una pasada: plan `approved`, procedimiento del builder, sello, cada carpeta de `repos:` (rama, base limpia, base al día), avisos de `review-plan` y skills instaladas. Cada `BLOQUEA` trae una línea `Siguiente:` con el comando que lo resuelve y quién lo corre. Salida 0 listo, 1 bloqueado, 2 uso. No hace commits ni cambia el repositorio.

La base limpia solo se exige mientras la rama del plan no es la actual: con la rama ya creada, un árbol con cambios del builder es lo esperado. Antes de cambiar de rama se permite únicamente la marca regular `.flucastr/lock.json` sin preparar (`??` nueva o ` M` modificada): se muestra advertencia y se preserva sin alterarla. Staging, borrado, cambio de tipo, renombre/copia y cualquier cambio vecino siguen bloqueando; Git mantiene su protección normal ante sobrescritura y nunca se fuerza el cambio.

## Sello (`approved_hash`)

`sellar` guarda en el frontmatter un hash de Goal, Scope, Verification, Steps, Acceptance, Tickets y Design (más `tramo-N.md` y `tickets/ticket-*.md`; la evidencia y las notas del builder en `tickets/` no entran). Evidence, Notes, Coverage, Decisions, el frontmatter y las líneas `- kit run:` no entran, porque cambian durante la ejecución. `kit run` sale con código 2 si el sello existe y ya no coincide; un plan sin sello se ejecuta como antes.

## El procedimiento del builder viaja en el prompt

`tools/run/prompts.mjs` incluye el `SKILL.md` de `execute-plan`, la ruta absoluta de `references/detalle.md` y la raíz del kit. El builder ya no busca la skill por el disco, así que no depende de enlaces ni de cómo cada herramienta descubre skills. `kit run` sale con código 2 si el archivo no se puede leer.

Esto cubre `kit run` (Codex). Los builders de Claude Code y Pi siguen usando la skill instalada: para ellos, `node runtime/kit-doctor.mjs --skills` compara `~/.claude/skills`, `~/.pi/agent/skills` y `~/.agents/skills` con `core/skills/` y marca `FALTANTE`, `ROTO` (enlace roto o `name:` distinto de la carpeta) y `OBSOLETO` (enlace de una instalación anterior, p. ej. `ejecutar-plan` tras el cambio a `execute-plan`). Se corrige con `bash install.sh`.
