# Hook de término del builder en Claude Code (SubagentStop, matcher builder) del proyecto: entrada en
# .claude/settings.local.json (no se sube a git). Lo usa install.sh con --project. Si falla, avisa y sigue:
# no aborta la instalación. Una línea hook-termino por archivo en el registro, solo si aún no está.
instalar_hook_termino_claude() {
  local archivo="$PROYECTO/.claude/settings.local.json" salida
  if [ "$SIMULAR" = 1 ]; then
    echo "  (simulación) fijaría el hook de término (SubagentStop) en: $archivo"
    return 0
  fi
  if ! salida="$(bash "$RAIZ/adapters/claude-code/install-subagent-stop-hook.sh" instalar "$PROYECTO" 2>&1)"; then
    echo "  AVISO: no se fijó el hook de término (SubagentStop) ($salida)"
    return 0
  fi
  case "$salida" in
    fijado) echo "  hook de término (SubagentStop) fijado: $archivo" ;;
    ya-estaba) echo "  hook de término (SubagentStop) ya estaba: $archivo" ;;
    *) echo "  AVISO: resultado inesperado del hook de término (SubagentStop) ($salida)"; return 0 ;;
  esac
  if ! grep -qxF "$(printf 'hook-termino\t%s\tclaude' "$archivo")" "$NUEVO"; then
    registrar hook-termino "$archivo" claude
  fi
  return 0
}
