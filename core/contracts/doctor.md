# Contrato del doctor de la instalación

`scripts/kit doctor [proyecto] [--fix]` (implementación: `runtime/kit-doctor.mjs`) dice si la instalación del kit en un proyecto está sana. Alcance: lo que el kit instala (Claude Code, agentes y enlaces de Claude). Pi y Codex no se revisan. Las dependencias del proyecto solo se reportan, nunca se tocan.

## Referencia

El doctor no guarda una lista de lo que hay que instalar. Arma una instalación de referencia con `install.sh --only claude --project <copia>` dentro de un HOME temporal y un proyecto temporal (con el `AGENTS.md` y `verify` del proyecto). Lo que esa referencia deja en su manifiesto (`manifiesto.txt`) es lo esperado; el valor canónico de cada entrada se lee de la referencia. La instalación real nunca se toca en esa fase.

Tipos de entrada que se comparan: `deny`, `allow-claude`, `sandbox-allow`, `sandbox-claude`, `hook-permisos`, `hook-progreso`, `hook-termino`, `hook-compact`, `compactacion`, `ajuste` (dentro del proyecto) y `archivo`, `enlace` (agentes y enlaces de Claude en el HOME). Las rutas se comparan normalizadas: el proyecto se escribe `{P}` y el HOME `{H}`.

Un proyecto con `repos: [a, b]` en su `AGENTS.md` (o la misma línea en el frontmatter) se revisa repo a repo, cada uno con su sección. Los agentes y enlaces globales se revisan una sola vez.

## Clasificación

| Nivel | Significado | Cuándo |
|---|---|---|
| ROTO | Entrada que no funciona | Un hook o enlace apunta a un script o destino que no existe. Va siempre primero. |
| EDITADO | Entrada cambiada por la persona | Su valor no coincide con el kit ni con la marca. Nunca se sobrescribe. |
| SIN VERSIÓN | Instalación sin marca | Hay entradas del proyecto y falta `.claude/flucastr.lock.json`. |
| FALTANTE | Entrada que no está | La referencia la deja y el proyecto no la tiene. |
| ACTUALIZABLE | Entrada del kit antigua | Su valor coincide con la marca (la instalación era del kit y el kit cambió). |

Un archivo `archivo` que empieza por `# flucastr-ai:generado` se clasifica ACTUALIZABLE si cambió; sin esa cabecera, EDITADO.

## Marca de versión

`install.sh --project` escribe `.claude/flucastr.lock.json` con `{ "version": "<commit corto del kit>", "entradas": { "<id>": "<hash>" } }`. El `id` es `tipo|ruta-normalizada|dato` (en compactación y hook de compactación, el dato es `claude`). El `hash` es el sha256 truncado a 16 hex del valor canónico que dejó la instalación. `tools/uninstall/project.sh` la retira con el resto del proyecto.

La marca permite distinguir ACTUALIZABLE (el kit cambió) de EDITADO (la persona cambió). Una marca ilegible se reporta como ROTO.

## Salidas

- `0`: sana. Ninguna entrada en hallazgos.
- `1`: hay hallazgos corregibles (ROTO, FALTANTE, ACTUALIZABLE o SIN VERSIÓN) y ningún EDITADO.
- `2`: uso o entorno (carpeta inexistente, sin `.git` ni `AGENTS.md`, fallo al armar la referencia).
- `3`: hay al menos un EDITADO. Gana sobre 1: el doctor no decide sobre lo que la persona cambió.

## Modos

- Solo diagnóstico (por defecto): no escribe nada en el proyecto ni en el HOME. Su salida es el informe; la última línea es `Siguiente paso:`.
- `--fix`: muestra el plan, reinstala con `install.sh --project` (idempotente) y reescribe solo entradas del kit rotas o faltantes. No toca EDITADO, no duplica reglas, no borra ni hace commit. Si queda EDITADO, sale `3`. Una segunda corrida sin cambios sale `0`.
- `marcar <proyecto> <manifiesto>`: escribe la marca. Lo usa `install.sh` (`tools/install/lock.sh`); no lo usa la persona.

## Límites

- El informe no imprime secretos ni contenido de `.env`; solo nombres de entradas y valores de ajustes.
- El doctor no ejecuta hooks, no corre `verify` y no pide permisos.
- Si la referencia no se puede armar, sale `2` y no reporta nada como sano.
