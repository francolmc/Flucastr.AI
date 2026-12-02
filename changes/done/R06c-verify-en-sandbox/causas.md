# Causas: verify en sandbox (borrador, 2026-12-02)

Claude Code (bwrap, probado hoy): `./verify` exit 0, 38 pasos, 3 min 58 s, `skipped 0`; sin EACCES/EPERM.
Codex `workspace-write` 0.172.0 (probado hoy, corrida de la persona): exit 0, 38 pasos, 3 min 58 s, misma huella `e3b0c44298fc`; sin EPERM/EACCES/EROFS reales (los de «entorno: verify con EPERM» son pruebas simuladas).

| Paso / sitio | Causa | Evidencia | Arreglo |
|---|---|---|---|
| 5 y huella (Claude, builder) | `EACCES` al abrir `.bash_profile`: dotfiles de 0 bytes en la RAÍZ del repo, montados como dispositivos. No es el HOME real (los pasos 5 ya usan `HOME=$T/home`) | P13, P15 D-11, P16; hoy no reproduce | `omitido: sandbox` si es dispositivo; corregir texto de AGENTS.md |
| 13, 15, 19 (Codex) | `spawnSync` con stdin pipe: `EPERM` aunque el hijo sale 0 | histórico 1000/1000; hoy 0 en `./verify` | `sync-seguro` lo evita; si reaparece, `fuera_sandbox` |
| pi-termination (fuera de verify) | `EROFS` en `/tmp/pi-subagents-uid-1000` | R05, R06 | no entra en verify; pendiente declarado |
| mknod (P16) | `Operation not permitted`; huella dentro ≠ fuera | tests/tree-fingerprint | `omitido: sandbox` (no verificado) |
| Docker (Codex) | socket fuera del sandbox; 30 escalaciones | friction.md; sin prueba de loopback | no lo usa `./verify`; solo registrar |
| TMPDIR | sin fallo: `/tmp/claude-1000`, escribible | hoy | ninguno |
| Red | `verify` es offline | hoy | ninguno |

Antes y después (A1):

| Sitio | Antes | Después (hoy) |
|---|---|---|
| Claude Code | `EACCES` en `.bash_profile` (dotfiles) | exit 0, 38/38 |
| Codex 0.172.0 | `EPERM` de `spawnSync` (histórico 1000/1000) | exit 0, 38/38, huella `e3b0c44298fc` |

El cambio solo añade el registro `fuera_sandbox` si algo falla.
