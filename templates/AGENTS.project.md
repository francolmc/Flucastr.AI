# <Proyecto>
<Una frase: qué es.>

idioma: <idioma de la persona>
aprobacion: <por-plan (por defecto) | por-prompt>   # opcional; por-prompt: un plan derivado de un prompt ya aprobado nace approved y la evidencia se aprueba una vez al cerrar la cadena

repos:
  - ruta: <carpeta del repo hijo>
    verificar: <comando de verificación declarado por ese repo>

## Comandos
- Comprobación rápida: `...` (typecheck, lint y pruebas relacionadas; menos de 60 s, en el host, sin servicios). Siempre se agrega. Sin esa línea el plan usa `verify`.
- Pruebas por área: `<área>: <comando>`; una línea por área, con su comando exacto.
- **Verificar todo desde cero: `./verify`**
- Correr en local: `...` (opcional)
- Servicio: `...` (opcional)
- Acceptance: `...` (opcional)

## Quién ejecuta qué
| Acción | Dónde corre | Quién | Qué demuestra |
|--------|-------------|-------|---------------|
| migraciones | <despliegue, local, ...> | <servidor / agente / persona> | <o —> |
| verificación (`./verify`) | <local, Docker, ...> | <agente / persona> | <qué comprueba> |
| despliegue | <servidor> | <persona> | — |
| secretos | — | <persona> | — |

## Reglas
- <Restricción no obvia del código, 1.>
- <Restricción no obvia del código, 2.>
- <Restricción no obvia del código, 3.>
- Agentes: sin commit, push, PR, merge ni despliegue; no leer `.env` ni llaves (`.env.example` sí).
- Ramas: `feature/`, `fix/`, `chore/`, `docs/`. Rama base: `<rama>` solo si no es la principal del remoto.
