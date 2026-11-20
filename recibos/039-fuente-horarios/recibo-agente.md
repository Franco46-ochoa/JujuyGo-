# Recibo — slice 039 fuente-horarios

## hecho

Fuente central de horarios implementada: `backend/src/transporte/fuente.js`
es el único lector del dataset autorizado (`horario-quebrada.js`, 896
registros), de `manuales.js` (vacío, D-01) y de `conciliacion-seed.js`.
Valida integridad al arrancar (estructura, ids únicos, horas HH:MM,
frecuencias 1..5, ciudades existentes, 896 registros y hash canónico
`d4c832b4…` del manifiesto). Si la fuente falla: no sirve `hq-*`, no los
reemplaza por seed, y los endpoints responden 200 con `fuente.ok: false` +
manuales + seed sin conciliar.

Cada servicio proyectado lleva `procedencia`, `salida/llegada` con estado
estructurado, `cobertura`, `pendiente { motivo, pregunta }`, `frecuencia`,
`empresa`, `tipo_servicio`, `destino_final` y los campos de compatibilidad
(`confianza`, `fuente`, `hora_salida`, `hora_llegada`, `duracion_minutos`,
`frecuencia_dias`, `servicio_id`). Ninguna llegada se etiqueta
`publicado`: todas son `estimada` con `tiempos_viaje` de la fuente (incl.
−10 min Local por Purmamarca al cruce) o `null`.

Migrados a `fuente.js`: `/api/transporte/proximos`, `/api/transporte/como-llegar`,
`/api/transporte/paradas` (con `purmamarca-pueblo`, orden 3.5, coordenadas
`pendiente-autorizacion`), `/api/transporte/fuente` (nuevo),
`/api/hq/salidas` (un solo sentido, filtra por día), `/api/travesia/contexto`
y `/api/travesia/validar` (con `cobertura-pendiente`; los pendientes nunca
cierran un tramo). Lecturas de la tabla `horario` retiradas; tabla y
`seed.js` intactos (solo exporta las dos listas, valores sin tocar:
snapshot test). Purmamarca → `purmamarca-pueblo` en backend
(`resolverParadaLugar`) y frontend (`PARADAS_POR_LOCALIDAD`); texto del
cruce en `margenes.js` sin «3 km». Guard de DB descartable
(`test/helpers/db.js`): lista de permitidas + marca `descartable.marca`;
sin fallbacks.

## archivos

Nuevos:
- `backend/src/transporte/fuente.js`
- `backend/src/transporte/cobertura.js` (tabla vacía)
- `backend/src/transporte/manuales.js` (vacío)
- `backend/src/transporte/conciliacion-seed.js`
- `backend/src/data/horario-quebrada.manifest.json`
- `backend/scripts/hash-dataset.mjs`
- `backend/test/fuente.test.js`
- `backend/test/helpers/db.js`
- `backend/test/fixtures/dataset-helpers.js`
- `backend/test/fixtures/manuales-con-entrada.js`

Modificados (dentro de alcance):
- `backend/src/{db,hq,index,seed}.js`, `backend/src/routes/{hq,transporte,travesia}.js`,
  `backend/src/itinerario/{validar,margenes}.js`
- `backend/test/{catalogo,como-llegar,hospedaje,hq,itinerario,transporte,travesia}.test.js`
- `frontend/src/app/travesia/{travesia.model.ts,travesia.model.spec.ts,travesia.types.ts,travesia.yapas.spec.ts}`,
  `frontend/src/app/como-llegar/como-llegar.types.ts`

Fuera de alcance (excepción declarada):
- `frontend/src/app/travesia/travesia.yapas.ts` — consumidor del modelo de
  paradas que exigía `|orden diff| === 1`; con Pueblo en orden 3.5 ningún
  tramo a Pueblo es adyacente. Se relajó a `>= 2` (rechaza solo saltos de
  2+ paradas). Sin este cambio, SSJ→Pueblo/volcán→Pueblo rompen Yapas.

## Reglas → tests

| Regla | Test (`backend/test/fuente.test.js` salvo nota) |
|---|---|
| R1 salida publicada solo en origen_id | "R1/R3 sentido" + "R1: cada hq-* publica salida solo en su origen" |
| R2 sin alias por nombre; «Purmamarca» → pendiente Q6 | "R2: ciudad_destino 'Purmamarca' → destino-final-ambiguo Q6" |
| R3 cobertura (confirmada/pendiente, motivos, Iruya fuera) | "R3 SSJ→Tilcara", "R4/R3 Humahuaca→SSJ", "R5 Pueblo→Humahuaca", "R3: Iruya no entra" |
| R4 día (feriados, frecuencias, textos) | "R6 frecuencias: sábado/feriado/martes" + `tipoDia` unitarios |
| R5 Pueblo≠Cruce | "R7 Purmamarca: Tilcara→Pueblo 0 confirmados + hq-0595 pendiente"; contexto con las dos paradas; frontend `paradaSlugDeLugar` → `purmamarca-pueblo` (`travesia.model.spec.ts`) |
| R6 llegada estimada o null, nunca publicada | "R8 llegada: ninguna 'publicado'; Pueblo→Humahuaca 75 min" |
| R7 urbanos fuera | "R7/R3: Urbanos no entran en interurbano" + `excluidos.por_urbano` |
| R8 manuales | "R10 manual: fixture aparece como manual-verificado y resuelve tramo"; vacío → nada |
| R9 seed sin conciliar | "R9 seed: rn9-ida-0530 pendiente sin llegada; rn9-ida-0615 representada por hq-0016; rn9-ida-0700 ≠ hq-0023; snapshot de las 23 entradas" |
| Piloto 17–19/11 | "piloto: día 2 Tilcara→Pueblo → cobertura-pendiente, validado false" |
| Guard DB | tests de `urlDescartable`/`assertDescartable` en `fuente.test.js` |
| Hash | "hash-dataset.mjs imprime d4c832b4… y coincide con manifiesto" |

