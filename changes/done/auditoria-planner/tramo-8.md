# Tramo 8 — coordinación multirrepo

A11 revisado conforme a D-15: identificar repos tocados y dependientes, orden e interfaces, mantener un plan raíz y bases pertinentes, distinguir checks reales por repo e integración y registrar incertidumbres sin afirmar éxito. No se tocó runtime ni se operó un workspace externo. Una devolución retiró del texto una prohibición global de cambiar runtime que solo correspondía al alcance de este ticket.

Test-first: 3 aserciones fallaron antes de implementar; prueba final 4/4 y regresiones 43/43. `./verify --cambios` y `./verify` pasaron con huella `7b2b09616c8a` (verify completo: 13 pasos ejecutados y 27 reutilizados); `kit check` pasó A11. Scope sin errores; la comparación del plan con base no es verificable y hay aviso de proporción acumulada. No se demostró sesión ni integración multirrepo real.

## Evidence
A11:
$ node --test tests/planner-validation/multirepo.test.mjs
exit 0
