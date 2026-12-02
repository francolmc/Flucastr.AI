# Marca de versión del kit en un proyecto (D-01): .claude/flucastr.lock.json. La escribe install.sh --project al final,
# desde el registro de esta instalación ($NUEVO), y uninstall.sh --project la retira. Si falla, avisa y sigue.
escribir_marca_proyecto() { # proyecto
  local salida
  if [ "$SIMULAR" = 1 ]; then
    echo "  (simulación) escribiría la marca de versión en: $1/.claude/flucastr.lock.json"
    return 0
  fi
  if ! salida="$(node "$RAIZ/runtime/kit-doctor.mjs" marcar "$1" "$NUEVO" 2>&1)"; then
    echo "  AVISO: no se escribió la marca de versión ($salida)"
    return 0
  fi
  echo "  marca de versión: $1/.claude/flucastr.lock.json ($salida)"
}
