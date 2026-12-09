# Solo un proyecto: quita lo que este instalador puso ahí (agente fijado, copias de skills, líneas de
# exclusión de git y la línea skills-proyecto) y deja el resto del manifiesto tal cual.
if [ -n "$PROYECTO" ]; then
  AJUSTES="$PROYECTO/.claude/settings.local.json"
  SETTINGS="$PROYECTO/.claude/settings.json"
  EXCL_GIT="$(exclusion_de_git "$PROYECTO")"
  MANTENER="$MANIFIESTO.tmp"
  hallados=0
  copias=0
  settings_local_creado=0
  : > "$MANTENER"
  while IFS= read -r linea || [ -n "$linea" ]; do
    IFS=$'\t' read -r tipo ruta extra <<< "$linea"
    quitar=0
    case "$tipo" in
      ajuste)
        if [ "$ruta" = "$AJUSTES" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el agente '${extra:-}' de: $AJUSTES"
          else
            resultado="$(node "$RAIZ/scripts/resolver.mjs" quitar-agente "$AJUSTES" "${extra:-}" < /dev/null)" || resultado="error"
            decir "  ajuste de proyecto ($resultado): $AJUSTES"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      compactacion)
        # compactación de Claude Code de este proyecto: solo la línea claude: de su settings.local.json
        case "${extra:-}" in
          claude:*)
            if [ "$ruta" = "$AJUSTES" ]; then
              quitar=1
              hallados=$((hallados + 1))
              valor="${extra#claude:}"
              if [ "$SIMULAR" = 1 ]; then
                decir "SIMULACIÓN: quitaría la compactación de Claude Code de: $AJUSTES"
              else
                resultado="$(node "$RAIZ/scripts/resolver.mjs" quitar-compactacion claude "$AJUSTES" "$valor" < /dev/null)" || resultado="error"
                decir "  compactación de Claude Code ($resultado): $AJUSTES"
                rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
              fi
            fi
            ;;
        esac
        ;;
      directorio)
        case "$ruta" in
          "$PROYECTO"/.pi/skills/*)
            quitar=1
            hallados=$((hallados + 1))
            copias=1
            if [ -d "$ruta" ] && [ ! -L "$ruta" ] && [ -f "$ruta/.flucastr-ai" ]; then
              if [ "$SIMULAR" = 1 ]; then
                decir "  quitaría: $ruta"
              else
                rm -rf "$ruta"
                limpiar_pi_vacio "$ruta"
                decir "  quitado: $ruta"
              fi
            else
              decir "  omitido (no tiene la marca): $ruta"
            fi
            ;;
        esac
        ;;
      exclusion)
        if [ -n "$EXCL_GIT" ] && [ "$ruta" = "$EXCL_GIT" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ -n "${extra:-}" ] && [ -f "$ruta" ] && grep -qxF -- "$extra" "$ruta"; then
            if [ "$SIMULAR" = 0 ]; then
              grep -vxF -- "$extra" "$ruta" > "$ruta.tmp" || true
              if cmp -s "$ruta" "$ruta.tmp"; then rm -f "$ruta.tmp"; else mv "$ruta.tmp" "$ruta"; fi
            fi
            if [ "$SIMULAR" = 1 ]; then
              decir "  quitaría exclusión: $extra ($ruta)"
            else
              decir "  quitada exclusión: $extra ($ruta)"
            fi
          else
            decir "  omitido (no está la exclusión): $ruta"
          fi
        elif [ -z "$EXCL_GIT" ] && case "$ruta" in "$PROYECTO"/*) true ;; *) false ;; esac; then
          decir "  AVISO: el proyecto ya no es un repo git; no se quita la exclusión (sigue registrada): $extra"
        fi
        ;;
      deny)
        # regla deny de Claude Code de este proyecto (settings.json): solo la regla exacta que el kit agregó
        if [ "$ruta" = "$SETTINGS" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría la regla deny '${extra:-}' de: $SETTINGS"
          else
            resultado="$(node "$RAIZ/scripts/resolver.mjs" quitar-deny claude "$SETTINGS" "${extra:-}" < /dev/null)" || resultado="error"
            decir "  regla deny ($resultado): ${extra:-} en $SETTINGS"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      sandbox-claude)
        if [ "$ruta" = "$SETTINGS" ]; then
          quitar=1
          hallados=$((hallados + 1))
          clave="${extra%%=*}"
          valor="${extra#*=}"
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría ajuste de sandbox $clave en: $SETTINGS"
          else
            resultado="$(node "$RAIZ/scripts/resolver.mjs" quitar-sandbox claude "$SETTINGS" "$clave" "$valor" < /dev/null)" || resultado="error"
            decir "  ajuste de sandbox ($resultado): $clave en $SETTINGS"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true
          fi
        fi
        ;;
      hook)
        # hook del validador de Claude Code de este proyecto: solo su línea settings.local.json
        if [ "$ruta" = "$AJUSTES" ] && [ "${extra:-}" = claude ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el hook de Claude Code de: $AJUSTES"
          else
            resultado="$(node "$RAIZ/scripts/resolver.mjs" quitar-hook claude "$AJUSTES" < /dev/null)" || resultado="error"
            decir "  hook de Claude Code ($resultado): $AJUSTES"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      hook-termino)
        # hook de término (SubagentStop) de este proyecto: solo la entrada del kit en su settings.local.json
        if [ "$ruta" = "$AJUSTES" ] && [ "${extra:-}" = claude ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el hook de término (SubagentStop) de: $AJUSTES"
          else
            resultado="$(bash "$RAIZ/adapters/claude-code/install-subagent-stop-hook.sh" quitar "$PROYECTO" < /dev/null 2>&1)" || resultado="error"
            decir "  hook de término (SubagentStop) ($resultado): $AJUSTES"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      allow-claude)
        if [ "$ruta" = "$AJUSTES" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría solo la regla allow registrada '$extra' de: $AJUSTES"
          else
            resultado="$(node "$RAIZ/scripts/permissions-hook.mjs" retirar-allow "$PROYECTO" "$extra" < /dev/null 2>&1)" || resultado="error"
            decir "  regla allow propia ($resultado): $extra en $AJUSTES"
          fi
        fi
        ;;
      sandbox-excluded)
        if [ "$ruta" = "$SETTINGS" ] && [ "${extra:-}" = docker ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría la exclusión Docker registrada de: $SETTINGS"
          else
            resultado="$(node "$RAIZ/adapters/claude-code/sandbox.mjs" quitar-exclusion docker "$SETTINGS" < /dev/null 2>&1)" || resultado="error"
            decir "  exclusión Docker propia ($resultado): $SETTINGS"
          fi
        fi
        ;;
      sandbox-allow)
        if [ "$ruta" = "$AJUSTES" ] && [ "${extra:-}" = "sandbox.autoAllowBashIfSandboxed=true" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el autoAllow registrado de: $AJUSTES"
          else
            resultado="$(node "$RAIZ/scripts/permissions-hook.mjs" retirar-autoallow "$PROYECTO" < /dev/null 2>&1)" || resultado="error"
            decir "  autoAllow propio ($resultado): $AJUSTES"
          fi
        fi
        ;;
      hook-permisos)
        # Los manifiestos nuevos registran cada allow exacto; los antiguos usaban recalculado.
        if [ "$ruta" = "$AJUSTES" ] && [ "${extra:-}" = claude ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el hook de permisos de: $AJUSTES"
          else
            if ! grep -qF "allow-claude$(printf '\t')$AJUSTES$(printf '\t')" "$MANIFIESTO"; then
              resultado="$(node "$RAIZ/scripts/permissions-hook.mjs" retirar-permitir "$PROYECTO" < /dev/null 2>&1)" || resultado="error"
              decir "  reglas allow heredadas ($resultado): $AJUSTES"
            fi
            resultado="$(node "$RAIZ/scripts/permissions-hook.mjs" quitar "$PROYECTO" < /dev/null 2>&1)" || resultado="error"
            decir "  hook de permisos ($resultado): $AJUSTES"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      hook-progreso)
        # hook de progreso de este proyecto: solo sus entradas en settings.local.json
        if [ "$ruta" = "$AJUSTES" ] && [ "${extra:-}" = claude ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el hook de progreso de: $AJUSTES"
          else
            resultado="$(bash "$RAIZ/adapters/claude-code/install-progress-hook.sh" quitar "$PROYECTO" < /dev/null 2>&1)" || resultado="error"
            decir "  hook de progreso ($resultado): $AJUSTES"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      hook-fallos)
        # hook de fallos de Bash de este proyecto: solo sus entradas en settings.local.json
        if [ "$ruta" = "$AJUSTES" ] && [ "${extra:-}" = claude ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el hook de fallos de: $AJUSTES"
          else
            resultado="$(bash "$RAIZ/adapters/claude-code/install-fallo-hook.sh" quitar "$PROYECTO" < /dev/null 2>&1)" || resultado="error"
            decir "  hook de fallos ($resultado): $AJUSTES"
            rmdir "$PROYECTO/.claude" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      settings-local-creado)
        if [ "$ruta" = "$AJUSTES" ]; then
          quitar=1
          hallados=$((hallados + 1))
          settings_local_creado=1
        fi
        ;;
      hook-compact)
        # hook de compactación de este proyecto (A10): solo la entrada del kit en su archivo, según la herramienta registrada
        archivo_hook=""
        case "${extra:-}" in
          claude) archivo_hook="$PROYECTO/.claude/settings.local.json" ;;
          codex) archivo_hook="$PROYECTO/.codex/hooks.json" ;;
        esac
        if [ -n "$archivo_hook" ] && [ "$ruta" = "$archivo_hook" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría el hook de compactación de: $ruta"
          else
            resultado="$(node "$RAIZ/adapters/shared/compact-hook.mjs" quitar "${extra:-}" "$PROYECTO" < /dev/null)" || resultado="error"
            decir "  hook de compactación ($resultado): $ruta"
            rmdir "$(dirname "$ruta")" 2>/dev/null || true # solo si quedó vacía
          fi
        fi
        ;;
      codex-reglas)
        # reglas deny de Codex de este proyecto: solo ese archivo, y solo si lleva la marca del kit
        if [ "$ruta" = "$PROYECTO/.codex/rules/flucastr.rules" ]; then
          quitar=1
          hallados=$((hallados + 1))
          if [ "$SIMULAR" = 1 ]; then
            decir "SIMULACIÓN: quitaría las reglas de Codex de: $ruta"
          else
            resultado="$(node "$RAIZ/scripts/resolver.mjs" quitar-deny codex "$ruta" < /dev/null)" || resultado="error"
            decir "  reglas de Codex ($resultado): $ruta"
            rmdir "$PROYECTO/.codex/rules" 2>/dev/null || true # solo si quedaron vacías
            rmdir "$PROYECTO/.codex" 2>/dev/null || true
          fi
        fi
        ;;
      skills-proyecto)
        if [ "$ruta" = "$PROYECTO" ]; then
          quitar=1
          hallados=$((hallados + 1))
        fi
        ;;
    esac
    if [ "$quitar" = 0 ]; then printf '%s\n' "$linea" >> "$MANTENER"; fi
  done < "$MANIFIESTO"

  # Marca de versión del kit (lock.sh, D-15/D-16): la retira siempre, la nueva y la antigua; no es de nadie más.
  # Quita .flucastr/ solo si queda vacía (rmdir no borra con contenido ajeno).
  for marca in "$PROYECTO/.flucastr/lock.json" "$PROYECTO/.claude/flucastr.lock.json"; do
    if [ -f "$marca" ]; then
      if [ "$SIMULAR" = 1 ]; then decir "SIMULACIÓN: quitaría la marca de versión: $marca"
      else rm -f "$marca"; decir "  marca de versión quitada: $marca"; fi
    fi
  done
  if [ "$SIMULAR" = 0 ] && [ -d "$PROYECTO/.flucastr" ] && [ ! -L "$PROYECTO/.flucastr" ]; then
    rmdir "$PROYECTO/.flucastr" 2>/dev/null || true
  fi
  if [ "$settings_local_creado" = 1 ] && [ "$SIMULAR" = 0 ] && [ -f "$AJUSTES" ] && [ ! -L "$AJUSTES" ]; then
    node -e 'const fs=require("fs"); const f=process.argv[1]; try { const j=JSON.parse(fs.readFileSync(f,"utf8")); const vacio=j && Object.getPrototypeOf(j)===Object.prototype && (Object.keys(j).length===0 || (Object.keys(j).length===1 && j.permissions && Object.keys(j.permissions).length===1 && Array.isArray(j.permissions.allow) && j.permissions.allow.length===0)); if (vacio) { fs.unlinkSync(f); console.log("  settings.local.json creado por el kit y vacío: eliminado"); } } catch {}' "$AJUSTES"
  fi
  if [ "$copias" = 1 ]; then
    decir "  (las copias no se editan: si cambiaste algo dentro, se pierde)"
  fi
  if [ "$hallados" = 0 ]; then
    rm -f "$MANTENER"
    decir "Este instalador no instaló nada en $PROYECTO."
    exit 0
  fi
  if [ "$SIMULAR" = 1 ]; then
    rm -f "$MANTENER"
    decir "SIMULACIÓN: no se borra nada."
    exit 0
  fi
  mv "$MANTENER" "$MANIFIESTO"
  if [ ! -s "$MANIFIESTO" ]; then
    rm -f "$MANIFIESTO"
    rmdir "$ESTADO_DIR" 2>/dev/null || true
  fi
  exit 0
fi
