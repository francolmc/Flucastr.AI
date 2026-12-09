# Contrato del doctor de la instalación

`scripts/kit doctor [proyecto] [--fix]` (implementación: `runtime/kit-doctor.mjs`) dice si la instalación del kit en un proyecto está sana. Alcance: lo que el kit instala en Claude Code, Codex y Pi (agentes, enlaces, lanzadores y ajustes de cada herramienta). Una herramienta sin carpeta de configuración se informa como «no instalada» y no es hallazgo. Si la carpeta existe pero el manifiesto no registra la herramienta, se informa como «presente sin el kit (instalar: bash install.sh)»: tampoco es hallazgo, y `--fix` no la instala. Las dependencias del proyecto solo se reportan, nunca se tocan.

## Referencia

El doctor no guarda una lista de lo que hay que instalar. Arma una instalación de referencia con `install.sh --project <copia>` dentro de un HOME temporal y un proyecto temporal (con el `AGENTS.md` y `verify` del proyecto); con solo Claude Code presente usa `--only claude`. Las carpetas de Codex y Pi de la referencia son las predeterminadas dentro del HOME temporal (`.codex`, `.pi/agent`), no las de la instalación real; el informe nombra la carpeta real (`CODEX_HOME`, `PI_CODING_AGENT_DIR`). Lo que esa referencia deja en su manifiesto (`manifiesto.txt`) es lo esperado; el valor canónico de cada entrada se lee de la referencia. La instalación real nunca se toca en esa fase.

Tipos de entrada que se comparan: `deny`, `allow-claude`, `sandbox-allow`, `sandbox-claude`, `hook-permisos`, `hook-progreso`, `hook-termino`, `hook-compact`, `compactacion`, `ajuste` (dentro del proyecto), y `archivo`, `enlace`, `directorio` y `codex-reglas` en el HOME, en las carpetas de Codex y Pi y en los lanzadores. Cada línea del manifiesto se asigna a su herramienta: por tipo (`compactacion pi:` es Pi; `codex-reglas` y `hook-compact codex` son Codex), por carpeta propia o por nombre (`pi-<agente>`, `codex-<agente>`, `kit-run`); sin pista, es de Claude Code. Las rutas se comparan normalizadas: el proyecto se escribe `{P}` y el HOME `{H}`.

Un proyecto con `repos: [a, b]` en su `AGENTS.md` (o la misma línea en el frontmatter) se revisa repo a repo, cada uno con su sección. Los agentes y enlaces globales se revisan una sola vez.

## Clasificación

| Nivel | Significado | Cuándo |
|---|---|---|
| ROTO | Entrada que no funciona | Un hook o enlace apunta a un script o destino que no existe. Va siempre primero. |
| EDITADO | Entrada cambiada por la persona | Su valor no coincide con el kit ni con la marca. Nunca se sobrescribe. |
| SIN VERSIÓN | Instalación sin marca | Hay entradas del proyecto y falta `.flucastr/lock.json` (la antigua `.claude/flucastr.lock.json` cuenta como marca). |
| FALTANTE | Entrada que no está | La referencia la deja y el proyecto no la tiene. |
| ACTUALIZABLE | Entrada del kit antigua | Su valor coincide con la marca (la instalación era del kit y el kit cambió). |

Cada hallazgo nombra su herramienta (`FALTANTE     Codex: falta archivo en ~/.codex/agents/planner.toml`); lo de Claude Code va sin prefijo. Los archivos de Claude Code, Codex y Pi (`archivo`, `codex-reglas`, `directorio`) se comparan con la marca global (abajo): ACTUALIZABLE si siguen como el kit los escribió, EDITADO si cambiaron. Sin marca global (instalación anterior) son EDITADO y el informe indica `bash install.sh`. La cabecera del archivo ya no decide.

## Marca de versión

