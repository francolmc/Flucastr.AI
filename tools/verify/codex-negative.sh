# 3h. reglas de Codex de proyectos registrados: una instalación normal (sin --project) las refresca; un proyecto borrado solo avisa (HOME temporal)
if paso 3h "reglas de Codex de proyectos registrados: instalar las refresca; un proyecto borrado solo avisa"; then
prueba_refresco_codex() (
  tmp=$(mktemp -d) || { echo "FALLO: no pude crear el temporal" >&2; exit 1; }
  trap '[ -n "${tmp:-}" ] && rm -rf "$tmp"' EXIT
  unset CODEX_HOME PI_CODING_AGENT_DIR
  H="$tmp/home"; P="$tmp/proj"; R="$P/.codex/rules/flucastr.rules"; M="$tmp/m.json"; MAN="$H/.flucastr-ai/manifiesto.txt"
  mkdir -p "$H/.codex" "$P" || exit 1
  cp models.json "$M" || exit 1
  correr() { # resto: argumentos de install.sh
    ( unset CODEX_HOME PI_CODING_AGENT_DIR; export HOME="$H" FLUCASTR_MODELOS="$M"; bash "$@" ) >"$tmp/log" 2>&1 || { cat "$tmp/log" >&2; echo "FALLO: $* falló" >&2; exit 1; }
  }
  # registro: instalar con --project deja la línea codex-reglas en el manifiesto
  correr install.sh --only codex --copy --project "$P"
  grep -qF "$(printf 'codex-reglas\t%s' "$R")" "$MAN" || { echo "FALLO: el manifiesto no registra las reglas de $R" >&2; exit 1; }
  # (A3) reglas viejas del kit (con marca) en el proyecto registrado; una instalación normal las refresca
  printf '%s\n' '# flucastr-ai:generado - no editar; se regenera con install.sh' 'prefix_rule(pattern = ["viejo"], decision = "allow")' > "$R"
  correr install.sh --only codex --copy
  grep -qF -- 'pattern = ["ls"]' "$R" || { echo "FALLO: instalar no refrescó la lista segura de reglas del proyecto registrado" >&2; exit 1; }
  ! grep -qF -- 'pattern = ["viejo"]' "$R" || { echo "FALLO: instalar conservó la allow obsoleta del proyecto registrado" >&2; exit 1; }
  grep -q 'reglas de Codex actualizadas' "$tmp/log" || { echo "FALLO: instalar no anunció el refresco de las reglas" >&2; exit 1; }
  grep -qF "$(printf 'codex-reglas\t%s' "$R")" "$MAN" || { echo "FALLO: el refresco perdió la línea del registro" >&2; exit 1; }
  echo "ok 3h: instalar sin --project refresca las reglas del proyecto registrado y elimina la allow obsoleta"
  # (A4) proyecto borrado: la instalación avisa, termina bien y conserva el registro
  rm -rf "$P"
  correr install.sh --only codex --copy
  grep -q 'AVISO: el proyecto registrado ya no existe' "$tmp/log" || { echo "FALLO: no avisó del proyecto borrado" >&2; exit 1; }
  grep -qF "$(printf 'codex-reglas\t%s' "$R")" "$MAN" || { echo "FALLO: el proyecto borrado quitó la línea del registro" >&2; exit 1; }
  echo "ok 3h: proyecto registrado borrado: AVISO y exit 0; el registro se conserva"
)
prueba_refresco_codex || fallo "3h: refresco de reglas de Codex en proyectos registrados"

fi
