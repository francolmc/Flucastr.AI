# <Proyecto>
<Una frase: qué es.>

idioma: <idioma de la persona>

## Estructura
<Repos o carpetas y qué hace cada uno. Stack.>

repos:
  - ruta: <carpeta del repo hijo>
    verificar: <comando de verificación declarado por ese repo>

## Comandos
- Instalar: `...`
- Correr en local: `...`
- **Verificar todo desde cero: `./verify`**
- Comprobación rápida: `...` (typecheck, lint y pruebas relacionadas; menos de 60 s, en el host, sin servicios). Siempre se agrega. Sin esa línea el plan usa `verify`.
- Servicio: `...` (opcional)
- Acceptance: `...` (opcional)
- Evidencia: `...` (opcional; dónde escribe `resultado.json`)

## Reglas
- Agentes: sin commit, push, PR, merge ni despliegue; no leer `.env` ni llaves (`.env.example` sí).
- Ramas: `feature/`, `fix/`, `chore/`, `docs/`. Rama base: `<rama>` solo si no es la principal del remoto.
- <Convenciones propias, solo las que no se deducen del código.>
