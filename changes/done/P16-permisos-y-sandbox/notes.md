# P16-permisos-y-sandbox

## Done
- APPROVED con excepción D-10 aceptada por la persona: A5 se documenta con evidencia de sesiones separadas.
- `./verify` sobre árbol actual en Claude: 38 pasos, exit 0; fingerprint `8311e4fe4487` verificado en sandbox.
- Scope/permisos/huella: 61 pasan; 1 omitida por `mknod` no permitido.
- Huellas difieren fuera del sandbox; Git allí ve dispositivos virtuales que no aparecen fuera.
- Topes bytes: planner 8106, AGENTS 6105 antes del cierre, builder+skill 13379.

## Limits
- La sesión final no incluyó los tres comandos de A5; los intentos integrados previos y sus fallos constan en Evidence.
- La prueba con dispositivo real se omitió; pasa la prueba determinista simulada.

## Next action
- Persona revisa el diff y hace commit; no se tocó contenido histórico de `changes/done/`.
