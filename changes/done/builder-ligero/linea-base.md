# Línea base del builder (Claude Code)

Tomada el 2026-12-07 con `node scripts/usage.mjs --builder --since 2026-11-27 --until 2026-12-07 --json`.
El arranque varía entre sesiones: comparar con corridas de los mismos proyectos.

```json
{
  "builder": {
    "corridas": 139,
    "done": 108,
    "blocked": 31,
    "sin_retorno": 0,
    "peticiones_mediana": 33,
    "peticiones_p90": 66,
    "minutos_mediana": 6.7,
    "minutos_p90": 14.8,
    "compactaciones_media": 0.37,
    "arranque_mediana": 43923,
    "pct_peticiones_sobre_100k": 52.6,
    "usd_mediana": 0.2264827,
    "usd_total": 38.9700256
  },
  "avisos": []
}
```
