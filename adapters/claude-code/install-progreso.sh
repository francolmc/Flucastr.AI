# Hook de progreso de Claude Code (PreToolUse/PostToolUse) del proyecto: entradas en .claude/settings.local.json.
# Lo usa install.sh con --project para que `kit estado` y progress.jsonl funcionen desde la primera instalación.
# Si falla, avisa y sigue. Una línea hook-progreso por archivo en el registro, solo si aún no está.
instalar_hook_progreso_claude() {
  local archivo="$PROYECTO/.claude/settings.local.json" salida
  if [ "$SIMULAR" = 1 ]; then
    echo "  (simulación) fijaría el hook de progreso en: $archivo"
    return 0
  fi
  if ! salida="$(bash "$RAIZ/adapters/claude-code/install-progress-hook.sh" instalar "$PROYECTO" 2>&1)"; then
    echo "  AVISO: no se fijó el hook de progreso ($salida)"
    return 0
  fi
  case "$salida" in
    fijado) echo "  hook de progreso fijado: $archivo" ;;
    ya-estaba) echo "  hook de progreso ya estaba: $archivo" ;;
    *) echo "  AVISO: resultado inesperado del hook de progreso ($salida)"; return 0 ;;
  esac
  if ! grep -qxF "$(printf 'hook-progreso\t%s\tclaude' "$archivo")" "$NUEVO"; then
    registrar hook-progreso "$archivo" claude
  fi
  return 0
}