`install.sh --project` escribe `.flucastr/lock.json` (y quita `.claude/flucastr.lock.json` si existe) con `{ "version": "<commit corto del kit>", "entradas": { "<id>": "<hash>" } }`. El `id` es `tipo|ruta-normalizada|dato` (en compactación y hook de compactación, el dato es `claude`). El `hash` es el sha256 truncado a 16 hex del valor canónico que dejó la instalación. `tools/uninstall/project.sh` la retira con el resto del proyecto.

La marca permite distinguir ACTUALIZABLE (el kit cambió) de EDITADO (la persona cambió). Una marca ilegible se reporta como ROTO.

### Marca global

`~/.flucastr-ai/marca.json` (`{ "generado": "flucastr-ai:generado", "version", "archivos": { "<ruta>": "<hash>" } }`) guarda la huella de cada archivo, copia de skill y directorio que `install.sh` escribió en el HOME. La escribe `install.sh` con `kit-doctor.mjs marcar-global` y la registra en el manifiesto, así que `uninstall.sh` la borra. El `generado` está para que el desinstalador la reconozca como del kit.

## Salidas

- `0`: sana. Ninguna entrada en hallazgos.
- `1`: hay hallazgos corregibles (ROTO, FALTANTE, ACTUALIZABLE o SIN VERSIÓN) y ningún EDITADO.
- `2`: uso o entorno (carpeta inexistente, sin `.git` ni `AGENTS.md`, fallo al armar la referencia).
- `3`: hay al menos un EDITADO. Gana sobre 1: el doctor no decide sobre lo que la persona cambió.

## Modos

- Solo diagnóstico (por defecto): no escribe nada en el proyecto ni en el HOME. Su salida es el informe; la última línea es `Siguiente paso:`.
- `--fix`: muestra el plan, reinstala con `install.sh --project` (idempotente; con `--only claude` solo si el manifiesto no registra Codex ni Pi, y con `--copy` si es `descarga`) y reescribe las entradas del kit rotas, faltantes u obsoletas (ACTUALIZABLE, según la marca global). Un enlace roto se quita antes de reinstalar para que el instalador lo vuelva a crear. Los archivos y enlaces de Codex y Pi editados se devuelven tal como estaban antes de reinstalar. No toca EDITADO, no duplica reglas, no borra ni hace commit. Si queda EDITADO, sale `3`. Una segunda corrida sin cambios sale `0`.
- `--init`: para un proyecto sin el kit, que el diagnóstico informa como `SIN INICIALIZAR`. Sin más, muestra el plan: la instalación, lo que crea, cada movimiento de origen a destino y los archivos que citan lo movido (`git grep`). No escribe nada y sale `0`.
- `--init --apply`: instala el kit, crea `changes/` con `.gitkeep`, añade a `.gitignore` la línea de los ajustes locales (una sola vez), migra v1 con `install.sh --migrate` y mueve OpenSpec y los restos de v1 a `old/` por renombrado, sin borrar. Repetirlo sin restos no cambia nada. Sale `0`, o `3` si queda EDITADO. No crea `AGENTS.md` ni `verify`: los completa la skill `doctor`. Rechaza sin cambios (sale `2`) un destino ya existente, el HOME, la raíz del kit, una carpeta sin señales o `--fix` junto a `--init`. Los enlaces simbólicos y los restos `DUDOSO` no se mueven. `--apply` sin `--init` sale `2`.
- `marcar <proyecto> <manifiesto>`: escribe la marca del proyecto. Lo usa `install.sh` (`tools/install/lock.sh`); no lo usa la persona.
- `marcar-global <marca> <manifiesto>`: escribe la marca global (`~/.flucastr-ai/marca.json`). Lo llama `install.sh` al final; no lo usa la persona.

## Límites

- El informe no imprime secretos ni contenido de `.env`; solo nombres de entradas y valores de ajustes.
- El doctor no ejecuta hooks, no corre `verify` y no pide permisos.
- Si la referencia no se puede armar, sale `2` y no reporta nada como sano.
