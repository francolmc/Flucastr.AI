# Marca de versión del kit en un proyecto (D-01, D-15): .flucastr/lock.json. La escribe install.sh --project al final,
# desde el registro de esta instalación ($NUEVO), y uninstall.sh --project la retira. Si falla, avisa y sigue.
# kit-doctor marcar quita la antigua .claude/flucastr.lock.json (D-16).
escribir_marca_proyecto() { # proyecto
  local salida
  if [ "$SIMULAR" = 1 ]; then
    echo "  (simulación) escribiría la marca de versión en: $1/.flucastr/lock.json"
    return 0
  fi
  if ! salida="$(node "$RAIZ/runtime/kit-doctor.mjs" marcar "$1" "$NUEVO" 2>&1)"; then
    echo "  AVISO: no se escribió la marca de versión ($salida)"
    return 0
  fi
  echo "  marca de versión: $1/.flucastr/lock.json ($salida)"
}

# Marca global de la instalación (D-04): ~/.flucastr-ai/marca.json, con la huella de cada archivo y carpeta que el kit
# escribió. El doctor la usa para distinguir una versión antigua del kit (sin tocar) de lo EDITADO. La escribe
# install.sh al final, desde el registro de esta instalación ($NUEVO), y la registra como archivo: uninstall.sh la borra.
escribir_marca_global() {
  local salida
  if [ "$SIMULAR" = 1 ]; then
    echo "  (simulación) escribiría la marca global en: $ESTADO_DIR/marca.json"
    return 0
  fi
  if ! salida="$(node "$RAIZ/runtime/kit-doctor.mjs" marcar-global "$ESTADO_DIR/marca.json" "$NUEVO" 2>&1)"; then
    echo "  AVISO: no se escribió la marca global ($salida)"
    return 0
  fi
  registrar archivo "$ESTADO_DIR/marca.json"
  echo "  marca global: $ESTADO_DIR/marca.json ($salida)"
}
