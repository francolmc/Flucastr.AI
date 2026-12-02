# Medición de línea base (P19, D-03): ./verify completo antes de envolver pasos

Medición de la corrida actual (un registro de verify por corrida: no hay historial de fallos por paso).
Corridas registradas en changes/kit-run/runs.jsonl: 2.
5 pasos más lentos: 13 (57 s), 22 (36 s), 6b (22 s), 5 (20 s), 6 (17 s).
Pasaron en esta corrida (desde la línea base): 1 2 2b 3 4 5 6 6b 7 8 3e 3f 3h 9a 9b 10 10b 10c 11 12 13 14 15 16 17 18 19 8r 8t 20 21 22 23 24 25 26 27 28 29.
Fallaron en esta corrida: ninguno. Lo anterior a la línea base es «no verificado».

Duración por paso (segundos, corrida actual):
id   seg  estado
1      0  corrio
2      0  corrio
2b     0  corrio
3      1  corrio
4      0  corrio
5     20  corrio
6     17  corrio
6b    22  corrio
7      3  corrio
8      0  corrio
3e     5  corrio
3f     5  corrio
3h     2  corrio
9a     0  corrio
9b     1  corrio
10     0  corrio
10b    2  corrio
10c    1  corrio
11     2  corrio
12     2  corrio
13    57  corrio
14     0  corrio
15    15  corrio
16     1  corrio
17     2  corrio
18     1  corrio
19     0  corrio
8r     4  corrio
8t     0  corrio
20     2  corrio
21     1  corrio
22    36  corrio
23    14  corrio
24     3  corrio
25     3  corrio
26     8  corrio
27     0  corrio
28    11  corrio
29     0  corrio

## Medición con --cambios (segmento 1, después de envolver los cuerpos)

Cada caso corre en un clon con su propio repo base (origin/main), tocando un solo archivo. Script de medición: scratchpad de la sesión (no se versiona).

- docs (docs/glosario.md): exit 0, 4.7 s, 3 pasos corrieron, 36 no afectados. Cumple A1 (≤5 pasos, ≤30 s).
- guardrails (guardrails/deny-codex.mjs): exit 0, 45.0 s, 5 pasos corrieron (incluye 6, 6b y 25; 3f y 3h no corren), 34 no afectados. Pasos más lentos del caso: 6b (22 s), 6 (17 s), 25 (3 s). Cumple A2 (ver tests/verify-niveles/areas.test.mjs).

Nota: 3h depende de guardrails/deny-codex.mjs vía adapters/codex; el criterio A2 lo excluye de guardrails/** a propósito (ver Notes del plan).

## Tabla tras la corrida completa (segmento 2, `./verify` sin opciones)

Corrida completa de la Puerta 2: `VERIFY OK`, 39 pasos corrieron, 0 reutilizados, 249 s (línea base: 240 s con caché de la corrida anterior de segmento 1; esta corrida no reutilizó nada). Los 5 pasos más lentos: 13 (57 s), 22 (39 s), 6b (21 s), 5 (19 s), 6 (17 s). Huella de cierre: `Fingerprint: 7df0320ddfad`.

```
id   seg  estado
1      0  corrio
2      0  corrio
2b     1  corrio
3      0  corrio
3e     5  corrio
3f     5  corrio
3h     2  corrio
4      1  corrio
5     19  corrio
6     17  corrio
6b    21  corrio
7      3  corrio
8      1  corrio
8r     4  corrio
8t     0  corrio
9a     0  corrio
9b     0  corrio
10     0  corrio
10b    3  corrio
10c    1  corrio
11     1  corrio
12     2  corrio
13    57  corrio
14     1  corrio
15    15  corrio
16     0  corrio
17     3  corrio
18     0  corrio
19     1  corrio
20     2  corrio
21     1  corrio
22    39  corrio
23    15  corrio
24     5  corrio
25     3  corrio
26     9  corrio
27     0  corrio
28    12  corrio
29     0  corrio
```
