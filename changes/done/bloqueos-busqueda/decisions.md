# Decisions — bloqueos-busqueda

| ID | Decision | Reason | Date | Status |
|----|----------|--------|------|--------|
| D-01 | Se corrigen el hook y las reglas deny compartidas, no solo el hook. | Elegido por la persona: quiere poder buscar las palabras push y commit con git. | 2026-12-08 | superseded by D-13 |
| D-02 | `git stash push` sigue bloqueado. | Elegido por la persona: es una escritura de Git. | 2026-12-08 | superseded by D-13 |
| D-03 | El caso aprobado C3 (`git log --grep "merge"`) pasa de `deny` a `normal`. | Aceptado por la persona al elegir D-01. | 2026-12-08 | superseded by D-13 |
| D-04 | Solo `grep`, `log`, `show`, `diff` y `blame` tratan las palabras posteriores como datos; todo lo demás sigue igual. | Una lista cerrada falla hacia el bloqueo. | 2026-12-08 | superseded by D-13 |
| D-05 | El instalador retira las dos reglas antiguas solo si el manifiesto dice que las agregó el kit. | No tocar reglas escritas por la persona. | 2026-12-08 | superseded by D-13 |
| D-06 | `cd deploy` y `-name deploy` se quitan del texto solo en su propia forma, no la línea entera por tener `find` o `cd`. | Una línea entera exenta permitiría que un heredoc con `find` y `deploy` en líneas separadas escape la regla textual. | 2026-12-08 | superseded by D-10 |
| D-07 | Las opciones de Git que escriben (`-O`, `--output`, `--open-files-in-pager`, abreviadas) bloquean la lectura; expansiones y globs en argumentos de lectura piden confirmación. | Los argumentos de lectura pueden traer opciones; un glob puede expandirse en una opción. | 2026-12-08 | superseded by D-08 |
| D-08 | Una expansión, un glob o una opción que escribe solo anulan la excepción de lectura; no añaden `ask` ni `deny`. | El cambio quita bloqueos; no debe crear otros. | 2026-12-08 | superseded by D-11 |
| D-09 | La excepción de `cd deploy` vale solo si `cd` es el primer comando y `deploy` su único argumento; `-name deploy` no cambia. | Devuelto: `mytool cd deploy` debe seguir en deny; el devuelto no pide tocar `-name`. | 2026-12-08 | superseded by D-10 |
| D-10 | Se quita la excepción de despliegue (A2): el trato de `deploy` vuelve al de antes del cambio. | Aprobado por la persona: la excepción dejaba ejecutar el script y creaba rechazos nuevos. | 2026-12-08 | superseded by D-13 |
| D-11 | La excepción de lectura de Git vale solo si la línea entera cumple, sea o no textual; si no, la decisión es la de antes del cambio. | Aprobado por la persona tras la revisión independiente. | 2026-12-08 | superseded by D-13 |
| D-12 | Reglas deny para `-P`, `-p` y `--paginate`; las demás opciones globales quedan documentadas como cubiertas solo por el hook local. | Aprobado por la persona. | 2026-12-08 | superseded by D-13 |
| D-13 | Se abandona la excepción de búsquedas y las reglas deny precisas; quedan solo A3 (secreto tras `:`) y A6 (el builder lee historia). | Aprobado por la persona: dos construcciones seguidas abrieron huecos y el beneficio es pequeño. | 2026-12-08 | active |