## Salidas reales locales

`GET /api/transporte/fuente`:
```json
{"ok":true,"version":"2026-11-10","generado_en":"2026-11-10T01:51:27.355Z","registros":896,"manuales":0,"seed_sin_conciliar":18}
```

`GET /api/transporte/proximos?origen=terminal-jjs&destino=tilcara&fecha=2026-11-17`
(martes, día tipo 2): 6 servicios confirmados — `hq-0023` 07:00→08:50,
`hq-0063` 10:00→11:50, `hq-0070` 10:30→12:20, `hq-0081` 11:20→13:10,
`hq-0102` 13:00→14:50 (Jama Bus), `hq-0133` 15:30→17:20; todos
`procedencia: dataset`, `salida.estado: publicado`, `llegada.estado:
estimada`. 66 pendientes: `hq-0016` con `parada-intermedia`/Q5, `hq-0010`
con `parada-intermedia`/Q3 (Local por Purmamarca, Humahuaca) y
`rn9-ida-0530/0700/0745/1100/1230/1400/1730/1900/2030` como
`seed-sin-conciliar` sin llegada. `excluidos.por_dia: 3`.

`GET /api/hq/salidas?origen=humahuaca&destino=sansalvadordejujuy&desde=15:00&fecha=2026-11-17`:
20 servicios confirmados, empezando por `hq-0758` (15:10, Evelia Rápido,
llegada estimada 17:15) y `hq-0759` (15:10, 17:50). Pendientes: `hq-0761`,
`hq-0770`, `hq-0779`, `hq-0780`, `hq-0799` con `destino-final-distinto`/Q4
y `rn9-vta-1530/1700/1900` seed-sin-conciliar. `excluidos.por_dia: 5`.
No incluye salidas desde SSJ ni Tilcara (sentido único).

`GET /api/travesia/contexto`: `paradas` incluye `purmamarca-pueblo`
(orden 3.5, `lat/lng: null`, `coordenadas: "pendiente-autorizacion"`)
y `purmamarca-cruce` separada (orden 3); `horarios` viene de `fuente.js`
con `generado_en`.

## Prueba con dataset corrupto

`fuente.test.js` → "fixtures rotos: ausente, estructura incompleta, hora
inválida, id duplicado, hash distinto" ✔ — cada uno produce
`fuente.ok: false`; ningún endpoint devuelve `hq-*`; los manuales del
fixture siguen apareciendo; `/api/lugares` responde 200.

## chequeos

- `cd backend && node --test` → **102 tests, 0 fallos** (suite completa,
  contra `jujuygo_test_wt_01` con marca `descartable`; sin skip).
- `cd frontend && npx vitest run` → **81 tests, 0 fallos**.
- `cd frontend && npm run build` → **OK** (chunks generados, dist/frontend).
- `git diff --check` → **limpio**.
- `node backend/scripts/hash-dataset.mjs backend/src/data/horario-quebrada.js`
  → `d4c832b499cdb55ccbdb7d4871197cbd8632ce3ac84d5c132c3566cb9a7c40c9`
  (idéntico LF y CRLF, coincide con manifiesto).

## gaps

- `manuales.js` y `cobertura.js` quedan **vacíos** por diseño (D-01,
  R8: las completa Franco; hay fixture de test).
- Q1–Q7 abiertas: las paradas intermedias, `rapid_stops`, destino
  «Purmamarca», sentido 18→19 y la autorización de coordenadas/tipos
  quedan pendientes — la cobertura de tramos como SSJ→Pueblo es 0
  confirmados por decisión, no por falta de datos.
- `travesia.yapas.ts` y su test ahora declarados explícitamente en el
  alcance: el orden 3.5 rompía la adyacencia `===1`.
- Los dos `FROM parada` restantes en `routes/transporte.js` leen la tabla
  `parada` (no `horario`): paradas de líneas no-RN9 y lookup de parada más
  cercana por GPS en `como-llegar` — se conservan; el spec solo retiraba
  lecturas de `horario`.
- El orquestador corrió `./slices verificar 039-fuente-horarios`:
  `tests`, `tests-front` y `tests-back` pasan; el juez devuelve `CIERRA`.
- Slice no mergeado: sin commit/push por regla.

## Adenda de cierre (orquestador)

- `backend/test/fuente.test.js` prueba que `man-tilcara-pueblo-0915` del
  fixture, con hora de llegada declarada en el propio test, resuelve
  Tilcara→Pueblo a través de `/api/travesia/validar` sin conflicto en
  ese tramo. Sin hora de llegada el validador no puede cerrar el tramo.
- El guard conecta con el rol del pool a la DB local `postgres` y hace
  únicamente un `SELECT` a `descartable.marca`, ausente allí: rechazo
  esperado, sin escribir ni crear bases.
- `backend/test/fuente.test.js` pasa 27/27; verificación externa completa
  pasa también. `horario-quebrada.js` y migraciones no se tocaron.
