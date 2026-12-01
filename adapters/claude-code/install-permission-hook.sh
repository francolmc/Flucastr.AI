# Política preaprobada conservadora de Claude Code: cualquier duda conserva el permiso normal de Claude.
# El hook se agrega al final de PreToolUse sin reemplazar entradas ajenas y autoriza solo comandos verificados.
instalar_hook_permisos_claude() {
  local prefijo="" verificacion="" auditoria=""
  if [ "$SIMULAR" = 1 ]; then
    echo "  (simulación) fijaría el hook de permisos conservadores en: $PROYECTO/.claude/settings.local.json"
    return 0
  fi
  local salida
  if ! salida="$(node "$RAIZ/scripts/permissions-hook.mjs" instalar "$PROYECTO" 2>&1)"; then
    node "$RAIZ/scripts/permissions-hook.mjs" quitar "$PROYECTO" >/dev/null 2>&1 || true
    echo "  AVISO: no se activó la política preaprobada de Claude Code ($salida)"
    return 0
  fi
  if ! verificacion="$(node "$RAIZ/scripts/permissions-hook.mjs" comprobar "$PROYECTO" 2>&1)" || [ "$verificacion" != "instalado" ]; then
    node "$RAIZ/scripts/permissions-hook.mjs" quitar "$PROYECTO" >/dev/null 2>&1 || true
    echo "  AVISO: no se activó la política preaprobada de Claude Code; el hook no quedó verificado ($verificacion)"
    return 0
  fi
  local archivo_permisos="$PROYECTO/.claude/settings.local.json"
  if ! grep -qxF "$(printf 'hook-permisos\t%s\tclaude' "$archivo_permisos")" "$NUEVO"; then
    registrar hook-permisos "$archivo_permisos" claude
  fi
  case "$salida" in
    fijado) echo "  hook de permisos conservadores fijado: $PROYECTO/.claude/settings.local.json" ;;
    ya-estaba) echo "  hook de permisos conservadores ya estaba fijado: $PROYECTO/.claude/settings.local.json" ;;
    *) echo "  AVISO: no se activó la política preaprobada de Claude Code (respuesta inesperada: $salida)" ;;
  esac
  # Reglas allow del proyecto (comandos declarados en AGENTS.md y ./verify) y autoapruebo en sandbox, en el mismo archivo local.
  local permitidas="" linea
  if permitidas="$(node "$RAIZ/scripts/permissions-hook.mjs" permitir "$PROYECTO" 2>&1)"; then
    while IFS= read -r linea; do
      case "$linea" in
        agregada:*)
          local regla="${linea#agregada:}"
          echo "  regla allow agregada: $regla ($PROYECTO/.claude/settings.local.json)"
          registrar allow-claude "$archivo_permisos" "$regla"
          ;;
        agregado:sandbox.autoAllowBashIfSandboxed:true)
          echo "  ajuste agregado: sandbox.autoAllowBashIfSandboxed:true ($PROYECTO/.claude/settings.local.json)"
          registrar sandbox-allow "$archivo_permisos" "sandbox.autoAllowBashIfSandboxed=true"
          ;;
        agregado:*) echo "  ajuste agregado: ${linea#agregado:} ($PROYECTO/.claude/settings.local.json)" ;;
        ya-estaba) echo "  reglas allow del proyecto ya estaban" ;;
        *) [ -n "$linea" ] && echo "  AVISO: resultado inesperado de permitir ($linea)" ;;
      esac
    done <<< "$permitidas"
  else
    echo "  AVISO: no se agregaron reglas allow del proyecto ($permitidas)"
  fi
  if auditoria="$(node "$RAIZ/scripts/permissions-hook.mjs" auditar "$PROYECTO" 2>&1)"; then
    node -e 'const a=JSON.parse(process.argv[1]); for (const h of a.hallazgos) if (h.tipo === "allow-amplia") console.log("  AVISO: allow amplio previo en " + h.ruta + ": " + h.regla); for (const e of a.errores) console.log("  AVISO: no se pudo revisar configuración en " + e.ruta + ": " + e.error)' "$auditoria"
  else
    echo "  AVISO: no se pudieron revisar los allow previos de Claude Code ($auditoria)"
  fi
}
