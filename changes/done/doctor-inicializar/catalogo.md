# Catálogo de restos (D-02)

Fuente de OpenSpec: `docs/supported-tools.md` y `docs/migration-guide.md` de Fission-AI/OpenSpec (rama `main`, leídos el 2026-12-08). Rutas relativas a la carpeta del proyecto. Lo que no está aquí no se mueve.

## OpenSpec → `old/openspec/`

- `openspec/`, solo si contiene `specs/`, `changes/`, `config.yaml`, `project.md` o `AGENTS.md`. Si no, `DUDOSO`.
- `.claude/commands/opsx/`, `.claude/commands/openspec/`
- `<h>/skills/openspec-*` para `<h>` en `.claude`, `.agents`, `.codex`, `.pi`, `.cursor`, `.opencode`, `.github`
- `.agents/skills/.openspec-target`
- `.pi/prompts/opsx-*.md`
- `.cursor/commands/opsx-*.md`, `.cursor/commands/openspec-*.md`
- `.opencode/commands/opsx-*.md`
- `.github/prompts/opsx-*.prompt.md`, `.github/prompts/openspec-*.prompt.md`, `.github/agents/openspec.agent.md`
- `.windsurf/workflows/openspec-*.md`, `.clinerules/workflows/openspec-*.md`, `.roo/commands/openspec-*.md`

No se mueven: `.github/workflows/**` ni nada del HOME.

Bloque en `AGENTS.md` o `CLAUDE.md`: una línea que contenga `OPENSPEC:START` produce `AVISO`. El script no edita esos archivos. El texto exacto de la marca no está confirmado en la fuente.

## Kit v1 → `old/v1/` (con `install.sh --migrate`)

Se reconoce solo si `definitions/` contiene `PROJECT.md`, `BACKLOG.md` o `STATUS.md`, y además:

- `features/`, si existe, contiene algún `*/task-*.md`;
- `registro/`, si existe, contiene algún `*.jsonl`.

Si una de las tres carpetas presentes no cumple su firma, no se llama a `--migrate`: las tres salen `DUDOSO`. Una carpeta `features/` o `registro/` sin la firma de `definitions/` no se menciona (son nombres comunes).

## Destino

`old/<kit>/<ruta relativa sin el punto inicial de cada segmento>`. Ejemplos:

- `openspec/` → `old/openspec/openspec/`
- `.claude/commands/opsx/` → `old/openspec/claude/commands/opsx/`

Sin el punto, la herramienta no vuelve a cargar esos comandos o skills desde `old/`.
